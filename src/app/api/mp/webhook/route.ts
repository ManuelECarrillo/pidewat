import { NextResponse } from "next/server";
import {
  firmaValida, leerReferencia, obtenerPago, obtenerPagoAutorizado, obtenerPreapproval,
} from "@/lib/mercadopago";
import { extenderPago } from "@/lib/estado";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Plan } from "@/lib/planes";

// Mercado Pago avisa aquí de cada suscripción y cobro. Nunca confiamos en lo que llega:
// volvemos a pedir el dato a la API de Mercado Pago con nuestra llave.
export async function POST(req: Request) {
  const url = new URL(req.url);
  let cuerpo: { type?: string; topic?: string; data?: { id?: string | number } } = {};
  try { cuerpo = await req.json(); } catch {}
  const tipo = cuerpo.type || cuerpo.topic || url.searchParams.get("type") || url.searchParams.get("topic") || "";
  const id = String(cuerpo.data?.id ?? url.searchParams.get("data.id") ?? url.searchParams.get("id") ?? "");
  if (!id) return NextResponse.json({ ok: true });
  // Solo procesamos estos avisos; los demás (p. ej. merchant_order) se contestan 200 sin hacer nada
  if (!["payment", "subscription_preapproval", "subscription_authorized_payment"].includes(tipo)) return NextResponse.json({ ok: true });
  if (!firmaValida(req, id)) {
    console.error("webhook MP: firma inválida", tipo, id);
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  console.log("webhook MP recibido", tipo, id);

  try {
    if (tipo === "subscription_preapproval") await suscripcion(id);
    else if (tipo === "subscription_authorized_payment") await cobroMensual(id);
    else if (tipo === "payment") await pagoUnico(id);
  } catch (e) {
    console.error("No se procesó el aviso de Mercado Pago", tipo, id);
    return NextResponse.json({ ok: false }, { status: 500 }); // Mercado Pago reintenta
  }
  return NextResponse.json({ ok: true });
}

async function suscripcion(id: string) {
  const s = await obtenerPreapproval(id);
  const ref = leerReferencia(s.external_reference);
  if (!ref || ref.ciclo !== "mensual") return;
  const sb = supabaseAdmin();
  if (s.status === "authorized") {
    const { error, count } = await sb.from("businesses").update({ mp_preapproval_id: s.id, plan: ref.plan }, { count: "exact" }).eq("id", ref.id);
    if (error || count !== 1) throw new Error("No se pudo vincular la suscripción");
  }
  // Cancelada o pausada (por el dueño o por Mercado Pago tras cobros rechazados): ya no hay cobro automático.
  // No se quita el acceso aquí: el menú sigue hasta paid_until y luego corren los días de gracia.
  if (s.status === "cancelled" || s.status === "paused") {
    const { error } = await sb.from("businesses").update({ mp_preapproval_id: null }).eq("id", ref.id).eq("mp_preapproval_id", s.id);
    if (error) throw new Error("No se pudo desvincular la suscripción");
  }
}

async function cobroMensual(id: string) {
  const c = await obtenerPagoAutorizado(id);
  if (c.payment?.status !== "approved") return;
  const s = await obtenerPreapproval(c.preapproval_id);
  const ref = leerReferencia(s.external_reference);
  if (!ref || ref.ciclo !== "mensual") return;
  await abonar(ref.id, ref.plan, Number(c.transaction_amount), 1, `ap_${c.id}`);
}

async function pagoUnico(id: string) {
  const p = await obtenerPago(id);
  const ref = leerReferencia(p.external_reference);
  // Solo los pagos anuales: los cobros de la suscripción ya llegan como subscription_authorized_payment
  if (p.status !== "approved" || !ref || ref.ciclo !== "anual") return;
  await abonar(ref.id, ref.plan, Number(p.transaction_amount), 12, `p_${p.id}`);
}

async function abonar(negocioId: string, plan: Plan, monto: number, meses: number, mpId: string) {
  const sb = supabaseAdmin();
  // El movimiento y la extensión viven en una transacción. Un duplicado es éxito.
  const { error } = await sb.rpc("abonar_pago_mp", {
    p_negocio: negocioId, p_plan: plan, p_monto: monto, p_meses: meses, p_mp_id: mpId,
  });
  if (!error) return;
  // Si la base todavía no tiene la función (migración 2026-12-18 sin aplicar), el cobro de los
  // clientes actuales no se puede caer: se usa el registro anterior, en dos pasos.
  if (!funcionFaltante(error)) throw error;
  console.warn("abonar_pago_mp no existe: se usa el registro anterior");
  await abonarSinFuncion(negocioId, plan, monto, meses, mpId);
}

const funcionFaltante = (e: { code?: string; message?: string }) =>
  e.code === "PGRST202" || e.code === "42883" || (/abonar_pago_mp/.test(e.message ?? "") && /not find|does not exist/i.test(e.message ?? ""));

async function abonarSinFuncion(negocioId: string, plan: Plan, monto: number, meses: number, mpId: string) {
  const sb = supabaseAdmin();
  // mp_id es único: si Mercado Pago avisa dos veces, el segundo insert falla y no se suma doble.
  const { error } = await sb.from("payments").insert({ business_id: negocioId, amount: monto, method: "mercadopago", months: meses, mp_id: mpId });
  if (error) {
    if (error.code === "23505") return;
    throw error;
  }
  const { data: n, error: e2 } = await sb.from("businesses").select("paid_until, trial_ends_at").eq("id", negocioId).single();
  if (e2 || !n) throw e2 ?? new Error("El negocio no existe");
  const { error: e3 } = await sb.from("businesses")
    .update({ paid_until: extenderPago(n.paid_until ?? null, meses, n.trial_ends_at), plan, paused: false })
    .eq("id", negocioId);
  if (e3) throw e3;
}
