import { Acordeon, Desplegable } from "@/components/Acordeon";
import BotonEnviar from "@/components/BotonEnviar";
import ClaveInput from "@/components/ClaveInput";
import FormSeccion from "@/components/FormSeccion";
import Selector from "@/components/Selector";
import SelectorColor from "@/components/SelectorColor";
import HorarioInput from "@/components/HorarioInput";
import ImagenInput from "@/components/ImagenInput";
import { dinero, siteUrl } from "@/lib/formato";
import { requiereDueno } from "@/lib/sesion";
import { cambiarClave, guardarNegocio } from "../acciones";

// Cada parte se abre sola y se guarda sola. El renglón dice cómo está hoy, para no tener que abrirla.
function Parte({ id, titulo, hoy, children }: { id: string; titulo: string; hoy: string; children: React.ReactNode }) {
  return <Desplegable id={id} className="d parte" titulo={<>{titulo}<span className="small muted">{hoy}</span></>}>{children}</Desplegable>;
}

export default async function PanelNegocio() {
  const { user, negocio: n } = await requiereDueno();
  const whatsapp = n.whatsapp.replace(/^521?/, "");
  const entrega = [n.accepts_table && "En mesa", n.accepts_pickup && "Recoger", n.accepts_delivery && `Domicilio${Number(n.delivery_fee) ? ` ${dinero(Number(n.delivery_fee))}` : ""}`].filter(Boolean).join(" · ");
  const imagen = [n.logo_url ? "Con logo" : "Sin logo", n.cover_url ? "con portada" : "sin portada"].join(" y ");
  const sinClave = Boolean(user.user_metadata?.sin_clave && !user.user_metadata?.clave_cambiada);
  return (
    <Acordeon>
      <div style={{ maxWidth: 640 }}>
        <h1 style={{ fontSize: "1.5rem", marginBottom: 4 }}>Mi negocio</h1>
        <p className="small muted">Toca lo que quieras cambiar. Cada parte se guarda por separado.</p>

        <Parte id="datos" titulo="Nombre y WhatsApp" hoy={`${n.name} · ${whatsapp}`}>
          <FormSeccion accion={guardarNegocio} parte="datos">
            <label className="f">Nombre del negocio<input className="i" name="name" required maxLength={80} defaultValue={n.name} /></label>
            <label className="f">WhatsApp donde recibes pedidos <span className="h">10 dígitos. Ej. 618 123 4567</span>
              <input className="i" name="whatsapp" inputMode="tel" required defaultValue={whatsapp} />
            </label>
            <label className="f">Descripción corta <span className="h">Opcional</span><input className="i" name="description" maxLength={300} defaultValue={n.description || ""} placeholder="Ej. Gorditas y antojitos" /></label>
            <label className="f">Dirección <span className="h">Opcional</span><input className="i" name="address" maxLength={200} defaultValue={n.address || ""} /></label>
            <p className="small muted" style={{ overflowWrap: "anywhere" }}>Tu link: {siteUrl().replace(/^https?:\/\//, "")}/{n.slug}</p>
          </FormSeccion>
        </Parte>

        <Parte id="horario" titulo="Horario" hoy={n.hours || "Sin horario: te pueden pedir a cualquier hora"}>
          <FormSeccion accion={guardarNegocio} parte="horario">
            <HorarioInput valor={n.horario} textoLibre={n.hours || ""} />
          </FormSeccion>
        </Parte>

        <Parte id="entrega" titulo="Cómo te pueden pedir" hoy={entrega || "Elige al menos una"}>
          <FormSeccion accion={guardarNegocio} parte="entrega">
            <label className="check"><input type="checkbox" name="accepts_table" defaultChecked={n.accepts_table} /> Para comer aquí (en mesa)</label>
            <label className="check"><input type="checkbox" name="accepts_pickup" defaultChecked={n.accepts_pickup} /> Pasan a recoger</label>
            <label className="check con-domicilio"><input type="checkbox" name="accepts_delivery" defaultChecked={n.accepts_delivery} /> Envío a domicilio</label>
            <div className="solo-domicilio">
              <label className="f">Costo de envío<input className="i" name="delivery_fee" inputMode="decimal" defaultValue={String(n.delivery_fee)} /></label>
              <label className="f">Nota de envío <span className="h">Ej. Solo colonias cercanas, envío gratis arriba de $300</span>
                <input className="i" name="delivery_note" maxLength={200} defaultValue={n.delivery_note || ""} />
              </label>
            </div>
          </FormSeccion>
        </Parte>

        <Parte id="imagen" titulo="Logo, portada y color" hoy={imagen}>
          <FormSeccion accion={guardarNegocio} parte="imagen">
            <ImagenInput name="logo_url" negocioId={n.id} valor={n.logo_url} etiqueta="Logo" />
            <ImagenInput name="cover_url" negocioId={n.id} valor={n.cover_url} etiqueta="Foto de portada" />
            <div className="f">Color principal<SelectorColor name="color" valor={n.color} /></div>
            <div className="f">Tipo de negocio
              <Selector name="mode" valor={n.mode} opciones={[
                { value: "menu", label: "Restaurante / comida", hint: "Menú y platillos" },
                { value: "catalogo", label: "Tienda", hint: "Catálogo y productos" },
              ]} />
            </div>
          </FormSeccion>
        </Parte>

        {n.seguimiento !== undefined && (
          <Parte id="seguimiento" titulo="Seguimiento del pedido (beta)" hoy={n.seguimiento ? "Prendido: tu cliente ve cómo va su pedido" : "Apagado: tus pedidos llegan solo por WhatsApp"}>
            <FormSeccion accion={guardarNegocio} parte="seguimiento">
              <label className="check"><input type="checkbox" name="seguimiento" defaultChecked={Boolean(n.seguimiento)} /> Mis clientes ven su número de pedido y cuándo está listo</label>
              <p className="small muted">
                El pedido te sigue llegando por WhatsApp, ahora con su número, y también aparece en «Pedidos» para que lo marques «Preparando» y «Listo». Si lo apagas, todo vuelve a ser solo WhatsApp.
              </p>
            </FormSeccion>
          </Parte>
        )}

        <Parte id="clave" titulo="Contraseña" hoy={sinClave ? "Todavía no eliges una" : "Cámbiala cuando quieras"}>
          <FormSeccion accion={cambiarClave} boton="Guardar contraseña"><ClaveInput /></FormSeccion>
        </Parte>

        <form action="/salir" method="post" style={{ marginTop: 24 }}>
          <BotonEnviar className="btn btn-block" confirmar={sinClave
            ? "Todavía no eliges tu contraseña. Si cierras sesión, solo podrás volver a entrar con un enlace a tu correo. ¿Cerrar de todos modos?"
            : "¿Cerrar tu sesión en este celular?"}>Cerrar sesión</BotonEnviar>
        </form>
      </div>
    </Acordeon>
  );
}
