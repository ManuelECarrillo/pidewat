import type { SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import { dinero } from "@/lib/formato";
import { DIAS_CORTOS, VERES, inicioDeHoy, rango, textoFecha, type Ver } from "@/lib/periodos";
import {
  CANALES, TIPOS, cancelado, entre, extras, hace, horasPico, leerRegistros, platillos, suma, validos, variacion, type Canal,
} from "@/lib/reportes";

const ETIQUETAS: Record<Ver, string> = { hoy: "Hoy", ayer: "Ayer", "7d": "7 días", "30d": "30 días", semana: "Semana", mes: "Mes" };

function Cambio({ p, al_reves = false }: { p: number | null; al_reves?: boolean }) {
  if (p === null) return null;
  const bueno = al_reves ? p < 0 : p > 0;
  const clase = p === 0 ? "igual" : bueno ? "up" : "down";
  return <span className={`pill-cambio ${clase}`}>{p === 0 ? "= igual" : `${p > 0 ? "▲" : "▼"} ${Math.abs(p)} %`}</span>;
}

// Tono del mapa de horas: de 0 (vacío) a 4 (lo más lleno)
const tono = (n: number, max: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / max) * 4)));
const hora = (h: number) => `${h % 12 || 12}${h < 12 ? "am" : "pm"}`;

