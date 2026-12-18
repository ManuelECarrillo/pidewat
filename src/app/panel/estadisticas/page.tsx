import Link from "next/link";
import { dinero } from "@/lib/formato";
import { periodo, type Tipo } from "@/lib/periodos";
import { requiereDueno } from "@/lib/sesion";

export const metadata = { title: "Estadísticas" };

type Linea = { nombre?: string; cantidad?: number; precio?: number };
type Fila = { total: number | string | null; items: unknown; created_at: string };
type Resumen = { pedidos: number; monto: number };

const suma = (filas: Fila[]): Resumen => ({ pedidos: filas.length, monto: filas.reduce((s, f) => s + (Number(f.total) || 0), 0) });

function cambio(ahora: number, antes: number) {
  if (!antes) return null;
  const p = Math.round(((ahora - antes) / antes) * 100);
  return p === 0 ? "igual que" : p > 0 ? `${p}% más que` : `${-p}% menos que`;
}

// Lo que le pidieron al negocio por semana o por mes. Solo lectura y con la sesión del dueño (RLS: solo sus pedidos).
export default async function Estadisticas({ searchParams }: { searchParams: Promise<{ ver?: string; atras?: string }> }) {
  const q = await searchParams;
  const tipo: Tipo = q.ver === "mes" ? "mes" : "semana";
  const atras = Math.min(Math.max(Number.parseInt(q.atras || "0", 10) || 0, 0), tipo === "mes" ? 24 : 104);
  const { sb, negocio } = await requiereDueno();
  const p = periodo(tipo, atras);
  const previo = periodo(tipo, atras + 1);

  const leer = async (desde: Date, hasta: Date) => {
    const [{ data: wa, count: nWa }, { data: app, count: nApp }] = await Promise.all([
      sb.from("order_events").select("total, items, created_at", { count: "exact" }).eq("business_id", negocio.id)
        .gte("created_at", desde.toISOString()).lt("created_at", hasta.toISOString()).limit(5000),
      sb.from("orders").select("total, items, created_at", { count: "exact" }).eq("business_id", negocio.id).neq("estado", "cancelado")
        .gte("created_at", desde.toISOString()).lt("created_at", hasta.toISOString()).limit(5000),
    ]);
    return { parcial: !wa || !app || nWa !== wa.length || nApp !== app.length, wa: (wa || []) as Fila[], app: (app || []) as Fila[] };
  };
  const [actual, anterior] = await Promise.all([leer(p.inicio, p.fin), leer(previo.inicio, previo.fin)]);

  const todas = [...actual.wa, ...actual.app];
  const total = suma(todas);
  const totalAntes = suma([...anterior.wa, ...anterior.app]);
  const promedio = total.pedidos ? total.monto / total.pedidos : 0;

  const partes = p.partes.map((parte) => {
    const filas = todas.filter((f) => { const t = new Date(f.created_at).getTime(); return t >= parte.inicio.getTime() && t < parte.fin.getTime(); });
    return { ...parte, ...suma(filas) };
  });
  const maximo = Math.max(1, ...partes.map((x) => x.monto));
  const mejor = partes.reduce((a, b) => (b.monto > a.monto ? b : a), partes[0]);

  const productos = new Map<string, { cantidad: number; monto: number }>();
  for (const f of todas) {
    for (const l of (Array.isArray(f.items) ? f.items : []) as Linea[]) {
      if (!l?.nombre) continue;
      const x = productos.get(l.nombre) || { cantidad: 0, monto: 0 };
      x.cantidad += Number(l.cantidad) || 0;
      x.monto += (Number(l.cantidad) || 0) * (Number(l.precio) || 0);
      productos.set(l.nombre, x);
    }
  }
  const top = [...productos.entries()].sort((a, b) => b[1].cantidad - a[1].cantidad).slice(0, 5);

  const enlace = (t: Tipo, n: number) => `/panel/estadisticas?ver=${t}${n ? `&atras=${n}` : ""}`;
  const nombrePeriodo = tipo === "semana" ? (atras === 0 ? "Esta semana" : atras === 1 ? "La semana pasada" : "Semana") : atras === 0 ? "Este mes" : "Mes";
  const vsTexto = tipo === "semana" ? "la semana anterior" : "el mes anterior";
  const dif = cambio(total.monto, totalAntes.monto);
  const wa = suma(actual.wa), app = suma(actual.app);

  return (
    <div className="stack estadisticas">
      <div>
        <h1 style={{ margin: 0, fontSize: "1.5rem" }}>Estadísticas</h1>
        <p className="small muted" style={{ margin: "4px 0 0" }}>Incluye intentos de WhatsApp y pedidos con número. El importe no representa ventas cobradas.</p>
      </div>

      <nav className="seg" aria-label="Ver por">
        <Link href={enlace("semana", 0)} className={tipo === "semana" ? "on" : ""} aria-current={tipo === "semana" ? "page" : undefined}>Por semana</Link>
        <Link href={enlace("mes", 0)} className={tipo === "mes" ? "on" : ""} aria-current={tipo === "mes" ? "page" : undefined}>Por mes</Link>
      </nav>

      <div className="periodo-nav">
        <Link className="btn btn-sm" href={enlace(tipo, atras + 1)} aria-label={tipo === "semana" ? "Semana anterior" : "Mes anterior"}>‹ Antes</Link>
        <div className="periodo-titulo">
          <span className="small muted">{nombrePeriodo}</span>
          <strong>{p.titulo}</strong>
        </div>
        {atras > 0
          ? <Link className="btn btn-sm" href={enlace(tipo, atras - 1)} aria-label={tipo === "semana" ? "Semana siguiente" : "Mes siguiente"}>Después ›</Link>
          : <span className="btn btn-sm periodo-vacio" aria-hidden="true">Después ›</span>}
      </div>

      {(actual.parcial || anterior.parcial) && <div role="alert" className="alerta">Faltan datos de {actual.parcial ? "este periodo" : "la comparación anterior"}. Revisa un periodo más corto o vuelve a cargar.</div>}
      {!actual.parcial && <>
      <section className="card stats-cifras" aria-label="Resumen">
        <div>
          <div className="small muted">Importe estimado</div>
          <div className="kpi">{dinero(total.monto)}</div>
          {!anterior.parcial && dif && <div className="small muted">{dif} {vsTexto} ({dinero(totalAntes.monto)})</div>}
        </div>
        <div className="row stats-dos">
          <div><div className="kpi kpi-chico">{total.pedidos}</div><div className="small muted">registros</div></div>
          <div><div className="kpi kpi-chico">{dinero(Math.round(promedio))}</div><div className="small muted">promedio por registro</div></div>
        </div>
      </section>

      <section className="card" aria-labelledby="por-dia">
        <h2 id="por-dia" style={{ fontSize: "1.1rem", margin: "0 0 10px" }}>{tipo === "semana" ? "Por día" : "Por semana"}</h2>
        {total.pedidos === 0 ? (
          <p className="muted" style={{ margin: 0 }}>Sin pedidos en {tipo === "semana" ? "esta semana" : "este mes"}.</p>
        ) : (
          <ul className="barras">
            {partes.map((x) => (
              <li key={x.etiqueta}>
                <span className="barras-etiqueta">{x.etiqueta}</span>
                <span className="barras-pista"><span className={`barras-barra${x.monto > 0 ? " con" : ""}`} style={{ width: `${(x.monto / maximo) * 100}%` }} /></span>
                <span className="barras-cifra"><strong>{dinero(x.monto)}</strong><span className="small muted">{x.pedidos} {x.pedidos === 1 ? "pedido" : "pedidos"}</span></span>
              </li>
            ))}
          </ul>
        )}
        {total.pedidos > 0 && mejor && <p className="small muted" style={{ margin: "10px 0 0" }}>Tu mejor {tipo === "semana" ? "día" : "semana"}: <strong>{mejor.etiqueta}</strong>, con {dinero(mejor.monto)}.</p>}
      </section>

      {top.length > 0 && (
        <section className="card" aria-labelledby="mas-pedido">
          <h2 id="mas-pedido" style={{ fontSize: "1.1rem", margin: "0 0 6px" }}>Platillos más elegidos</h2>
          <ol className="top-productos">
            {top.map(([nombre, x]) => (
              <li key={nombre}><span>{nombre}</span><span className="muted">{x.cantidad} · {dinero(x.monto)}</span></li>
            ))}
          </ol>
        </section>
      )}

      <section className="card" aria-labelledby="de-donde">
        <h2 id="de-donde" style={{ fontSize: "1.1rem", margin: "0 0 6px" }}>De dónde vienen</h2>
        <ul className="top-productos">
          <li><span>Por WhatsApp desde tu menú <span className="muted">(sin confirmar)</span></span><span className="muted">{wa.pedidos} · {dinero(wa.monto)}</span></li>
          <li><span>Con número en «Pedidos»</span><span className="muted">{app.pedidos} · {dinero(app.monto)}</span></li>
        </ul>
        <p className="small muted" style={{ margin: "8px 0 0" }}>Un pedido por WhatsApp cuenta cuando el cliente toca «Enviar pedido». La app no sabe si lo mandó ni si te pagó, así que compáralo con lo que cobraste. Los pedidos cancelados en «Pedidos» no cuentan.</p>
      </section>
      </>}
    </div>
  );
}
