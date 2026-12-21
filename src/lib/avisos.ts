import "server-only";
import webpush from "web-push";
import { dinero } from "./formato";
import { supabaseAdmin } from "./supabase/admin";

// Avisos al celular del dueño (Web Push). Necesita dos llaves en Vercel:
//   VAPID_PUBLIC_KEY y VAPID_PRIVATE_KEY (se sacan con `npx web-push generate-vapid-keys`).
// Sin ellas, el botón «Prender avisos» no aparece y todo sigue como hoy.
export const llavePublicaAvisos = () => process.env.VAPID_PUBLIC_KEY || null;

let listo = false;
function configurar() {
  const publica = process.env.VAPID_PUBLIC_KEY, privada = process.env.VAPID_PRIVATE_KEY;
  if (!publica || !privada) return false;
  if (!listo) {
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || "https://pidewat.com", publica, privada);
    listo = true;
  }
  return true;
}

type Linea = { nombre: string; cantidad: number };
export type OrdenAviso = { id: string; numero: number; tipo: string; mesa: string | null; nombre: string | null; items: Linea[]; total: number };

const destino = (o: OrdenAviso) => (o.tipo === "domicilio" ? "A domicilio" : o.tipo === "recoger" ? "Para llevar" : o.mesa ? `Mesa ${o.mesa}` : "Comer aquí");

export function textoAviso(o: OrdenAviso) {
  const platillos = o.items.map((l) => `${l.cantidad}× ${l.nombre}`).join(", ");
  return {
    title: `Pedido nuevo #${o.numero} · ${dinero(Number(o.total))}`,
    body: [[o.nombre, destino(o)].filter(Boolean).join(" · "), platillos].filter(Boolean).join("\n").slice(0, 240),
    tag: `pedido-${o.id}`,
    url: "/panel/pedidos",
  };
}

// Manda el aviso a todos los celulares del negocio. Nunca truena: si falla, el pedido ya está guardado
// y le llega por WhatsApp como siempre. Los celulares que ya no existen (410/404) se borran solos.
export const avisarPedidoNuevo = (businessId: string, orden: OrdenAviso) => avisar(businessId, textoAviso(orden));

export async function avisar(businessId: string, aviso: { title: string; body: string; tag: string; url: string }, soloEndpoint?: string) {
  if (!configurar()) return;
  const sb = supabaseAdmin();
  let q = sb.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("business_id", businessId);
  if (soloEndpoint) q = q.eq("endpoint", soloEndpoint);
  const { data: subs, error } = await q.limit(20);
  if (error || !subs?.length) return; // sin migración o nadie pidió avisos
  const carga = JSON.stringify(aviso);
  const muertos: string[] = [];
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, carga, { TTL: 3600, urgency: "high", timeout: 5000 });
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) muertos.push(s.id);
    }
  }));
  if (muertos.length) await sb.from("push_subscriptions").delete().in("id", muertos);
}
