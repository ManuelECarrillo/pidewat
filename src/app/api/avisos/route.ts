import { NextResponse } from "next/server";
import { avisar, llavePublicaAvisos } from "@/lib/avisos";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServidor } from "@/lib/supabase/servidor";

const no = (status = 400) => NextResponse.json({ ok: false }, { status });

// El negocio y el usuario salen de la sesión, nunca de lo que mande el navegador
async function dueno() {
  const sb = await supabaseServidor();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) return null;
  const { data: n } = await sb.from("businesses").select("id").eq("owner_id", u.user.id).order("created_at").limit(1).maybeSingle();
  return n ? { userId: u.user.id, businessId: n.id as string } : null;
}

const leer = (b: Record<string, any>) => {
  const endpoint = String(b?.endpoint ?? ""), p256dh = String(b?.keys?.p256dh ?? ""), auth = String(b?.keys?.auth ?? "");
  // Solo direcciones https de los servicios de avisos de los navegadores (Google, Mozilla, Apple, Microsoft)
  const valido = /^https:\/\/[a-z0-9.-]+\//i.test(endpoint) && endpoint.length < 1000 && /^[\w-]{20,200}$/.test(p256dh) && /^[\w-]{8,100}$/.test(auth);
  return valido ? { endpoint, p256dh, auth } : null;
};

// Prender avisos en este celular (o probarlos con { probar: true })
export async function POST(req: Request) {
  if (!llavePublicaAvisos()) return no(503);
  const d = await dueno();
  if (!d) return no(401);
  const b = await req.json().catch(() => ({}));
  const sub = leer(b);
  if (!sub) return no();
  const sb = supabaseAdmin();
  const { error } = await sb.from("push_subscriptions").upsert({ business_id: d.businessId, user_id: d.userId, ...sub }, { onConflict: "endpoint" });
  if (error) return no(503);
  if (b.probar) {
    await avisar(d.businessId, { title: "Avisos prendidos ✅", body: "Así te va a llegar cada pedido nuevo, aunque tengas Pidewat cerrado.", tag: "prueba", url: "/panel/pedidos" }, sub.endpoint);
  }
  return NextResponse.json({ ok: true });
}

// Apagar avisos en este celular
export async function DELETE(req: Request) {
  const d = await dueno();
  if (!d) return no(401);
  const b = await req.json().catch(() => ({}));
  const endpoint = String(b?.endpoint ?? "");
  if (!endpoint) return no();
  await supabaseAdmin().from("push_subscriptions").delete().eq("endpoint", endpoint).eq("business_id", d.businessId);
  return NextResponse.json({ ok: true });
}
