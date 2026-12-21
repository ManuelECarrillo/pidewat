import { NextResponse } from "next/server";
import { UUID } from "@/lib/lineasServidor";
import { supabaseServidor } from "@/lib/supabase/servidor";

const ESTADOS = new Set(["nuevo", "preparando", "listo", "entregado", "cancelado"]);
const COLUMNAS = "id, numero, tipo, mesa, nombre, notas, items, total, estado, created_at, updated_at";

async function negocioDelDueno() {
  const sb = await supabaseServidor();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return { sb, negocio: null };
  const { data: negocio } = await sb.from("businesses").select("id").eq("owner_id", u.user.id).order("created_at").limit(1).maybeSingle();
  return { sb, negocio };
}

// La pantalla «Pedidos» pregunta cada pocos segundos. Usa la sesión del dueño: RLS solo deja ver sus órdenes.
export async function GET() {
  const { sb, negocio } = await negocioDelDueno();
  if (!negocio) return NextResponse.json({ ok: false }, { status: 403 });
  const desde = new Date(Date.now() - 16 * 3_600_000).toISOString();
  // Lo de las últimas 16 h, más lo que quedó sin atender (nuevo o preparando) de los últimos 3 días,
  // para que el dueño todavía pueda marcarlo o cancelarlo al día siguiente
  const pendientes = new Date(Date.now() - 3 * 86_400_000).toISOString();
  const consulta = (cols: string) => sb.from("orders").select(cols)
    .eq("business_id", negocio.id).or(`created_at.gte.${desde},and(estado.in.(nuevo,preparando),created_at.gte.${pendientes})`).order("created_at", { ascending: false }).limit(200);
  let { data, error } = await consulta(`${COLUMNAS}, origen, hechos`);
  if (error) ({ data, error } = await consulta(`${COLUMNAS}, origen`)); // aún sin la columna hechos (migración 2026-12-21)
  if (error) ({ data, error } = await consulta(COLUMNAS)); // aún sin la columna origen (migración 2026-12-02)
  if (error || !data) return NextResponse.json({ ok: false }, { status: 503 });
  // Se piden los 200 más nuevos (si hubiera más, nunca se esconden los recientes) y se entregan del más viejo al más nuevo
  return NextResponse.json({ ok: true, ordenes: [...(data || [])].reverse() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  const { sb, negocio } = await negocioDelDueno();
  if (!negocio) return NextResponse.json({ ok: false }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  // Checklist: marcar o desmarcar un renglón del pedido. La función de la base lo hace sin pisar lo que
  // marcó otro celular al mismo tiempo, y con RLS solo toca pedidos de este dueño.
  if (b.renglon !== undefined) {
    const renglon = Number(b.renglon);
    if (!UUID.test(String(b.id)) || !Number.isInteger(renglon) || renglon < 0 || renglon > 200 || typeof b.hecho !== "boolean") return NextResponse.json({ ok: false }, { status: 400 });
    const { data, error } = await sb.rpc("marcar_renglon", { orden: b.id, renglon, hecho: b.hecho });
    const fila = Array.isArray(data) ? data[0] : null;
    if (error || !fila) return NextResponse.json({ ok: false }, { status: error ? 503 : 409 });
    return NextResponse.json({ ok: true, hechos: fila.marcados, estado: fila.estado_actual });
  }
  if (!UUID.test(String(b.id)) || !ESTADOS.has(String(b.estado))) return NextResponse.json({ ok: false }, { status: 400 });
  const { error, count } = await sb.from("orders").update({ estado: b.estado, updated_at: new Date().toISOString() }, { count: "exact" }).eq("id", b.id).eq("business_id", negocio.id);
  return NextResponse.json({ ok: !error && count === 1 });
}
