"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Menu from "@/components/Menu";
import type { Categoria, NegocioMenu, Producto } from "@/lib/tipos";
import { FOTOS_POR_MES, MAX_FOTOS, contarProductos, textoCupo, textoSinCupo, type Cupo, leerPrecio, opcionesDeTamanos, type MenuLeido, type ProductoLeido } from "@/lib/menuFoto";
import { borrarBorrador, guardarBorrador, leerBorrador } from "@/lib/borradorMenu";
import { tomarFotos } from "@/lib/fotosPendientes";
import { guardarMenuFoto, leerMenuFoto } from "./acciones";

type Foto = { id: string; blob: Blob; url: string };
type Paso = "fotos" | "leyendo" | "revisar" | "listo";

const MAX_BYTES = 900_000; // por foto

// Achica la foto en el celular antes de mandarla: se lee igual de bien, sube más rápido y cuesta menos.
async function achicar(archivo: File, max = 2000): Promise<Blob> {
  const img = await createImageBitmap(archivo, { imageOrientation: "from-image" });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  const jpg = (calidad: number) => new Promise<Blob>((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error("foto"))), "image/jpeg", calidad));
  // Cuatro fotos juntas deben caber en el límite de 4 MB por envío
  let foto = await jpg(0.85);
  for (const calidad of [0.7, 0.55, 0.4]) {
    if (foto.size <= MAX_BYTES) break;
    foto = await jpg(calidad);
  }
  return foto;
}

const MENSAJES = ["Leyendo tu menú…", "Buscando platillos y precios…", "Acomodando por categorías…", "Ya casi…"];

