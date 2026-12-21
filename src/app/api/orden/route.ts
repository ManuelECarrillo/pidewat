import { after, NextResponse } from "next/server";
import { avisarPedidoNuevo } from "@/lib/avisos";
import { estadoNegocio } from "@/lib/estado";
import { abiertoAhora, leerHorario } from "@/lib/horario";
import { calcularLineas, huellaIp, leerItems, UUID } from "@/lib/lineasServidor";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServidor } from "@/lib/supabase/servidor";

const MAX_POR_MINUTO = 20;
const MAX_ABIERTOS = 30; // por wifi y negocio en 3 h: frena a un robot sin bloquear un local lleno
const MAX_POR_PERSONA = 10; // en un local varios clientes comparten el wifi (misma IP)
const txt = (x: unknown, max: number) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, max) || null;
const no = (motivo: string, status = 400) => NextResponse.json({ ok: false, motivo }, { status });
const TIPOS = ["mesa", "recoger", "domicilio"] as const;
type Tipo = (typeof TIPOS)[number];

// Guarda un pedido con su número del día. Tres caminos:
//  · Cocina (plan Restaurante, en pruebas): mesa y recoger caen en la pantalla del negocio sin pasar por WhatsApp.
//  · Seguimiento (beta): el pedido se guarda y además el cliente lo manda por WhatsApp; ve «Recibido → Preparando → Listo».
//  · Mostrador: lo anota el dueño desde su panel (cliente en persona o por teléfono). Exige su sesión.
// Si algo falla, el menú manda el pedido por WhatsApp como siempre.
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return no("datos"); }
  const mostrador = b.mostrador === true;
  const sb = supabaseAdmin();

  let n: Record<string, any> | null = null;
  if (mostrador) {
    // El negocio sale de la sesión, nunca de lo que mande el navegador
    const { data: u } = await (await supabaseServidor()).auth.getUser();
    if (!u.user) return no("sesion", 401);
    ({ data: n } = await sb.from("businesses").select("*").eq("owner_id", u.user.id).order("created_at").limit(1).maybeSingle());
    if (!n) return no("negocio", 403);
  } else {
    if (!UUID.test(String(b.business_id))) return no("negocio");
    ({ data: n } = await sb.from("businesses").select("*").eq("id", b.business_id).maybeSingle());
  }
  if (!n || !estadoNegocio(n as any).activo) return no("sin-cocina");

  const tipo: Tipo = TIPOS.includes(b.tipo as Tipo) ? (b.tipo as Tipo) : "recoger";
  const acepta = { mesa: n.accepts_table, recoger: n.accepts_pickup, domicilio: n.accepts_delivery }[tipo];
  if (!mostrador) {
    // A domicilio nunca va a la cocina sola: solo con seguimiento (y WhatsApp, donde se acuerda la dirección)
    const permitido = acepta && (n.seguimiento || (n.cocina && tipo !== "domicilio"));
    if (!permitido) return no("sin-cocina");
    const horario = leerHorario(n.horario);
    if (horario && !abiertoAhora(horario)) return no("cerrado");
  }

  // Si el celular reintenta (se cortó la conexión), manda la misma clave y le regresamos el mismo pedido
  const clave = String(b.clave ?? "");
  if (!UUID.test(clave)) return no("clave");
  const ya = await sb.from("orders").select("id, numero").eq("business_id", n.id).eq("clave", clave).maybeSingle();
  if (ya.data) return NextResponse.json({ ok: true, id: ya.data.id, numero: ya.data.numero, repetido: true });

  const mesa = tipo === "mesa" ? txt(b.mesa, 6) : null;
  const nombre = txt(b.nombre, 60) || (mostrador ? "Mostrador" : null);
  // La mesa solo es obligatoria cuando el pedido va directo a cocina (ahí no hay WhatsApp para preguntar)
  if (!nombre || (!mostrador && n.cocina && tipo === "mesa" && !mesa)) return no("faltan-datos");

  const haceUnMinuto = new Date(Date.now() - 60_000).toISOString();
  const { count } = await sb.from("orders").select("id", { count: "exact", head: true }).eq("business_id", n.id).gte("created_at", haceUnMinuto);
  if ((count ?? 0) >= MAX_POR_MINUTO * (mostrador ? 3 : 1)) return no("muchos", 429);
  const ip_hash = mostrador ? null : huellaIp(req);
  if (ip_hash) {
    const { count: c } = await sb.from("orders").select("id", { count: "exact", head: true }).eq("ip_hash", ip_hash).gte("created_at", haceUnMinuto);
    if ((c ?? 0) >= MAX_POR_PERSONA) return no("muchos", 429);
    // Y pedidos sin atender de la misma persona: ni un local lleno junta 30 pedidos «nuevos» desde el mismo wifi
    const { count: abiertos } = await sb.from("orders").select("id", { count: "exact", head: true })
      .eq("ip_hash", ip_hash).eq("business_id", n.id).eq("estado", "nuevo").gte("created_at", new Date(Date.now() - 3 * 3_600_000).toISOString());
    if ((abiertos ?? 0) >= MAX_ABIERTOS) return no("muchos", 429);
  }

  const items = await calcularLineas(sb, n.id, leerItems(b.items));
  if (!items.length) return no("vacio");
  const envio = tipo === "domicilio" ? Number(n.delivery_fee) || 0 : 0;
  const total = items.reduce((s, l) => s + l.cantidad * l.precio, 0) + envio;

  const fila = { business_id: n.id, clave, tipo, mesa, nombre, notas: txt(b.notas, 200), items, total, ip_hash };
  let { data: orden, error } = await sb.from("orders").insert({ ...fila, origen: mostrador ? "mostrador" : "cliente" }).select("id, numero").single();
  // Mientras no se corra la migración 2026-12-02 (columna origen), se guarda sin ella
  if (error && (error.code === "PGRST204" || error.code === "42703")) ({ data: orden, error } = await sb.from("orders").insert(fila).select("id, numero").single());
  // El número del día lo pone la base (trigger con candado), así dos pedidos al mismo tiempo nunca se repiten
  if (error?.code === "23505") {
    const { data: otro } = await sb.from("orders").select("id, numero").eq("business_id", n.id).eq("clave", clave).maybeSingle();
    if (otro) return NextResponse.json({ ok: true, id: otro.id, numero: otro.numero, repetido: true });
  }
  if (error || !orden) return no("guardar", 500);

  // Aviso al celular del dueño (si lo prendió). Va después de contestar: el cliente no espera por esto.
  // Los que anota el mismo dueño en «Tomar pedido» no avisan.
  if (!mostrador) {
    const o = { id: orden.id, numero: orden.numero, tipo, mesa, nombre, items, total };
    after(() => avisarPedidoNuevo(n!.id, o).catch(() => {}));
  }

  // Las estadísticas del dueño leen estos pedidos de orders (sin cancelados), no de order_events
  return NextResponse.json({ ok: true, id: orden.id, numero: orden.numero });
}
