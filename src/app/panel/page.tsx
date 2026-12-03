import Link from "next/link";
import AvisoEstado, { pillEstado } from "@/components/AvisoEstado";
import { precioDe } from "@/lib/planes";
import InstalarApp from "@/components/InstalarApp";
import CompartirLink from "@/components/CompartirLink";
import OnboardingPanel from "@/components/OnboardingPanel";
import BotonEnviar from "@/components/BotonEnviar";
import FormularioConAviso from "@/components/FormularioConAviso";
import { estadoNegocio } from "@/lib/estado";
import { siteUrl } from "@/lib/formato";
import { requiereDueno } from "@/lib/sesion";
import { guardarProducto } from "./acciones";

export default async function Panel({ searchParams }: { searchParams: Promise<{ bienvenida?: string }> }) {
  const { bienvenida } = await searchParams;
  const { sb, negocio } = await requiereDueno();
  const estado = estadoNegocio(negocio);
  const hace30 = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const hace7 = Date.now() - 7 * 86_400_000;

  const hace7iso = new Date(hace7).toISOString();
  const eventos = () => sb.from("order_events").select("id", { count: "exact", head: true }).eq("business_id", negocio.id);
  const ordenes = () => sb.from("orders").select("id", { count: "exact", head: true }).eq("business_id", negocio.id).neq("estado", "cancelado");
  // Las cifras se cuentan en la base; solo se bajan los 300 pedidos más nuevos de cada tipo para «Lo que más te piden»
  const [{ count: wa30 }, { count: wa7 }, { count: num30 }, { count: num7 }, { count: productos }, { data: pedidos }, { data: mesa }] = await Promise.all([
    eventos().gte("created_at", hace30),
    eventos().gte("created_at", hace7iso),
    ordenes().gte("created_at", hace30),
    ordenes().gte("created_at", hace7iso),
    sb.from("products").select("id", { count: "exact", head: true }).eq("business_id", negocio.id),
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
      <AvisoEstado estado={estado} precio={precioDe(negocio).mensual} />
      <InstalarApp />
      <OnboardingPanel
        negocioId={negocio.id}
        tieneProductos={productos !== 0} // solo con 0 confirmado; si la consulta falla (null) no se muestra
        negocioConfigurado={Boolean(negocio.name?.trim() && negocio.whatsapp?.trim() && (negocio.horario || negocio.hours?.trim()))}
        mostrarPorBienvenida={bienvenida === "1"}
      />

      {!productos && (
        <div className="alerta">
          Tu menú está vacío. <Link href="/panel/menu"><strong>Agrega tus primeros platillos</strong></Link>.
        </div>
      )}

      <section className="card acciones-diarias" aria-labelledby="acciones-diarias">
        <div>
          <h2 id="acciones-diarias">Acciones diarias</h2>
          <p className="small muted">Agrega un platillo sin crear una categoría primero.</p>
        </div>
        <FormularioConAviso accion={guardarProducto} className="alta-rapida" exito="Platillo agregado.">
          <label className="f">Nombre del platillo
            <input className="i" name="name" required placeholder="Ej. Hamburguesa clásica" />
          </label>
          <label className="f">Precio
            <input className="i" name="price" inputMode="decimal" required placeholder="0" />
          </label>
          <BotonEnviar>Agregar platillo</BotonEnviar>
        </FormularioConAviso>
        <div className="acciones-diarias-enlaces">
          <Link className="btn btn-p" href="/panel/pedidos/nuevo">Tomar pedido</Link>
          <Link className="btn" href="/panel/menu#precios">Cambiar precio</Link>
          <Link className="btn" href="/panel/menu#disponibilidad">Marcar agotado</Link>
          <Link className="btn" href="/panel/menu#agregar">Agregar detalles o foto</Link>
        </div>
      </section>

      <div className="grid2">
        {/* id «compartir»: el paso 3 de primeros pasos trae aquí, donde están los botones de compartir */}
        <div id="compartir" style={{ display: "grid", scrollMarginTop: 72 }}>
          <CompartirLink url={`${siteUrl()}/${negocio.slug}`} nombre={negocio.name} color={negocio.color} />
        </div>
        <div className="card">
          <div className="row between" style={{ gap: 8 }}>
            <h3 style={{ margin: 0 }}>Tus pedidos</h3>
            <Link className="btn btn-sm btn-p" href="/panel/estadisticas">Ver estadísticas</Link>
          </div>
          <div className="resumen-pedidos">
            <section className="resumen-pedido" aria-label="Pedidos enviados a WhatsApp">
              <p className="small"><strong>Enviados a tu WhatsApp</strong> <span className="muted">(sin confirmar)</span></p>
              <div className="row resumen-pedido-cifras">
                <div><div className="kpi">{wa7 ?? 0}</div><div className="small muted">últimos 7 días</div></div>
                <div><div className="kpi">{wa30 ?? 0}</div><div className="small muted">últimos 30 días</div></div>
              </div>
            </section>
            {(num30 ?? 0) > 0 && (
              <section className="resumen-pedido" aria-label="Pedidos con número">
                <p className="small"><strong>Con número</strong> <span className="muted">(en «Pedidos»)</span></p>
                <div className="row resumen-pedido-cifras">
                  <div><div className="kpi">{num7 ?? 0}</div><div className="small muted">últimos 7 días</div></div>
                  <div><div className="kpi">{num30 ?? 0}</div><div className="small muted">últimos 30 días</div></div>
                </div>
              </section>
            )}
          </div>
          {top.length > 0 && (
            <>
              <h4 style={{ margin: "12px 0 6px" }}>Lo que más te piden</h4>
              <ol style={{ margin: 0, paddingLeft: 20 }}>{top.map(([n, c]) => <li key={n}>{n} <span className="muted">({c})</span></li>)}</ol>
            </>
          )}
          <p className="small muted" style={{ marginBottom: 0 }}>Cada pedido por WhatsApp cuenta cuando el cliente toca “Enviar pedido por WhatsApp”. Abrir WhatsApp no confirma que lo haya enviado ni pagado.</p>
        </div>
      </div>
    </div>
  );
}
