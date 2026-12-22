"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { dinero } from "@/lib/formato";

type Linea = { nombre: string; cantidad: number; precio: number; nota?: string };
type Orden = { id: string; numero: number; origen?: string | null; tipo?: string | null; mesa: string | null; nombre: string | null; notas: string | null; items: Linea[]; total: number; estado: string; created_at: string; hechos?: number[] | null };
type Vista = "cocina" | "listos" | "todos";

const SIGUIENTE: Record<string, { estado: string; texto: string } | undefined> = {
  nuevo: { estado: "preparando", texto: "Empezar" },
  preparando: { estado: "listo", texto: "Ya está listo" },
  listo: { estado: "entregado", texto: "Entregado" },
};
const ETIQUETA: Record<string, string> = { nuevo: "Nuevo", preparando: "Preparando", listo: "Listo", entregado: "Entregado", cancelado: "Cancelado" };

function pitido() {
  try {
    const ctx = new AudioContext();
    [0, 0.25].forEach((t) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.25, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.2);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2);
    });
  } catch {}
}

const destino = (o: Orden) => (o.tipo === "domicilio" ? "A domicilio" : o.tipo === "recoger" ? "Para llevar" : o.mesa ? `Mesa ${o.mesa}` : "Comer aquí");

// Pantalla de pedidos del negocio: pregunta cada 4 segundos si hay pedidos nuevos y suena cuando llegan.
// `registrado` = número del pedido que el dueño acaba de anotar en «Tomar pedido».
// `guardaPedidos` = los pedidos que mandan los clientes también caen en esta lista (seguimiento o cocina).
export default function Cocina({ registrado, avisos, guardaPedidos = true }: { registrado?: number; avisos?: ReactNode; guardaPedidos?: boolean }) {
  const [ordenes, setOrdenes] = useState<Orden[] | null>(null);
  const [vista, setVista] = useState<Vista>("cocina");
  const [sonido, setSonido] = useState(false);
  const [sinRed, setSinRed] = useState(false);
  const [seguro, setSeguro] = useState<string | null>(null);
  const [actualizando, setActualizando] = useState<Set<string>>(() => new Set());
  const [fallos, setFallos] = useState<Record<string, { mensaje: string; estado: string }>>({});
  const [, setReloj] = useState(0);
  const vistos = useRef<Set<string> | null>(null);
  const sonidoRef = useRef(false);
  const moviendo = useRef(new Set<string>());
  // Renglones que se están guardando ahora mismo: mientras tanto, lo que llega del servidor no los pisa
  const marcando = useRef(new Map<string, boolean>());
  sonidoRef.current = sonido;

  const conMarcasPendientes = (o: Orden): Orden => {
    if (!Array.isArray(o.hechos) || !marcando.current.size) return o;
    let hechos = o.hechos;
    marcando.current.forEach((hecho, llave) => {
      const [id, r] = llave.split(":");
      if (id !== o.id) return;
      const i = Number(r);
      hechos = hecho ? (hechos.includes(i) ? hechos : [...hechos, i]) : hechos.filter((x) => x !== i);
    });
    return { ...o, hechos };
  };

  const cargar = useCallback(async () => {
    try {
      const r = await fetch("/api/cocina", { cache: "no-store" });
      const d = await r.json();
      if (!d.ok) throw new Error();
      const lista = d.ordenes as Orden[];
      const nuevos = lista.filter((o) => o.estado === "nuevo" && vistos.current && !vistos.current.has(o.id));
      if (nuevos.length && sonidoRef.current) pitido();
      vistos.current = new Set(lista.map((o) => o.id));
      setOrdenes(lista.map((o) => conMarcasPendientes(o)));
      setSinRed(false);
    } catch { setSinRed(true); }
  }, []);

  useEffect(() => {
    cargar();
    // Con la pestaña oculta no se pregunta; al volver se actualiza de inmediato
    const t = setInterval(() => { if (!document.hidden) cargar(); }, 4000);
    const r = setInterval(() => setReloj((x) => x + 1), 30_000);
    // Mientras la lista está a la vista, se pide al celular que no apague la pantalla (si lo permite)
    let candado: { release: () => Promise<void> } | null = null;
    const despertar = async () => {
      try { candado = await (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen") ?? null; } catch {}
    };
    const alVolver = () => { if (!document.hidden) { cargar(); despertar(); } };
    despertar();
    document.addEventListener("visibilitychange", alVolver);
    return () => { clearInterval(t); clearInterval(r); document.removeEventListener("visibilitychange", alVolver); candado?.release().catch(() => {}); };
  }, [cargar]);

  // El sonido se recuerda en este celular, pero el navegador solo deja prenderlo con un toque:
  // si estaba prendido, el primer toque en la pantalla lo vuelve a activar.
  useEffect(() => {
    let quiere = false;
    try { quiere = localStorage.getItem("pidewat:sonido") === "1"; } catch {}
    if (!quiere) return;
    const activar = () => { setSonido(true); pitido(); };
    document.addEventListener("pointerdown", activar, { once: true });
    return () => document.removeEventListener("pointerdown", activar);
  }, []);
  useEffect(() => {
    if (sonidoRef.current !== sonido) return;
    try { if (sonido) localStorage.setItem("pidewat:sonido", "1"); } catch {}
  }, [sonido]);
  const apagarSonido = () => { setSonido(false); try { localStorage.removeItem("pidewat:sonido"); } catch {} };

  async function mover(id: string, estado: string) {
    if (moviendo.current.has(id)) return;
    const anterior = ordenes?.find((o) => o.id === id)?.estado;
    if (!anterior) return;
    moviendo.current.add(id);
    setSeguro(null);
    setActualizando((ids) => new Set(ids).add(id));
    setFallos((x) => { const { [id]: _, ...resto } = x; return resto; });
    setOrdenes((l) => l && l.map((o) => (o.id === id ? { ...o, estado } : o)));
    try {
      const r = await fetch("/api/cocina", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, estado }) });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d?.ok) throw new Error();
      setSinRed(false);
      cargar();
    } catch {
      setOrdenes((l) => l && l.map((o) => (o.id === id && o.estado === estado ? { ...o, estado: anterior } : o)));
      setFallos((x) => ({ ...x, [id]: { mensaje: "No se pudo guardar el cambio. Revisa la conexión y vuelve a intentarlo.", estado } }));
    } finally {
      moviendo.current.delete(id);
      setActualizando((ids) => { const siguiente = new Set(ids); siguiente.delete(id); return siguiente; });
    }
  }

  // Checklist del pedido: tocar un platillo lo marca como hecho (o lo desmarca). Se ve igual en todos los
  // celulares del negocio. Si el pedido era nuevo, al marcar el primero pasa solo a «Preparando».
  async function marcar(o: Orden, renglon: number) {
    const llave = `${o.id}:${renglon}`;
    if (marcando.current.has(llave)) return;
    const hecho = !(o.hechos || []).includes(renglon);
    marcando.current.set(llave, hecho);
    setFallos((x) => { const { [o.id]: _, ...resto } = x; return resto; });
    setOrdenes((l) => l && l.map((x) => x.id !== o.id ? x : {
      ...x,
      estado: hecho && x.estado === "nuevo" ? "preparando" : x.estado,
      hechos: hecho ? [...(x.hechos || []), renglon] : (x.hechos || []).filter((i) => i !== renglon),
    }));
    try {
      const r = await fetch("/api/cocina", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: o.id, renglon, hecho }) });
      const d = await r.json().catch(() => null);
      if (!r.ok || !d?.ok) throw new Error();
      marcando.current.delete(llave);
      setOrdenes((l) => l && l.map((x) => (x.id === o.id ? conMarcasPendientes({ ...x, hechos: d.hechos, estado: d.estado }) : x)));
      setSinRed(false);
    } catch {
      marcando.current.delete(llave);
      setOrdenes((l) => l && l.map((x) => x.id !== o.id ? x : {
        ...x, hechos: hecho ? (x.hechos || []).filter((i) => i !== renglon) : [...(x.hechos || []), renglon],
      }));
      setFallos((x) => ({ ...x, [o.id]: { mensaje: "No se pudo guardar la palomita. Revisa la conexión y vuelve a tocar el platillo.", estado: "" } }));
      cargar();
    }
  }

  const lista = (ordenes || []).filter((o) =>
    vista === "cocina" ? o.estado === "nuevo" || o.estado === "preparando" : vista === "listos" ? o.estado === "listo" : true);
  const cuenta = (e: string[]) => (ordenes || []).filter((o) => e.includes(o.estado)).length;
  const minutos = (f: string) => Math.max(0, Math.round((Date.now() - new Date(f).getTime()) / 60_000));

  return (
    <div>
      <div className="row between" style={{ marginBottom: 12 }}>
        <h1 style={{ fontSize: "1.5rem", margin: 0 }}>Pedidos</h1>
        <Link href="/panel/pedidos/nuevo" className="btn btn-p tomar-pedido">＋ Tomar pedido</Link>
      </div>
      {registrado ? <div className="alerta alerta-ok" role="status" style={{ marginBottom: 10 }}>Pedido <strong>#{registrado}</strong> registrado. Dile su número al cliente.</div> : null}
      <div className="avisos-fila">
        <button type="button" className={`aviso-boton ${sonido ? "on" : ""}`} aria-pressed={sonido} onClick={() => { if (sonido) apagarSonido(); else { setSonido(true); pitido(); } }}>
          <b>{sonido ? "🔔 Sonido prendido" : "🔕 Sonido apagado"}</b>
          <span>{sonido ? "Suena al llegar un pedido" : "Toca para prenderlo"}</span>
        </button>
        {avisos}
      </div>
      {sinRed && <div className="alerta" style={{ marginBottom: 10 }}>Sin conexión. Reintentando…</div>}
      <div className="seg cocina-filtros">
        <button className={vista === "cocina" ? "on" : ""} aria-pressed={vista === "cocina"} onClick={() => setVista("cocina")}>Por hacer ({cuenta(["nuevo", "preparando"])})</button>
        <button className={vista === "listos" ? "on" : ""} aria-pressed={vista === "listos"} onClick={() => setVista("listos")}>Listos ({cuenta(["listo"])})</button>
        <button className={vista === "todos" ? "on" : ""} aria-pressed={vista === "todos"} onClick={() => setVista("todos")}>Todos ({(ordenes || []).length})</button>
      </div>
      {ordenes === null && <p className="muted">Cargando…</p>}
      {ordenes && !lista.length && (
        <div className="cocina-vacia">
          <strong>{vista === "cocina" ? "No hay pedidos por hacer" : "Nada por aquí"}</strong>
          {vista === "cocina" && (guardaPedidos
            ? <p>Aquí caen los de tus clientes y los que anotas con «Tomar pedido».</p>
            : <p>Aquí caen los que anotas con «Tomar pedido». Los de tus clientes te llegan solo por WhatsApp; si también los quieres en esta lista, prende el <Link href="/panel/negocio#seguimiento">seguimiento del pedido</Link>.</p>)}
        </div>
      )}
      <div className="cocina">
        {lista.map((o) => {
          const sig = SIGUIENTE[o.estado];
          const actualizandoOrden = actualizando.has(o.id);
          const hechos = o.hechos || [];
          // La checklist solo aparece si la base ya tiene la columna (migración 2026-12-21) y el pedido sigue en cocina
          const conLista = Array.isArray(o.hechos) && (o.estado === "nuevo" || o.estado === "preparando") && o.items.length > 1;
          return (
            <article key={o.id} className={`card orden ${o.estado}`}>
              <header className="orden-cabeza">
                <div className="orden-num"><span>Pedido</span><strong>#{o.numero}</strong></div>
                <div className="orden-meta">
                  <b>{destino(o)}</b>
                  <span>Hace {minutos(o.created_at)} min · {o.origen === "mostrador" ? `${o.nombre && o.nombre !== "Mostrador" ? `${o.nombre} · ` : ""}lo anotaste tú` : o.nombre}</span>
                </div>
                <span className="orden-estado"><i aria-hidden="true" />{ETIQUETA[o.estado]}</span>
              </header>
              {conLista && <div className="orden-avance small" aria-live="polite">{hechos.length === o.items.length ? "✅ Todo listo, ya puedes marcarlo" : `${hechos.length} de ${o.items.length} · toca lo que ya esté`}</div>}
              <div className="orden-lineas">
                {o.items.map((l, i) => {
                  const contenido = (
                    <>
                      <span className="lin-cant">{conLista ? (hechos.includes(i) ? "✓" : `${l.cantidad}×`) : `${l.cantidad}×`}</span>
                      <div className="lin-txt">
                        <b>{conLista && hechos.includes(i) ? `${l.cantidad}× ${l.nombre}` : l.nombre}</b>
                        {l.nota && <div className={`small ${/\bsin\b/i.test(l.nota) ? "lin-sin" : ""}`}>{l.nota}</div>}
                      </div>
                    </>
                  );
                  return conLista
                    ? <button key={i} type="button" className={`lin lin-check${hechos.includes(i) ? " hecho" : ""}`} aria-pressed={hechos.includes(i)} onClick={() => marcar(o, i)}>{contenido}</button>
                    : <div key={i} className="lin">{contenido}</div>;
                })}
              </div>
              {o.notas && <div className="orden-nota small">📝 {o.notas}</div>}
              <div className="orden-total"><span>Total</span><b>{dinero(Number(o.total))}</b></div>
              {fallos[o.id] && (
                <div className="alerta alerta-bad small" role="status" style={{ marginTop: 10 }}>
                  {fallos[o.id].mensaje} {fallos[o.id].estado && <button className="btn" disabled={actualizandoOrden} onClick={() => mover(o.id, fallos[o.id].estado)}>Reintentar</button>}
                </div>
              )}
              <div className="row orden-acciones">
                {sig && <button className="btn btn-p grow" disabled={actualizandoOrden} onClick={() => mover(o.id, sig.estado)}>{actualizandoOrden ? "Guardando…" : sig.texto}</button>}
                {(o.estado === "nuevo" || o.estado === "preparando") && (
                  seguro === o.id
                    ? <button className="btn btn-bad" disabled={actualizandoOrden} onClick={() => mover(o.id, "cancelado")}>{actualizandoOrden ? "Guardando…" : "¿Seguro? Cancelar"}</button>
                    : <button className="btn" disabled={actualizandoOrden} onClick={() => setSeguro(o.id)}>Cancelar</button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
