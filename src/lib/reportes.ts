import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DIA_MS, diaSemana, horaMx } from "./periodos";

// Un registro de venta, venga de WhatsApp (order_events) o de «Pedidos» (orders).
export type Linea = { nombre?: string; cantidad?: number; precio?: number; nota?: string };
export type Canal = "whatsapp" | "mostrador" | "cliente";
export type Registro = {
  canal: Canal; tipo: string | null; estado: string | null; total: number; items: Linea[];
  creado: Date; numero: number | null; nombre: string | null; mesa: string | null;
};
export type Resumen = { pedidos: number; monto: number };

const LIMITE = 5000;

// Lee con la sesión del dueño (RLS: solo sus pedidos). Incluye cancelados: cada reporte decide si los cuenta.
export async function leerRegistros(sb: SupabaseClient, negocioId: string, desde: Date, hasta: Date) {
  const [wa, app] = await Promise.all([
    sb.from("order_events").select("total, items, created_at, order_type", { count: "exact" }).eq("business_id", negocioId)
      .gte("created_at", desde.toISOString()).lt("created_at", hasta.toISOString()).order("created_at").limit(LIMITE),
    sb.from("orders").select("*", { count: "exact" }).eq("business_id", negocioId)
      .gte("created_at", desde.toISOString()).lt("created_at", hasta.toISOString()).order("created_at").limit(LIMITE),
  ]);
  const parcial = Boolean(wa.error || app.error || (wa.count ?? 0) > (wa.data?.length ?? 0) || (app.count ?? 0) > (app.data?.length ?? 0));
  const lista = (x: unknown) => (Array.isArray(x) ? x : []) as Linea[];
  const registros: Registro[] = [
    ...(wa.data || []).map((f) => ({
      canal: "whatsapp" as Canal, tipo: (f.order_type as string) || null, estado: null, total: Number(f.total) || 0,
      items: lista(f.items), creado: new Date(f.created_at as string), numero: null, nombre: null, mesa: null,
    })),
    ...(app.data || []).map((f) => ({
      canal: (f.origen === "mostrador" ? "mostrador" : "cliente") as Canal, tipo: (f.tipo as string) || null, estado: (f.estado as string) || null,
      total: Number(f.total) || 0, items: lista(f.items), creado: new Date(f.created_at as string),
      numero: Number(f.numero) || null, nombre: (f.nombre as string) || null, mesa: (f.mesa as string) || null,
    })),
  ].sort((a, b) => a.creado.getTime() - b.creado.getTime());
  return { parcial, registros };
}

export const cancelado = (r: Registro) => r.estado === "cancelado";
export const validos = (rs: Registro[]) => rs.filter((r) => !cancelado(r));
export const entre = (rs: Registro[], desde: Date, hasta: Date) =>
  rs.filter((r) => r.creado.getTime() >= desde.getTime() && r.creado.getTime() < hasta.getTime());
export const suma = (rs: Registro[]): Resumen => ({ pedidos: rs.length, monto: rs.reduce((s, r) => s + r.total, 0) });

// Variación en % (null si no hay con qué comparar)
export function variacion(ahora: number, antes: number) {
  if (!antes) return null;
  return Math.round(((ahora - antes) / antes) * 100);
}

export type Platillo = { nombre: string; cantidad: number; monto: number; antes: number };
export function platillos(rs: Registro[], previos: Registro[]): Platillo[] {
  const m = new Map<string, Platillo>();
  const toma = (nombre: string) => m.get(nombre) || m.set(nombre, { nombre, cantidad: 0, monto: 0, antes: 0 }).get(nombre)!;
  for (const r of rs) for (const l of r.items) {
    if (!l?.nombre) continue;
    const x = toma(l.nombre), c = Number(l.cantidad) || 0;
    x.cantidad += c; x.monto += c * (Number(l.precio) || 0);
  }
  for (const r of previos) for (const l of r.items) {
    if (l?.nombre && m.has(l.nombre)) m.get(l.nombre)!.antes += Number(l.cantidad) || 0;
  }
  return [...m.values()].sort((a, b) => b.cantidad - a.cantidad || b.monto - a.monto);
}

// Opciones y extras elegidos: vienen en la nota de cada línea («Doble, Tocino · Sin cebolla»)
export function extras(rs: Registro[]) {
  const m = new Map<string, number>();
  for (const r of rs) for (const l of r.items) {
    if (!l?.nota) continue;
    for (const parte of l.nota.split(" · ")) {
      if (/^sin /i.test(parte.trim())) continue;
      for (const o of parte.split(",").map((x) => x.trim()).filter(Boolean)) m.set(o, (m.get(o) || 0) + (Number(l.cantidad) || 0));
    }
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

// Mapa de calor: pedidos por día de la semana (0 = lunes) y hora de México
export function horasPico(rs: Registro[]) {
  const celdas = Array.from({ length: 7 }, () => Array(24).fill(0) as number[]);
  for (const r of rs) celdas[diaSemana(r.creado)][horaMx(r.creado)]++;
  return celdas;
}

export const TIPOS: Record<string, string> = { mesa: "Comer aquí", recoger: "Para llevar", domicilio: "A domicilio" };
export const CANALES: Record<Canal, string> = { whatsapp: "WhatsApp desde tu menú", mostrador: "Mostrador («Tomar pedido»)", cliente: "Pedido del cliente en la app" };

export const hace = (dias: number, ahora = new Date()) => new Date(ahora.getTime() - dias * DIA_MS);
