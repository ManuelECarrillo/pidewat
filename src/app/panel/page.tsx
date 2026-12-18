import Link from "next/link";
import AvisoEstado, { pillEstado } from "@/components/AvisoEstado";
import { precioDe } from "@/lib/planes";
import InstalarApp from "@/components/InstalarApp";
import CompartirLink from "@/components/CompartirLink";
import OnboardingPanel, { AltaRapida } from "@/components/OnboardingPanel";
import { estadoNegocio } from "@/lib/estado";
import { siteUrl } from "@/lib/formato";
import { requiereDueno } from "@/lib/sesion";
export default async function Panel() {
  const { sb, negocio } = await requiereDueno();
  const estado = estadoNegocio(negocio);
  const hace30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const hace7 = Date.now() - 7 * 86_400_000;

  const hace7iso = new Date(hace7).toISOString();
  const eventos = () => sb.from("order_events").select("id", { count: "exact", head: true }).eq("business_id", negocio.id);
  const ordenes = () => sb.from("orders").select("id", { count: "exact", head: true }).eq("business_id", negocio.id).neq("estado", "cancelado");
  // Las cifras se cuentan en la base; solo se bajan los 300 pedidos más nuevos de cada tipo para «Platillos más elegidos · 30 días»
  const [{ count: wa30 }, { count: wa7 }, { count: num30 }, { count: num7 }, { count: productos }, { count: disponibles }, { data: pedidos }, { data: mesa }] = await Promise.all([
    eventos().gte("created_at", hace30),
    eventos().gte("created_at", hace7iso),
    ordenes().gte("created_at", hace30),
    ordenes().gte("created_at", hace7iso),
    sb.from("products").select("id", { count: "exact", head: true }).eq("business_id", negocio.id),
    sb.from("products").select("id", { count: "exact", head: true }).eq("business_id", negocio.id).eq("available", true),
    sb.from("order_events").select("items").eq("business_id", negocio.id).gte("created_at", hace30).order("created_at", { ascending: false }).limit(300),
    sb.from("orders").select("items").eq("business_id", negocio.id).neq("estado", "cancelado").gte("created_at", hace30).order("created_at", { ascending: false }).limit(300),
  ]);
  const lista = [...(pedidos || []), ...(mesa || [])];

  const conteo = new Map<string, number>();
  for (const p of lista) for (const l of (p.items as { nombre: string; cantidad: number }[]) || []) conteo.set(l.nombre, (conteo.get(l.nombre) || 0) + l.cantidad);
  const top = [...conteo.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  return (
    <div className="stack">
      <div className="row between wrap-flex">
        <h1 style={{ margin: 0, fontSize: "1.5rem" }}>{negocio.name}</h1>
        {pillEstado(estado)}
      </div>
      {(estado.clave !== "prueba" || estado.diasRestantes <= 3) &&
        <AvisoEstado estado={estado} precio={precioDe(negocio).mensual} />}

      {productos === null || disponibles === null ? (
        <p role="alert" className="alerta">No pudimos revisar tu menú. <a href="/panel">Volver a cargar</a></p>
      ) : productos === 0 ? (
        <OnboardingPanel horario={Boolean(negocio.horario || negocio.hours?.trim())} />
      ) : (
        <section className="operacion card" aria-label="Acciones del negocio">
          <div className="turno">
            <div>
              <div className="paso">Tu menú</div>
              <h2>{disponibles} de {productos} {productos === 1 ? "platillo disponible" : "platillos disponibles"}</h2>
            </div>
            {disponibles === 0 ? (
              <Link className="btn" href="/panel/menu#disponibilidad">Reponer platillos</Link>
            ) : (
              <Link className="btn" href="/panel/pedidos/nuevo">＋ Tomar pedido</Link>
            )}
          </div>
          <div className="atajos">
            <Link href="/panel/menu#precios"><b>$</b>Editar precios</Link>
            <Link href="/panel/menu#disponibilidad"><b>✓</b>Disponibilidad</Link>
            <Link href="/panel/negocio"><b>◷</b>Horario y datos</Link>
            {estado.activo && disponibles > 0
              ? <a href="#compartir"><b>↗</b>Enlace y QR</a>
              : <Link href="/panel/menu"><b>☰</b>Editar menú</Link>}
          </div>
          <details className="nuevo">
            <summary>＋ Agregar otro platillo</summary>
            <AltaRapida />
            <Link href="/panel/menu#agregar">Agregar con foto, tamaños o extras →</Link>
          </details>
        </section>
      )}

      {((productos ?? 0) > 0 || (wa30 ?? 0) > 0 || (num30 ?? 0) > 0) && <div className="grid2">
        {estado.activo && (disponibles ?? 0) > 0 && (
          <div id="compartir" style={{ display: "grid", scrollMarginTop: 72 }}>
            <CompartirLink url={siteUrl() + "/" + negocio.slug} nombre={negocio.name} color={negocio.color} mesasActivas={negocio.accepts_table} />
          </div>
        )}
        <div className="card">
          <div className="row between" style={{ gap: 8 }}>
            <h3 style={{ margin: 0 }}>Actividad</h3>
            <Link className="btn btn-sm btn-p" href="/panel/estadisticas">Ver estadísticas</Link>
          </div>
          {[wa7, wa30, num7, num30].includes(null) && <p role="alert">Faltan datos. Intenta recargar.</p>}
          <div className="resumen-pedidos">
            <section className="resumen-pedido" aria-label="Intentos por WhatsApp">
              <p className="small"><strong>Intentos por WhatsApp</strong> <span className="muted">(sin confirmar)</span></p>
              <div className="row resumen-pedido-cifras">
                <div><div className="kpi">{wa7 ?? "—"}</div><div className="small muted">últimos 7 días</div></div>
                <div><div className="kpi">{wa30 ?? "—"}</div><div className="small muted">últimos 30 días</div></div>
              </div>
            </section>
            {(num30 ?? 0) > 0 && (
              <section className="resumen-pedido" aria-label="Pedidos con número">
                <p className="small"><strong>Con número</strong> <span className="muted">(en «Pedidos»)</span></p>
                <div className="row resumen-pedido-cifras">
                  <div><div className="kpi">{num7 ?? "—"}</div><div className="small muted">últimos 7 días</div></div>
                  <div><div className="kpi">{num30 ?? "—"}</div><div className="small muted">últimos 30 días</div></div>
                </div>
              </section>
            )}
          </div>
          {pedidos && mesa && top.length > 0 && (
            <>
              <h4 style={{ margin: "12px 0 6px" }}>Platillos más elegidos · 30 días</h4>
              {((wa30 ?? 0) > 300 || (num30 ?? 0) > 300) && <p className="small muted">Muestra de hasta 300 registros recientes por canal.</p>}
              <ol style={{ margin: 0, paddingLeft: 20 }}>{top.map(([n, c]) => <li key={n}>{n} <span className="muted">({c})</span></li>)}</ol>
            </>
          )}
          <p className="small muted" style={{ marginBottom: 0 }}>Cada pedido por WhatsApp cuenta cuando el cliente toca “Enviar pedido por WhatsApp”. Abrir WhatsApp no confirma que lo haya enviado ni pagado.</p>
        </div>
      </div>}
      <InstalarApp />
    </div>
  );
}
