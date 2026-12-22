import Link from "next/link";
import BotonEnviar from "@/components/BotonEnviar";
import { fecha } from "@/lib/formato";
import { requiereAdmin } from "@/lib/sesion";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { cambiarSolicitud } from "./acciones";

export const dynamic = "force-dynamic";
export const metadata = { title: "Embudo de la landing" };

type Solicitud = { id: string; creado: string; negocio: string; nombre: string; whatsapp: string; giro: string | null; ciudad: string | null; plan: string; estado: string; business_id: string | null; utm: Record<string, string> };

const ETAPAS = [
  ["landing_visita", "Visitas a la landing"],
  ["ver_demo", "Clic en ver demostración"],
  ["demo_interaccion", "Usaron la demo"],
  ["probar_click", "Clic en probar gratis"],
  ["registro_inicio", "Abrieron el registro"],
] as const;

// Embudo de los últimos 30 días. Un registro es una SOLICITUD gratis, no una venta: los pagos se cuentan aparte.
export default async function Embudo({ searchParams }: { searchParams: Promise<{ campana?: string }> }) {
  await requiereAdmin();
  const { campana } = await searchParams;
  const sb = supabaseAdmin();
  const desde = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const hasta = new Date().toISOString();
  const porEtapa = ETAPAS.map(async ([evento]) => {
    let q = sb.from("eventos_landing").select("id", { count: "exact", head: true })
      .eq("evento", evento).gte("creado", desde).lt("creado", hasta);
    // Mover la portada u otro ejemplo suelto de la landing no es usar la demo
    if (evento === "demo_interaccion") q = q.or("detalle.is.null,detalle.eq.pedido_demo");
    if (campana) q = q.eq("utm_campaign", campana);
    return (await q).count;
  });
  let solicitudesQuery = sb.from("solicitudes").select("*", { count: "exact" })
    .gte("creado", desde).lt("creado", hasta).order("creado", { ascending: false }).limit(500);
  if (campana) solicitudesQuery = solicitudesQuery.eq("utm->>utm_campaign", campana);
  const [totales, anuncios, altas] = await Promise.all([
    Promise.all(porEtapa),
    sb.from("eventos_landing").select("utm_campaign", { count: "exact" })
      .not("utm_campaign", "is", null).gte("creado", desde).lt("creado", hasta)
      .order("creado", { ascending: false }).limit(1000),
    solicitudesQuery,
  ]);
  const solicitudes = (altas.data || []) as Solicitud[];
  const ligados = [...new Set(solicitudes.filter(s => s.business_id && s.plan === "esencial").map(s => s.business_id!))];
  let parcial = !altas.data || altas.count !== solicitudes.length || totales.some(n => n === null);
  const productos: { business_id:string }[] = [], wa: typeof productos = [], mesa: typeof productos = [], pagos: typeof productos = [];
  // Evita URLs de miles de caracteres y detecta el límite de filas de PostgREST.
  for (let i = 0; i < ligados.length; i += 80) {
    const ids = ligados.slice(i, i + 80);
    const canal = (tabla: string) => sb.from(tabla).select("business_id", { count: "exact" }).in("business_id", ids);
    const [neg, prod, intentos, ordenes, abonos] = await Promise.all([
      sb.from("businesses").select("id").in("id", ids),
      canal("products"), canal("order_events"), canal("orders").neq("estado", "cancelado"),
      canal("payments").gt("amount", 0),
    ]);
    if (neg.data?.length !== ids.length || [prod, intentos, ordenes, abonos].some(r => !r.data || r.count !== r.data.length)) parcial = true;
    productos.push(...(prod.data || []));
    wa.push(...(intentos.data || []));
    mesa.push(...(ordenes.data || []));
    pagos.push(...(abonos.data || []));
  }
  const contar = (xs: { business_id: string }[] | null) => { const m = new Map<string, number>(); for (const x of xs || []) m.set(x.business_id, (m.get(x.business_id) || 0) + 1); return m; };
  const porProductos = contar(productos);
  const configurados = ligados.filter(id => (porProductos.get(id) || 0) >= 3).length;
  const campanas = [...new Set([...(anuncios.data || []).map(e => e.utm_campaign),
    ...solicitudes.map(s => s.utm?.utm_campaign), campana].filter(Boolean))] as string[];

  const filas: [string, number][] = [
    ...ETAPAS.map(([, t], i) => [t, totales[i] ?? 0] as [string, number]),
    ["Negocios creados con prueba Esencial", ligados.length],
    ["Con al menos un platillo", porProductos.size],
    ["Menú configurado (3+ platillos)", configurados],
    ["Con intento por WhatsApp", contar(wa).size],
    ["Con pedido numerado sin cancelar", contar(mesa).size],
    ["Con pago registrado", contar(pagos).size],
    ["Solicitudes de demostración (Restaurante)", solicitudes.filter((s) => s.plan === "restaurante").length],
  ];
  const base = filas[0][1];

  return (
    <div className="stack" style={{ maxWidth: 900 }}>
      <div className="row between wrap-flex">
        <h1 style={{ fontSize: "1.5rem", margin: 0 }}>Embudo de la landing · 30 días</h1>
        <Link href="/admin" className="btn btn-sm">Volver</Link>
      </div>
      {campanas.length > 0 && (
        <div className="row wrap-flex small">
          <span className="muted">Campaña:</span>
          <Link href="/admin/embudo" className={`btn btn-sm ${campana ? "" : "btn-p"}`}>Todas</Link>
          {campanas.map((c) => <Link key={c} href={`/admin/embudo?campana=${encodeURIComponent(c)}`} className={`btn btn-sm ${campana === c ? "btn-p" : ""}`}>{c}</Link>)}
        </div>
      )}
      {(anuncios.count !== anuncios.data?.length) && <p className="small muted">El selector muestra campañas recientes. Los totales se calculan por separado.</p>}
      {parcial ? <p role="alert" className="alerta">Faltan datos o se alcanzó el límite de filas. Filtra por campaña o vuelve a cargar antes de tomar decisiones.</p> :
      <div className="card scroll-x">
        <table className="t">
          <thead><tr><th>Paso</th><th>Total</th><th>% de visitas</th></tr></thead>
          <tbody>{filas.map(([t, n]) => <tr key={t}><td>{t}</td><td>{n}</td><td>{base ? ((n / base) * 100).toFixed(1) + " %" : "—"}</td></tr>)}</tbody>
        </table>
        <p className="small muted" style={{ margin: "8px 0 0" }}>Las visitas y clics son eventos, no personas únicas. Los demás renglones muestran actividad de negocios registrados en el periodo. Un intento de WhatsApp no confirma un pedido. Los pagos incluyen ciclos mensuales y anuales.</p>
      </div>}
      <div className="card scroll-x">
        <h3>Solicitudes</h3>
        {altas.data && !solicitudes.length && <p className="muted small">Todavía no hay solicitudes.</p>}
        {solicitudes.map((s) => (
          <div key={s.id} style={{ padding: "10px 0", borderBottom: "1px solid var(--line)" }}>
            <div className="row between wrap-flex">
              <strong>{s.negocio}</strong>
              <span className="pill">{s.estado}{s.plan === "restaurante" ? " · Restaurante" : ""}</span>
            </div>
            <div className="small muted">{s.nombre || "Sin nombre"} · {[s.giro, s.ciudad].filter(Boolean).join(" · ")} · {fecha(s.creado)}{s.utm?.utm_campaign ? ` · ${s.utm.utm_campaign}` : ""}</div>
            <div className="row wrap-flex" style={{ marginTop: 8 }}>
              <a className="btn btn-sm btn-wa" href={`https://wa.me/${s.whatsapp}?text=${encodeURIComponent(`Hola${s.nombre ? ` ${s.nombre}` : ""}, soy de Pidewat. Recibimos tu solicitud de prueba para ${s.negocio}. ¿Me mandas una foto de tu menú para dejarlo listo?`)}`}>WhatsApp</a>
              {s.estado === "nueva" && <form action={cambiarSolicitud}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="estado" value="contactada" /><BotonEnviar className="btn btn-sm">Ya le escribí</BotonEnviar></form>}
              {s.estado !== "prueba" && (
                <form action={cambiarSolicitud} className="row">
                  <input type="hidden" name="id" value={s.id} /><input type="hidden" name="estado" value="prueba" />
                  <input className="i" name="slug" placeholder="link del negocio creado" style={{ marginTop: 0, width: 170 }} />
                  <BotonEnviar className="btn btn-sm btn-p">Prueba activada</BotonEnviar>
                </form>
              )}
              {s.estado !== "descartada" && <form action={cambiarSolicitud}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="estado" value="descartada" /><BotonEnviar className="btn btn-sm" confirmar={`¿Descartar la solicitud de ${s.negocio}?`}>Descartar</BotonEnviar></form>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