export default function CargarConFoto({ negocio, productosActuales, cupo }: { negocio: NegocioMenu; productosActuales: number; cupo: Cupo }) {
  const router = useRouter();
  const [paso, setPaso] = useState<Paso>("fotos");
  const [fotos, setFotos] = useState<Foto[]>([]);
  const [error, setError] = useState("");
  const [menu, setMenu] = useState<MenuLeido | null>(null);
  const [vista, setVista] = useState<"revisar" | "ver">("revisar");
  const [preguntar, setPreguntar] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [guardados, setGuardados] = useState(0);
  const [restantes, setRestantes] = useState(cupo.disponibles);
  const cupoAhora: Cupo = { ...cupo, disponibles: restantes };
  const tope = Math.min(MAX_FOTOS, restantes);
  const [mensaje, setMensaje] = useState(0);
  const arriba = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (paso !== "leyendo") return;
    setMensaje(0);
    const t = setInterval(() => setMensaje((m) => Math.min(m + 1, MENSAJES.length - 1)), 9000);
    return () => clearInterval(t);
  }, [paso]);
  useEffect(() => () => fotos.forEach((f) => URL.revokeObjectURL(f.url)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const subir = () => arriba.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  function elegirFotos(e: React.ChangeEvent<HTMLInputElement>) {
    const lista = Array.from(e.target.files || []);
    e.target.value = "";
    agregarFotos(lista);
  }
  // La foto que se tomó desde Inicio llega aquí lista para leerse; si no hay foto, sigue con la revisión que dejó a medias
  useEffect(() => {
    const f = tomarFotos();
    if (f.length) { agregarFotos(f); return; }
    const pendiente = leerBorrador(negocio.id);
    if (pendiente) { setMenu(pendiente); setPaso("revisar"); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function agregarFotos(lista: File[]) {
    setError("");
    const lugar = tope - fotos.length;
    if (lista.length > lugar) setError(restantes < MAX_FOTOS ? `${textoCupo(cupoAhora)}.` : `Puedes mandar hasta ${MAX_FOTOS} fotos a la vez.`);
    const nuevas: Foto[] = [];
    for (const a of lista.slice(0, Math.max(0, lugar))) {
      try {
        const blob = await achicar(a);
        nuevas.push({ id: Math.random().toString(36).slice(2), blob, url: URL.createObjectURL(blob) });
      } catch {
        setError("Una de las fotos no se pudo abrir. Intenta con otra.");
      }
    }
    setFotos((f) => [...f, ...nuevas]);
  }

  // Cada corrección se queda en el celular hasta que guarda
  useEffect(() => { if (paso === "revisar" && menu) guardarBorrador(negocio.id, menu); }, [paso, menu, negocio.id]);

  function quitarFoto(id: string) {
    setFotos((f) => { const x = f.find((y) => y.id === id); if (x) URL.revokeObjectURL(x.url); return f.filter((y) => y.id !== id); });
  }

  async function leer() {
    if (!fotos.length) return;
    setError("");
    setPaso("leyendo");
    subir();
    const fd = new FormData();
    fotos.forEach((f, i) => fd.append("foto", f.blob, `menu-${i + 1}.jpg`));
    try {
      const r = await leerMenuFoto(fd);
      if (!r.ok) { setError(r.mensaje); setPaso("fotos"); return; }
      setMenu(r.menu);
      setRestantes(r.restantes);
      setVista("revisar");
      setPaso("revisar");
    } catch {
      setError("No se pudo leer el menú. Revisa tu conexión e intenta otra vez.");
      setPaso("fotos");
    }
  }

  // ----- Edición de la vista previa -----
  const cambiarCategoria = (ci: number, nombre: string) =>
    setMenu((m) => m && { ...m, categorias: m.categorias.map((c, i) => (i === ci ? { ...c, nombre } : c)) });
  const cambiarProducto = (ci: number, pi: number, cambios: Partial<ProductoLeido>) =>
    setMenu((m) => m && { ...m, categorias: m.categorias.map((c, i) => (i !== ci ? c : { ...c, productos: c.productos.map((p, j) => (j === pi ? { ...p, ...cambios } : p)) })) });
  const quitarProducto = (ci: number, pi: number) =>
    setMenu((m) => m && { ...m, categorias: m.categorias.map((c, i) => (i !== ci ? c : { ...c, productos: c.productos.filter((_, j) => j !== pi) })).filter((c) => c.productos.length) });
  const agregarProducto = (ci: number) =>
    setMenu((m) => m && { ...m, categorias: m.categorias.map((c, i) => (i !== ci ? c : { ...c, productos: [...c.productos, { nombre: "", precio: null, descripcion: "", tamanos: [], duda: "Platillo nuevo: escribe nombre y precio" }] })) });

  const total = menu ? contarProductos(menu) : 0;
  const sinPrecio = menu ? menu.categorias.flatMap((c) => c.productos).filter((p) => p.precio === null || !p.nombre.trim()).length : 0;
  const dudas = menu ? menu.categorias.flatMap((c) => c.productos).filter((p) => p.duda).length : 0;

  // Lo mismo que verá el cliente, con el menú real de Pidewat
  const vistaPrevia = useMemo(() => {
    if (!menu) return null;
    const categorias: Categoria[] = [];
    const productos: Producto[] = [];
    menu.categorias.forEach((c, ci) => {
      const cid = c.nombre ? `c${ci}` : null;
      if (cid) categorias.push({ id: cid, business_id: negocio.id, name: c.nombre, position: ci });
      c.productos.forEach((p, pi) => productos.push({
        id: `p${ci}-${pi}`, business_id: negocio.id, category_id: cid, name: p.nombre || "Sin nombre", description: p.descripcion || null,
        price: p.precio ?? 0, image_url: null, available: true, position: ci * 1000 + pi, ingredientes: [], opciones: opcionesDeTamanos(p),
      }));
    });
    return { categorias, productos };
  }, [menu, negocio.id]);

  async function guardar(modo: "agregar" | "reemplazar") {
    if (!menu) return;
    setPreguntar(false);
    if (sinPrecio) { setError(`Falta nombre o precio en ${sinPrecio === 1 ? "1 platillo" : `${sinPrecio} platillos`} (marcados en rojo). Escríbelo o quítalo.`); setVista("revisar"); subir(); return; }
    setError("");
    setGuardando(true);
    try {
      const r = await guardarMenuFoto(JSON.stringify(menu), modo);
      if (!r.ok) { setError(r.mensaje); subir(); return; }
      borrarBorrador(negocio.id);
      setGuardados(r.productos);
      setPaso("listo");
      subir();
      router.refresh();
    } catch {
      setError("No se pudo guardar. Revisa tu conexión e intenta otra vez. Tu menú no cambió.");
      subir();
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="stack" ref={arriba} style={{ scrollMarginTop: 72 }}>
      {error && <div className="alerta alerta-bad" role="alert">{error}</div>}

      {paso === "fotos" && (
        <>
          {fotos.length > 0 && (
            <section className="card stack">
              <div className="row between"><strong>{fotos.length === 1 ? "¿Se leen bien los precios?" : "¿Se leen bien los precios en todas?"}</strong>{tope > 1 && <span className="small muted" style={{ whiteSpace: "nowrap" }}>{fotos.length} de {tope}</span>}</div>
              <div className={`fotos-menu ${fotos.length === 1 ? "una" : ""}`}>
                {fotos.map((f, i) => (
                  <div key={f.id}>
                    <img src={f.url} alt={`Foto ${i + 1} de tu menú`} />
                    <button type="button" className="btn btn-sm" onClick={() => quitarFoto(f.id)}>{fotos.length === 1 ? "Cambiar foto" : "Quitar"}</button>
                  </div>
                ))}
              </div>
              <button type="button" className="btn btn-p btn-block" onClick={leer}>Sí, leer mi menú</button>
            </section>
          )}

          {!(fotos.length && fotos.length >= tope) && (
            <section className="card stack">
              {fotos.length
                ? <p style={{ margin: 0 }}><strong>¿Tu menú tiene más hojas?</strong> Agrega la que sigue y las leemos juntas.</p>
                : <p style={{ margin: 0 }}>Menú impreso, pizarrón o una hoja con tus platillos y precios. <strong>Lo revisas antes de guardar.</strong></p>}
              {restantes ? (
                <>
                  <div className="row wrap-flex">
                    <label className={`btn ${fotos.length ? "" : "btn-p"} grow`} style={{ minWidth: 150 }}>
                      Tomar foto
                      <input type="file" accept="image/*" capture="environment" onChange={elegirFotos} style={{ display: "none" }} />
                    </label>
                    <label className="btn grow" style={{ minWidth: 150 }}>
                      Elegir de mi galería
                      <input type="file" accept="image/*" multiple onChange={elegirFotos} style={{ display: "none" }} />
                    </label>
                  </div>
                  <ul className="small muted" style={{ margin: 0, paddingLeft: 18 }}>
                    <li>De frente y con buena luz.</li>
                    <li><strong>{textoCupo(cupoAhora)}</strong>{cupo.tipo === "prueba" ? `; con tu plan, ${FOTOS_POR_MES} al mes. Toma una por hoja.` : ". Toma una por hoja."}</li>
                    <li>Cada foto que mandas a leer cuenta, aunque no guardes el menú.</li>
                  </ul>
                </>
              ) : (
                <div className="alerta alerta-bad" style={{ margin: 0 }}>
                  {textoSinCupo(cupo)} Mientras, puedes <Link href="/panel/menu#agregar"><strong>agregar tus platillos a mano</strong></Link>.
                </div>
              )}
            </section>
          )}
        </>
      )}

      {paso === "leyendo" && (
        <section className="card stack" style={{ textAlign: "center", padding: "36px 20px" }} aria-live="polite">
          <div className="cargando-menu" aria-hidden="true" />
          <strong style={{ fontSize: "1.1rem" }}>{MENSAJES[mensaje]}</strong>
          <p className="small muted" style={{ margin: 0 }}>Tarda entre 20 segundos y un minuto. No cierres esta pantalla.</p>
        </section>
      )}

      {paso === "revisar" && menu && vistaPrevia && (
        <>
          <div className="alerta alerta-ok" role="status">
            <strong>Encontramos {total} {total === 1 ? "platillo" : "platillos"}.</strong> Revisa que estén bien. <strong>Nada se guarda hasta que tú digas.</strong>
            {dudas > 0 && <> Marcamos {dudas === 1 ? "1 platillo" : `${dudas} platillos`} que conviene revisar.</>}
          </div>
          {menu.aviso && <div className="alerta">{menu.aviso}</div>}

          <div className="seg" role="tablist">
            <button type="button" role="tab" aria-selected={vista === "revisar"} className={vista === "revisar" ? "on" : ""} onClick={() => setVista("revisar")}>Revisar y corregir</button>
            <button type="button" role="tab" aria-selected={vista === "ver"} className={vista === "ver" ? "on" : ""} onClick={() => setVista("ver")}>Ver cómo se verá</button>
          </div>

          {vista === "revisar" ? (
            <div className="stack">
              {menu.categorias.map((c, ci) => (
                <section key={ci} className="card stack">
                  <label className="f" style={{ margin: 0 }}>Categoría
                    <input className="i" value={c.nombre} placeholder="Sin categoría" onChange={(e) => cambiarCategoria(ci, e.target.value.slice(0, 60))} />
                  </label>
                  {c.productos.map((p, pi) => {
                    const falta = p.precio === null || !p.nombre.trim();
                    return (
                      <div key={pi} className={`leido-fila ${falta ? "falta" : p.duda ? "duda" : ""}`}>
                        {(p.duda || falta) && <div className="small" style={{ color: falta ? "var(--bad)" : "var(--warn)", fontWeight: 600 }}>{p.duda || "Falta el precio"}</div>}
                        <div className="leido">
                          <textarea className="i leido-nombre" rows={1} value={p.nombre} placeholder="Nombre del platillo" aria-label="Nombre del platillo" onChange={(e) => cambiarProducto(ci, pi, { nombre: e.target.value.replace(/\n/g, " ").slice(0, 120) })} />
                          {p.tamanos.length < 2 && (
                            <span className="leido-precio">
                              <input className="i" inputMode="decimal" value={p.precio === null ? "" : String(p.precio)} placeholder="0" aria-label={`Precio de ${p.nombre || "este platillo"}`}
                                onChange={(e) => cambiarProducto(ci, pi, { precio: leerPrecio(e.target.value) })} />
                            </span>
                          )}
                          <button type="button" className="btn btn-sm leido-quitar" aria-label={`Quitar ${p.nombre || "este platillo"}`} onClick={() => quitarProducto(ci, pi)}>✕</button>
                        </div>
                        {p.tamanos.length >= 2 && (
                          <div className="stack" style={{ gap: 6 }}>
                            <span className="small muted">Tamaños: el cliente elige uno</span>
                            {p.tamanos.map((t, ti) => (
                              <div key={ti} className="row">
                                <input className="i grow" style={{ marginTop: 0, minWidth: 0 }} value={t.nombre} aria-label="Tamaño"
                                  onChange={(e) => cambiarProducto(ci, pi, { tamanos: p.tamanos.map((x, k) => (k === ti ? { ...x, nombre: e.target.value.slice(0, 40) } : x)) })} />
                                <input className="i" style={{ marginTop: 0, width: 96 }} inputMode="decimal" defaultValue={String(t.precio)} aria-label={`Precio ${t.nombre}`}
                                  onChange={(e) => {
                                    const tamanos = p.tamanos.map((x, k) => (k === ti ? { ...x, precio: leerPrecio(e.target.value) ?? 0 } : x));
                                    cambiarProducto(ci, pi, { tamanos, precio: Math.min(...tamanos.map((x) => x.precio)) });
                                  }} />
                              </div>
                            ))}
                          </div>
                        )}
                        {p.descripcion && (
                          <input className="i small" style={{ marginTop: 0 }} value={p.descripcion} aria-label={`Descripción de ${p.nombre}`} onChange={(e) => cambiarProducto(ci, pi, { descripcion: e.target.value.slice(0, 400) })} />
                        )}
                        {p.duda && !falta && <button type="button" className="btn btn-sm" onClick={() => cambiarProducto(ci, pi, { duda: "" })}>Está bien así</button>}
                      </div>
                    );
                  })}
                  <button type="button" className="btn btn-sm" onClick={() => agregarProducto(ci)}>+ Agregar un platillo que faltó</button>
                </section>
              ))}
            </div>
          ) : (
            <div className="menu-publico" style={{ ["--c" as string]: negocio.color, borderRadius: 16, border: "1px solid var(--line)", overflow: "hidden", paddingTop: 8 }}>
              <Menu negocio={{ ...negocio, slug: `${negocio.slug}-vista-previa`, horario: null }} categorias={vistaPrevia.categorias} productos={vistaPrevia.productos} link="#" />
            </div>
          )}

          <section className="card stack">
            <strong>¿Tu menú quedó bien?</strong>
            {productosActuales > 0 ? (
              <>
                <p className="small muted" style={{ margin: 0 }}>Ya tienes {productosActuales} {productosActuales === 1 ? "platillo" : "platillos"} en tu menú.</p>
                <button type="button" className="btn btn-p btn-block" disabled={guardando} onClick={() => guardar("agregar")}>{guardando ? "Guardando…" : `Sí, agregar estos ${total} a mi menú`}</button>
                <button type="button" className="btn btn-block" disabled={guardando} onClick={() => setPreguntar(true)}>Reemplazar todo mi menú por este</button>
              </>
            ) : (
              <button type="button" className="btn btn-p btn-block" disabled={guardando} onClick={() => guardar("agregar")}>{guardando ? "Guardando…" : "Sí, así está bien. Guardar mi menú"}</button>
            )}
            <button type="button" className="btn btn-block" disabled={guardando} onClick={() => { borrarBorrador(negocio.id); setMenu(null); setError(""); setPaso("fotos"); subir(); }}>No, volver a tomar las fotos</button>
            <p className="small muted" style={{ margin: 0, textAlign: "center" }}>{restantes ? `Si vuelves a tomar las fotos, se descuentan de ${restantes === 1 ? "la que te queda" : `las ${restantes} que te quedan`}.` : "Ya no te quedan fotos: mejor corrige aquí lo que haga falta."}</p>
          </section>

          {preguntar && (
            <>
              <div className="velo" onClick={() => setPreguntar(false)} />
              <div className="dialogo" role="alertdialog" aria-modal="true">
                <p style={{ fontWeight: 600, fontSize: "1.05rem" }}>¿Reemplazar todo tu menú?</p>
                <p className="small muted">Se quitan tus {productosActuales} platillos de ahora (con sus fotos y extras) y quedan solo los {total} de la foto. Esto no se puede deshacer.</p>
                <div className="row" style={{ justifyContent: "flex-end", marginTop: 16 }}>
                  <button type="button" className="btn" autoFocus onClick={() => setPreguntar(false)}>Cancelar</button>
                  <button type="button" className="btn btn-bad" onClick={() => guardar("reemplazar")}>Sí, reemplazar</button>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {paso === "listo" && (
        <section className="card stack">
          <div className="alerta alerta-ok" role="status"><strong>¡Listo! Se guardaron {guardados} {guardados === 1 ? "platillo" : "platillos"} en tu menú.</strong> Tus clientes ya los pueden pedir.</div>
          <Link className="btn btn-p btn-block" href={`/${negocio.slug}?desde=panel`}>Ver mi menú como cliente</Link>
          <Link className="btn btn-block" href="/panel#compartir">Compartir mi link y mi QR</Link>
          <p className="small muted" style={{ marginBottom: 0 }}>¿Quieres poner fotos, tamaños o extras? Toca un platillo en <Link href="/panel/menu">Menú</Link>.</p>
        </section>
      )}
    </div>
  );
}