type Negocio = { id: string; name: string };
export default async function VistaReportes({ sb, negocio, q, ahora = new Date() }: { sb: SupabaseClient; negocio: Negocio; q: { ver?: string; atras?: string }; ahora?: Date }) {
  const ver: Ver = VERES.includes(q.ver as Ver) ? (q.ver as Ver) : "7d";
  const navegable = ver === "semana" || ver === "mes";
  const atras = navegable ? Math.min(Math.max(Number.parseInt(q.atras || "0", 10) || 0, 0), ver === "mes" ? 24 : 104) : 0;
  const r = rango(ver, atras, ahora);

  // Una lectura para el periodo y su comparación, y otra para «hoy» y las horas pico (últimas 4 semanas)
  const recienteDesde = hace(27, new Date(inicioDeHoy(ahora) + 6 * 3_600_000));
  const [periodo, reciente, productosRes] = await Promise.all([
    leerRegistros(sb, negocio.id, r.previo.inicio, r.fin),
    leerRegistros(sb, negocio.id, recienteDesde, new Date(ahora.getTime() + 60_000)),
    sb.from("products").select("name, available").eq("business_id", negocio.id),
  ]);

  // ── Hoy en vivo ──
  const hoy = rango("hoy", 0, ahora);
  const deHoy = entre(reciente.registros, hoy.inicio, hoy.fin);
  const hoyOk = suma(validos(deHoy));
  const hoyAntes = suma(validos(entre(reciente.registros, hoy.previo.inicio, hoy.previo.fin)));
  const enCocina = deHoy.filter((x) => x.estado === "nuevo" || x.estado === "preparando").length;
  const canceladosHoy = deHoy.filter(cancelado);

  // ── Periodo elegido ──
  const actual = entre(periodo.registros, r.inicio, r.fin);
  const anterior = entre(periodo.registros, r.previo.inicio, r.previo.fin);
  const ok = validos(actual), okAntes = validos(anterior);
  const total = suma(ok), totalAntes = suma(okAntes);
  const promedio = total.pedidos ? total.monto / total.pedidos : 0;
  const promedioAntes = totalAntes.pedidos ? totalAntes.monto / totalAntes.pedidos : 0;
  const canc = actual.filter(cancelado), cancAntes = anterior.filter(cancelado);

  let partes = r.partes.map((p) => ({ ...p, ...suma(entre(ok, p.inicio, p.fin)) }));
  if (r.unidad === "hora") {
    const con = partes.map((p, i) => (p.pedidos ? i : -1)).filter((i) => i >= 0);
    partes = con.length ? partes.slice(con[0], con[con.length - 1] + 1) : [];
  }
  const maximo = Math.max(1, ...partes.map((x) => x.monto));
  const mejor = partes.length ? partes.reduce((a, b) => (b.monto > a.monto ? b : a)) : null;

  const lista = platillos(ok, okAntes);
  const top = lista.slice(0, 5), resto = lista.slice(5);
  const maxCant = Math.max(1, ...lista.map((x) => x.cantidad));
  const vendidos = new Set(lista.map((x) => x.nombre));
  const nadie = (productosRes.data || []).filter((p) => p.available !== false && !vendidos.has(p.name as string)).map((p) => p.name as string);
  const opciones = extras(ok).slice(0, 8);

  const porCanal = (["whatsapp", "mostrador", "cliente"] as Canal[]).map((c) => ({ c, ...suma(ok.filter((x) => x.canal === c)) })).filter((x) => x.pedidos);
  const porTipo = Object.keys(TIPOS).map((t) => ({ t, n: ok.filter((x) => x.tipo === t).length })).filter((x) => x.n);
  const conTipo = porTipo.reduce((s, x) => s + x.n, 0);

  // ── Horas pico (últimas 4 semanas, sin cancelados) ──
  const celdas = horasPico(validos(entre(reciente.registros, recienteDesde, hoy.fin)));
  const porHora = Array.from({ length: 24 }, (_, h) => celdas.reduce((s, d) => s + d[h], 0));
  const horas = porHora.map((n, h) => (n ? h : -1)).filter((h) => h >= 0);
  const desdeH = horas.length ? horas[0] : 0, hastaH = horas.length ? horas[horas.length - 1] : -1;
  const maxCelda = Math.max(1, ...celdas.flat());
  const totalCeldas = celdas.flat().reduce((s, n) => s + n, 0);
  let pico: { d: number; h: number; n: number } | null = null;
  for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) if (!pico || celdas[d][h] > pico.n) pico = { d, h, n: celdas[d][h] };
  // Bloque de 2 horas más fuerte de toda la semana
  let bloque = { h: 0, n: 0 };
  for (let h = 0; h < 23; h++) if (porHora[h] + porHora[h + 1] > bloque.n) bloque = { h, n: porHora[h] + porHora[h + 1] };

  // ── Corte del día para WhatsApp ──
  const topHoy = platillos(validos(deHoy), []).slice(0, 3);
  const corte = [
    `*Corte de ${textoFecha(ahora)}* · ${negocio.name}`,
    `Vendido: ${dinero(hoyOk.monto)} (${hoyOk.pedidos} ${hoyOk.pedidos === 1 ? "pedido" : "pedidos"})`,
    hoyOk.pedidos ? `Ticket promedio: ${dinero(Math.round(hoyOk.monto / hoyOk.pedidos))}` : "",
    topHoy.length ? `Lo más pedido: ${topHoy.map((x) => `${x.nombre} (${x.cantidad})`).join(", ")}` : "",
    canceladosHoy.length ? `Cancelados: ${canceladosHoy.length} (${dinero(suma(canceladosHoy).monto)})` : "",
    "_Incluye pedidos por WhatsApp sin confirmar._",
  ].filter(Boolean).join("\n");

  const enlace = (v: Ver, n = 0) => `/panel/estadisticas?ver=${v}${n ? `&atras=${n}` : ""}`;
  const parcial = periodo.parcial || reciente.parcial;
  const dif = variacion(total.monto, totalAntes.monto);
  const difHoy = variacion(hoyOk.monto, hoyAntes.monto);

  return (
    <div className="stack estadisticas">
      <div>
        <h1 style={{ margin: 0, fontSize: "1.5rem" }}>Reportes</h1>
        <p className="small muted" style={{ margin: "4px 0 0" }}>Incluye pedidos por WhatsApp sin confirmar y pedidos con número. El importe no es lo cobrado.</p>
      </div>

      {parcial && <div role="alert" className="alerta">Faltan datos de este periodo. Revisa un periodo más corto o vuelve a cargar.</div>}

      <section className="card rep-hoy" aria-label="Hoy">
        <div className="small rep-suave">Vendido hoy (hasta ahora)</div>
        <div className="rep-grande">{dinero(hoyOk.monto)}</div>
        {difHoy !== null
          ? <div className="small rep-suave"><Cambio p={difHoy} /> vs. {hoy.vs} ({dinero(hoyAntes.monto)})</div>
          : <div className="small rep-suave">Sin pedidos {hoy.vs} para comparar.</div>}
        <div className="rep-cuatro">
          <div><b>{hoyOk.pedidos}</b><span className="small rep-suave">pedidos</span></div>
          <div><b>{dinero(hoyOk.pedidos ? Math.round(hoyOk.monto / hoyOk.pedidos) : 0)}</b><span className="small rep-suave">ticket promedio</span></div>
          <div><b>{enCocina}</b><span className="small rep-suave">en cocina ahora</span></div>
          <div><b>{canceladosHoy.length}</b><span className="small rep-suave">{canceladosHoy.length ? `cancelados (${dinero(suma(canceladosHoy).monto)})` : "cancelados"}</span></div>
        </div>
      </section>

      <nav className="rep-chips" aria-label="Periodo">
        {VERES.map((v) => (
          <Link key={v} href={enlace(v)} className={v === ver ? "on" : ""} aria-current={v === ver ? "page" : undefined}>{ETIQUETAS[v]}</Link>
        ))}
      </nav>

      {navegable && (
        <div className="periodo-nav">
          <Link className="btn btn-sm" href={enlace(ver, atras + 1)} aria-label={ver === "semana" ? "Semana anterior" : "Mes anterior"}>‹ Antes</Link>
          <div className="periodo-titulo"><span className="small muted">{r.nombre}</span><strong>{r.titulo}</strong></div>
          {atras > 0
            ? <Link className="btn btn-sm" href={enlace(ver, atras - 1)} aria-label={ver === "semana" ? "Semana siguiente" : "Mes siguiente"}>Después ›</Link>
            : <span className="btn btn-sm periodo-vacio" aria-hidden="true">Después ›</span>}
        </div>
      )}

      {ver !== "hoy" && <section className="card" aria-labelledby="resumen">
        <h2 id="resumen" className="rep-h2">{r.nombre} {!navegable && <span className="small muted rep-normal">{r.titulo}</span>}</h2>
        <div className="rep-kpis">
          <div><span className="small muted">Vendido</span><b>{dinero(total.monto)}</b><Cambio p={dif} /></div>
          <div><span className="small muted">Pedidos</span><b>{total.pedidos}</b><Cambio p={variacion(total.pedidos, totalAntes.pedidos)} /></div>
          <div><span className="small muted">Ticket promedio</span><b>{dinero(Math.round(promedio))}</b><Cambio p={variacion(promedio, promedioAntes)} /></div>
          <div><span className="small muted">Cancelados</span><b>{canc.length}{canc.length ? ` · ${dinero(suma(canc).monto)}` : ""}</b><Cambio p={variacion(canc.length, cancAntes.length)} al_reves /></div>
        </div>
        <p className="small muted" style={{ margin: "10px 0 0" }}>
          {totalAntes.pedidos ? `Comparado con ${r.vs} (${dinero(totalAntes.monto)}, ${totalAntes.pedidos} pedidos).` : `Sin pedidos para comparar con ${r.vs}.`}
        </p>
      </section>}

      <section className="card" aria-labelledby="por-parte">
        <h2 id="por-parte" className="rep-h2">Por {r.unidad}</h2>
        {total.pedidos === 0 ? (
          <p className="muted" style={{ margin: 0 }}>Sin pedidos en este periodo.</p>
        ) : (
          <ul className="barras">
            {partes.map((x) => (
              <li key={x.etiqueta}>
                <span className="barras-etiqueta">{x.etiqueta}</span>
                <span className="barras-pista"><span className={`barras-barra${x.monto > 0 ? " con" : ""}${mejor && x.etiqueta === mejor.etiqueta && partes.length > 1 ? " mejor" : ""}`} style={{ width: `${(x.monto / maximo) * 100}%` }} /></span>
                <span className="barras-cifra"><strong>{dinero(x.monto)}</strong><span className="small muted">{x.pedidos} {x.pedidos === 1 ? "pedido" : "pedidos"}</span></span>
              </li>
            ))}
          </ul>
        )}
        {total.pedidos > 0 && mejor && partes.length > 1 && <p className="small muted" style={{ margin: "10px 0 0" }}>Tu mejor {r.unidad}: <strong>{mejor.etiqueta}</strong>, con {dinero(mejor.monto)}.</p>}
      </section>

      <section className="card" aria-labelledby="horas">
        <h2 id="horas" className="rep-h2">¿A qué hora se llena? <span className="small muted rep-normal">últimas 4 semanas</span></h2>
        {totalCeldas === 0 ? (
          <p className="muted" style={{ margin: 0 }}>Todavía no hay pedidos para ver tus horas fuertes.</p>
        ) : (
          <>
            <div className="rep-mapa" role="table" aria-label="Pedidos por día y hora">
              <div role="row" className="rep-fila"><span role="columnheader" />{DIAS_CORTOS.map((d) => <span key={d} role="columnheader" className="rep-dia">{d.slice(0, 1)}</span>)}</div>
              {Array.from({ length: hastaH - desdeH + 1 }, (_, i) => desdeH + i).map((h) => (
                <div role="row" className="rep-fila" key={h}>
                  <span role="rowheader" className="rep-hora">{hora(h)}</span>
                  {celdas.map((d, di) => <span key={di} role="cell" className={`rep-celda t${tono(d[h], maxCelda)}`} title={`${DIAS_CORTOS[di]} ${hora(h)}: ${d[h]} pedidos`} aria-label={`${DIAS_CORTOS[di]} ${hora(h)}: ${d[h]} pedidos`} />)}
                </div>
              ))}
            </div>
            <div className="rep-leyenda small muted">Menos {[0, 1, 2, 3, 4].map((t) => <i key={t} className={`rep-celda t${t}`} />)} Más</div>
            {pico && <p className="small" style={{ margin: "10px 0 0" }}>Tu hora más fuerte: <b>{DIAS[pico.d]} de {hora(pico.h)} a {hora((pico.h + 1) % 24)}</b>. Cualquier día, de {hora(bloque.h)} a {hora((bloque.h + 2) % 24)} entra {Math.round((bloque.n / totalCeldas) * 100)} % de tus pedidos.</p>}
          </>
        )}
      </section>

      <section className="card" aria-labelledby="platillos">
        <h2 id="platillos" className="rep-h2">Platillos</h2>
        {lista.length === 0 ? <p className="muted" style={{ margin: 0 }}>Sin platillos pedidos en este periodo.</p> : (
          <>
            <TablaPlatillos filas={top} desde={1} maxCant={maxCant} total={total.monto} />
            {resto.length > 0 && (
              <details className="rep-mas">
                <summary className="btn">Ver los {lista.length} platillos</summary>
                <TablaPlatillos filas={resto} desde={6} maxCant={maxCant} total={total.monto} />
              </details>
            )}
          </>
        )}
        {opciones.length > 0 && (
          <>
            <h3 className="rep-h3">Opciones y extras más pedidos</h3>
            <div className="rep-tags">{opciones.map(([o, n]) => <span key={o} className="rep-tag">{o} · {n}</span>)}</div>
          </>
        )}
        {nadie.length > 0 && total.pedidos > 0 && (
          <div className="rep-aviso">
            <b>Nadie los pidió en este periodo:</b> {nadie.slice(0, 8).join(", ")}{nadie.length > 8 ? ` y ${nadie.length - 8} más` : ""}. ¿Los quitas, los cambias de lugar o les haces promoción?
          </div>
        )}
      </section>

      {total.pedidos > 0 && (
        <section className="card" aria-labelledby="como">
          <h2 id="como" className="rep-h2">¿Cómo te piden?</h2>
          <div className="rep-pila" aria-hidden="true">
            {porCanal.map((x) => <span key={x.c} className={`rep-c-${x.c}`} style={{ width: `${(x.pedidos / total.pedidos) * 100}%` }} />)}
          </div>
          <ul className="top-productos">
            {porCanal.map((x) => (
              <li key={x.c}>
                <span><i className={`rep-punto rep-c-${x.c}`} />{CANALES[x.c]}{x.c === "whatsapp" && <span className="muted small"> (sin confirmar)</span>}</span>
                <span><b>{x.pedidos}</b> <span className="muted">· {dinero(x.monto)}</span></span>
              </li>
            ))}
          </ul>
          {conTipo > 0 && (
            <>
              <h3 className="rep-h3">Para dónde</h3>
              <div className="rep-tags">{porTipo.map((x) => <span key={x.t} className="rep-tag">{TIPOS[x.t]} · {Math.round((x.n / conTipo) * 100)} %</span>)}</div>
            </>
          )}
        </section>
      )}

      <section className="card" aria-labelledby="corte">
        <h2 id="corte" className="rep-h2">Corte del día</h2>
        <p className="small muted" style={{ margin: "0 0 10px" }}>El resumen de hoy listo para mandártelo a ti o a tu socio: vendido, pedidos, lo más pedido y cancelados.</p>
        <div className="rep-acciones">
          <a className="btn btn-wa" href={`https://wa.me/?text=${encodeURIComponent(corte)}`}>Mandar por WhatsApp</a>
          <a className="btn" href={`/panel/estadisticas/excel?ver=${ver}${atras ? `&atras=${atras}` : ""}`}>Descargar Excel</a>
        </div>
        <p className="small muted" style={{ margin: "8px 0 0" }}>El Excel trae cada platillo de cada pedido de «{r.nombre.toLowerCase()}».</p>
      </section>
    </div>
  );
}

