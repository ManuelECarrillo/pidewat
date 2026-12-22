import Link from "next/link";
import { Acordeon, Desplegable } from "@/components/Acordeon";
import BotonEnviar from "@/components/BotonEnviar";
import FormularioConAviso from "@/components/FormularioConAviso";
import InterruptorDisponible from "@/components/InterruptorDisponible";
import MenuPendiente from "@/components/MenuPendiente";
import Selector from "@/components/Selector";
import ImagenInput from "@/components/ImagenInput";
import OpcionesInput from "@/components/OpcionesInput";
import { dinero } from "@/lib/formato";
import { requiereDueno } from "@/lib/sesion";
import type { Categoria, Producto } from "@/lib/tipos";
import { borrarCategoria, borrarProducto, guardarCategoria, guardarProducto, moverCategoria } from "../acciones";

function FormProducto({ p, categorias, negocioId }: { p?: Producto; categorias: Categoria[]; negocioId: string }) {
  return (
    <FormularioConAviso accion={guardarProducto} exito={p ? "Cambios guardados." : "Agregado a tu menú."}>
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="nombre-precio">
        <label className="f">Nombre
          <input className="i" name="name" required pattern=".*\S.*" maxLength={120} defaultValue={p?.name} placeholder="Ej. Gordita de chicharrón" />
        </label>
        <label className="f">Precio
          <input className="i" name="price" inputMode="decimal" required pattern="[0-9]{1,6}([.,][0-9]{1,2})?" title="Precio en pesos, por ejemplo 28 o 28.50" defaultValue={p ? String(p.price) : ""} placeholder="$" />
        </label>
      </div>
      <details className="producto-avanzado">
        <summary>Foto, categoría, tamaños y extras</summary>
        <div className="producto-avanzado-cuerpo">
          <ImagenInput name="image_url" negocioId={negocioId} valor={p?.image_url} />
          <div className="f">Categoría
            <Selector name="category_id" valor={p?.category_id || ""}
              opciones={[{ value: "", label: "Sin categoría" }, ...categorias.map((c) => ({ value: c.id, label: c.name }))]} />
          </div>
          <label className="f">Descripción <span className="h">Opcional</span>
            <input className="i" name="description" defaultValue={p?.description || ""} placeholder="Ingredientes, tamaño…" />
          </label>
          <OpcionesInput valor={p?.opciones} />
          <label className="f">Ingredientes que el cliente puede quitar <span className="h">Opcional. Separados por coma: mostaza, mayonesa, cátsup.</span>
            <input className="i" name="ingredientes" defaultValue={(p?.ingredientes || []).join(", ")} placeholder="Ej. mostaza, mayonesa, cátsup" />
          </label>
        </div>
      </details>
      {p && <><input type="hidden" name="available_present" value="1" />{p.available && <input type="hidden" name="available" value="on" />}</>}
      <BotonEnviar className="btn btn-p btn-block">{p ? "Guardar cambios" : "Agregar a mi menú"}</BotonEnviar>
    </FormularioConAviso>
  );
}

