"use server";

import { revalidatePath } from "next/cache";
import { requiereDueno } from "@/lib/sesion";
import { normalizarWhatsapp } from "@/lib/formato";
import { leerHorario, resumenHorario } from "@/lib/horario";
import type { ResultadoAlta } from "@/app/admin/acciones";
import { limpiarOpciones } from "@/lib/opciones";

const txt = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").trim().slice(0, max) || null;
// QA-002: "$1,250", "28.50" y "28,50" se leen bien; antes "28.50.1" o "28,50" terminaban en 0 o en 2850
const num = (f: FormData, k: string) => {
  let t = String(f.get(k) ?? "").replace(/[^0-9.,]/g, "");
  t = /,\d{1,2}$/.test(t) && !t.includes(".") ? t.replace(",", ".") : t.replace(/,/g, "");
  return Math.max(0, parseFloat(t) || 0);
};
const si = (f: FormData, k: string) => f.get(k) === "on";

function refrescar(slug: string) {
  revalidatePath(`/${slug}`);
  revalidatePath("/panel", "layout");
}

// SEG-008: solo enlaces https (nada de "javascript:" ni "data:") en fotos y logos
const imagen = (f: FormData, k: string) => {
  const url = txt(f, k, 500);
  return url && /^https:\/\//i.test(url) ? url : null;
};

// "mostaza, mayonesa, cátsup" → ["Mostaza", "Mayonesa", "Cátsup"] (sin repetidos, máx. 12)
const lista = (f: FormData, k: string) => {
  const vistos = new Set<string>();
  return String(f.get(k) ?? "").split(/[,\n;]/).map((x) => x.trim().slice(0, 30)).filter((x) => {
    const l = x.toLowerCase();
    if (!x || vistos.has(l)) return false;
    vistos.add(l);
    return true;
  }).slice(0, 12).map((x) => x[0].toUpperCase() + x.slice(1));
};

function precioProducto(f: FormData) {
  const valor = String(f.get("price") ?? "").trim();
  if (!/^\d{1,6}([.,]\d{1,2})?$/.test(valor)) throw new Error("Escribe un precio válido en pesos.");
  return Number(valor.replace(",", "."));
}

export async function guardarProducto(f: FormData) {
  const { sb, negocio } = await requiereDueno();
  const id = txt(f, "id", 40);
  // SEG-008: la categoría tiene que ser de este negocio; si no, el platillo queda en "Otros"
  let category_id = txt(f, "category_id", 40);
  if (category_id) {
    const { data: cat } = await sb.from("categories").select("id").eq("id", category_id).eq("business_id", negocio.id).maybeSingle();
    if (!cat) category_id = null;
  }
  const datos = {
    business_id: negocio.id,
    name: txt(f, "name", 120) || "Sin nombre",
    description: txt(f, "description", 400),
    price: precioProducto(f),
    category_id,
    image_url: imagen(f, "image_url"),
    available: !f.has("available_present") || si(f, "available"),
    ...(f.has("ingredientes") ? { ingredientes: lista(f, "ingredientes") } : {}),
    ...(f.has("opciones") ? { opciones: limpiarOpciones(String(f.get("opciones")).slice(0, 8000)) } : {}),
  };
  const { error } = id
    ? await sb.from("products").update(datos).eq("id", id).eq("business_id", negocio.id)
    : await sb.from("products").insert({ ...datos, position: Date.now() % 1_000_000_000 });
  // Sin esto, el aviso «Platillo agregado» saldría aunque no se haya guardado
  if (error) throw new Error("No se pudo guardar el platillo. Revisa tu conexión e inténtalo otra vez.");
  refrescar(negocio.slug);
}

export async function alternarAgotado(f: FormData) {
  const { sb, negocio } = await requiereDueno();
  const { error, count } = await sb.from("products").update({ available: f.get("available") === "true" }, { count: "exact" })
    .eq("id", String(f.get("id"))).eq("business_id", negocio.id);
  if (error || count !== 1) throw new Error("No se pudo cambiar la disponibilidad. Recarga el menú.");
  refrescar(negocio.slug);
}

export async function borrarProducto(f: FormData) {
  const { sb, negocio } = await requiereDueno();
  const { error, count } = await sb.from("products").delete({ count: "exact" }).eq("id", String(f.get("id"))).eq("business_id", negocio.id);
  if (error || count !== 1) throw new Error("No se pudo borrar el platillo. Recarga el menú.");
  refrescar(negocio.slug);
}

export async function guardarCategoria(f: FormData) {
  const { sb, negocio } = await requiereDueno();
  const id = txt(f, "id", 40);
  const name = txt(f, "name", 60);
  if (!name) return;
  // El orden se cambia aparte, con las flechas (moverCategoria)
  if (id) await sb.from("categories").update({ name }).eq("id", id).eq("business_id", negocio.id);
  else await sb.from("categories").insert({ business_id: negocio.id, name, position: Number(f.get("position")) || 0 });
  refrescar(negocio.slug);
}