const DIAS = ["el lunes", "el martes", "el miércoles", "el jueves", "el viernes", "el sábado", "el domingo"];

function TablaPlatillos({ filas, desde, maxCant, total }: { filas: ReturnType<typeof platillos>; desde: number; maxCant: number; total: number }) {
  return (
    <ol className="rep-platillos" start={desde}>
      {filas.map((x, i) => {
        const p = variacion(x.cantidad, x.antes);
        return (
          <li key={x.nombre}>
            <span className="rep-pos">{desde + i}</span>
            <span className="rep-nombre">{x.nombre}<span className="rep-pct"><i style={{ width: `${(x.cantidad / maxCant) * 100}%` }} /></span></span>
            <span className="rep-num"><b>{x.cantidad}</b> pzs<br /><span className="small muted">{dinero(x.monto)}{total ? ` · ${Math.round((x.monto / total) * 100)} %` : ""}</span></span>
            <span className={`rep-flecha ${p === null || p === 0 ? "" : p > 0 ? "up" : "down"}`} aria-label={p === null ? "nuevo" : p === 0 ? "igual" : p > 0 ? "sube" : "baja"}>{p === null ? "•" : p === 0 ? "=" : p > 0 ? "▲" : "▼"}</span>
          </li>
        );
      })}
    </ol>
  );
}