const Flecha = ({ arriba }: { arriba?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d={arriba ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
);

export default async function PanelMenu() {
  const { sb, negocio } = await requiereDueno();
  const [{ data: c }, { data: p }] = await Promise.all([
    sb.from("categories").select("*").eq("business_id", negocio.id).order("position").order("name"),
    sb.from("products").select("*").eq("business_id", negocio.id).order("position").order("name"),
  ]);
  if (!c || !p) return <div className="alerta" role="alert">No pudimos cargar el menú. <a href="/panel/menu">Volver a intentar</a></div>;
  const categorias = c as Categoria[];
  const productos = p as Producto[];
  const palabra = negocio.mode === "menu" ? "platillo" : "producto";
  // Igual que en el menú público: por categoría, y lo que no tiene categoría al final
  const grupos = [
    ...categorias.map((cat) => ({ id: cat.id, nombre: cat.name, items: productos.filter((x) => x.category_id === cat.id) })),
    { id: "otros", nombre: categorias.length ? "Sin categoría" : "", items: productos.filter((x) => !categorias.some((cat) => cat.id === x.category_id)) },
  ].filter((g) => g.items.length);

  return (
    <Acordeon>
    <div className="stack" style={{ maxWidth: 720 }}>
      <div className="row between">
        <h1 style={{ fontSize: "1.5rem", margin: 0 }}>Mi menú</h1>
        <span className="small muted">{productos.length} {productos.length === 1 ? palabra : `${palabra}s`}</span>
      </div>

      <MenuPendiente negocioId={negocio.id} />
      {process.env.ANTHROPIC_API_KEY && (
        <Link href="/panel/menu/foto" className="card foto-acceso">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13.5" r="3.6" /></svg>
          <span className="grow"><strong>Cargar con una foto</strong><span className="small">Lo escribimos por ti y lo revisas</span></span>
          <Flecha />
        </Link>
      )}

      <Desplegable id="agregar" className="d d-nuevo" titulo={`＋ Agregar un ${palabra} a mano`}>
        {/* La llave limpia el formulario (también foto y tamaños) después de cada alta */}
        <FormProducto key={productos.length} categorias={categorias} negocioId={negocio.id} />
      </Desplegable>

      {!productos.length ? (
        <p className="muted" style={{ margin: 0 }}>Aún no tienes {palabra}s. Empieza con una foto de tu menú o agrega el primero a mano.</p>
      ) : (
        <section aria-label={`Tus ${palabra}s`}>
          <p className="small muted" style={{ margin: "0 0 4px" }}>Toca un {palabra} para cambiar su precio, foto o extras.</p>
          {grupos.map((g) => (
            <div key={g.id} className="lista-platillos">
              {g.nombre && <h2>{g.nombre}</h2>}
              {g.items.map((x) => (
                <Desplegable key={x.id} id={x.id} className={`fila-platillo ${x.available ? "" : "sin"}`}
                  titulo={<><span className="fila-nombre">{x.name}</span><span className="fila-precio">{dinero(Number(x.price))}</span></>}
                  extra={<InterruptorDisponible id={x.id} nombre={x.name} disponible={x.available} />}>
                  <FormProducto p={x} categorias={categorias} negocioId={negocio.id} />
                  <form action={borrarProducto} style={{ marginTop: 10 }}>
                    <input type="hidden" name="id" value={x.id} />
                    <BotonEnviar className="btn btn-bad btn-block" confirmar={`¿Borrar “${x.name}”?`}>Borrar {palabra}</BotonEnviar>
                  </form>
                </Desplegable>
              ))}
            </div>
          ))}
        </section>
      )}

      {(productos.length > 0 || categorias.length > 0) && (
        <Desplegable id="categorias" titulo={<>Categorías<span className="small muted">{categorias.map((cat) => cat.name).join(", ") || "Ej. Tacos, Bebidas, Postres"}</span></>}>
          {categorias.length > 1 && <p className="small muted">Salen en tu menú en este orden. Usa las flechas para moverlas.</p>}
          {categorias.map((cat, i) => (
            <div key={cat.id} className="categoria-fila">
              {(["arriba", "abajo"] as const).map((a) => (
                <form key={a} action={moverCategoria}>
                  <input type="hidden" name="id" value={cat.id} />
                  <input type="hidden" name="a" value={a} />
                  <button className="btn btn-sm" aria-label={`Mover ${cat.name} hacia ${a}`} disabled={a === "arriba" ? i === 0 : i === categorias.length - 1}><Flecha arriba={a === "arriba"} /></button>
                </form>
              ))}
              <details>
                <summary>{cat.name}<span className="small muted">Editar</span></summary>
                <FormularioConAviso accion={guardarCategoria} exito="Nombre guardado." className="row">
                  <input type="hidden" name="id" value={cat.id} />
                  <input className="i grow" name="name" defaultValue={cat.name} required maxLength={60} style={{ marginTop: 0, minWidth: 0 }} aria-label="Nombre de la categoría" />
                  <BotonEnviar className="btn btn-p">Guardar</BotonEnviar>
                </FormularioConAviso>
                <form action={borrarCategoria} style={{ marginTop: 8 }}>
                  <input type="hidden" name="id" value={cat.id} />
                  <BotonEnviar className="btn btn-sm btn-bad btn-block" confirmar={`¿Borrar la categoría “${cat.name}”? Sus ${palabra}s no se borran: pasan a “Sin categoría”.`}>Borrar categoría</BotonEnviar>
                </form>
              </details>
            </div>
          ))}
          <FormularioConAviso accion={guardarCategoria} exito="Categoría agregada." className="row categoria-nueva">
            <input type="hidden" name="position" value={categorias.length + 1} />
            <input className="i grow" name="name" maxLength={60} placeholder={categorias.length ? "Otra categoría" : "Ej. Tacos"} aria-label="Nombre de la categoría nueva" required style={{ marginTop: 0, minWidth: 0 }} />
            <BotonEnviar className="btn">Agregar</BotonEnviar>
          </FormularioConAviso>
        </Desplegable>
      )}
    </div>
    </Acordeon>
  );
}