// Sube o baja una categoría un lugar. Se renumeran todas para que nunca queden dos con el mismo orden.
export async function moverCategoria(f: FormData) {
  const { sb, negocio } = await requiereDueno();
  const { data } = await sb.from("categories").select("id, position").eq("business_id", negocio.id).order("position").order("name");
  const lista = data || [];
  const desde = lista.findIndex((c) => c.id === String(f.get("id")));
  const hasta = desde + (f.get("a") === "arriba" ? -1 : 1);
  if (desde < 0 || hasta < 0 || hasta >= lista.length) return;
  [lista[desde], lista[hasta]] = [lista[hasta], lista[desde]];
  await Promise.all(lista.map((c, i) => (c.position === i + 1 ? null
    : sb.from("categories").update({ position: i + 1 }).eq("id", c.id).eq("business_id", negocio.id))));
  refrescar(negocio.slug);
}

export async function borrarCategoria(f: FormData) {
  const { sb, negocio } = await requiereDueno();
  await sb.from("categories").delete().eq("id", String(f.get("id"))).eq("business_id", negocio.id);
  refrescar(negocio.slug);
}

// «Mi negocio» se guarda por partes: cada tarjeta manda solo lo suyo y no toca lo demás.
export async function guardarNegocio(_: ResultadoAlta | null, f: FormData): Promise<ResultadoAlta> {
  const { sb, negocio } = await requiereDueno();
  let cambios: Record<string, unknown>;
  switch (f.get("parte")) {
    case "datos": {
      const whatsapp = normalizarWhatsapp(String(f.get("whatsapp") ?? ""));
      if (!/^[0-9]{10,15}$/.test(whatsapp)) return { ok: false, mensaje: "Revisa el número de WhatsApp: son 10 dígitos, ej. 618 123 4567." };
      cambios = { name: txt(f, "name", 80) || negocio.name, whatsapp, description: txt(f, "description", 300), address: txt(f, "address", 200) };
      break;
    }
    case "horario": {
      const horario = leerHorario(f.get("horario"));
      cambios = { ...(negocio.horario !== undefined ? { horario } : {}), hours: horario ? resumenHorario(horario) : txt(f, "hours", 200) };
      break;
    }
    case "imagen": {
      const color = String(f.get("color") ?? "");
      cambios = {
        logo_url: imagen(f, "logo_url"),
        cover_url: imagen(f, "cover_url"),
        color: /^#[0-9a-f]{6}$/i.test(color) ? color : negocio.color,
        mode: f.get("mode") === "catalogo" ? "catalogo" : "menu",
      };
      break;
    }
    case "entrega":
      if (!["accepts_table", "accepts_pickup", "accepts_delivery"].some((k) => si(f, k))) return { ok: false, mensaje: "Elige al menos una forma de recibir pedidos." };
      cambios = {
        accepts_table: si(f, "accepts_table"),
        accepts_pickup: si(f, "accepts_pickup"),
        accepts_delivery: si(f, "accepts_delivery"),
        delivery_fee: num(f, "delivery_fee"),
        delivery_note: txt(f, "delivery_note", 200),
      };
      break;
    case "seguimiento":
      cambios = { seguimiento: si(f, "seguimiento") };
      break;
    default:
      return { ok: false, mensaje: "Vuelve a cargar la página e inténtalo otra vez." };
  }
  const { error, count } = await sb.from("businesses").update(cambios, { count: "exact" }).eq("id", negocio.id);
  if (error || count !== 1) return { ok: false, mensaje: "No se guardaron los cambios. Revisa tu conexión e inténtalo de nuevo." };
  refrescar(negocio.slug);
  return { ok: true, mensaje: "Guardado. Tu menú se actualiza en menos de un minuto." };
}

// El dueño puede cambiar su contraseña desde su panel.
export async function cambiarClave(_: ResultadoAlta | null, f: FormData): Promise<ResultadoAlta> {
  const { sb } = await requiereDueno();
  const clave = String(f.get("clave") ?? "");
  if (clave.length < 8) return { ok: false, mensaje: "Usa al menos 8 letras o números." };
  const { error } = await sb.auth.updateUser({ password: clave, data: { clave_cambiada: true, sin_clave: false } });
  if (error) return { ok: false, mensaje: "No se pudo cambiar. Intenta otra vez." };
  revalidatePath("/panel", "layout"); // quita el aviso de "cambia tu contraseña"
  return { ok: true, mensaje: "Listo, tu contraseña cambió. Úsala la próxima vez que entres." };
}
