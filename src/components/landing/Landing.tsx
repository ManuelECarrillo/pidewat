import Link from "next/link";
import QRCode from "qrcode";
import { PLANES, DIAS_PRUEBA } from "@/lib/planes";
import { dinero, siteUrl } from "@/lib/formato";
import { BotonProbar, BotonVerDemo, MedirVisita } from "./Medicion";
import { BurbujaWhatsapp, Captura, MenuMini, Telefono } from "./Mockups";
import CtaMovil from "./CtaMovil";
import DemoSeccion from "./DemoSeccion";
import VideoLargo from "./VideoLargo";
import Revelar from "./Revelar";
import s from "./Landing.module.css";

// Landing comercial de Pidewat: le habla al dueño de un negocio de comida.
// Regla: aquí solo se anuncia lo que ya funciona. Pidewat está en beta con un solo plan (2026-12-02).

const ESENCIAL = "/empezar?plan=esencial";
// «Cargar el menú con una foto» solo se anuncia si la lectura con IA está activada en este entorno.
const FOTO = Boolean(process.env.ANTHROPIC_API_KEY);

const INCLUYE_ESENCIAL = [
  "Menú digital con tu logo y tus colores",
  "Productos y categorías",
  "Tamaños, sabores y extras con precio",
  "Carrito con cantidades y total",
  "Pedidos ordenados a tu WhatsApp",
  "Tu QR listo para imprimir",
  ...(FOTO ? ["Carga tu menú con una foto: la app lee platillos y precios"] : []),
  "Panel para cambiar precios y agotados desde el celular",
  "Anota en tu panel los pedidos que te hacen en persona",
  "Tu cliente ve su número de pedido y cuándo está listo (beta)",
];
// Capturas tomadas del menú de demostración real (/demo), no de un diseño
const CAPTURAS = [
  { src: "/landing/captura-menu.png", alt: "Menú digital de un negocio de antojitos en Pidewat", pie: "Tu menú, con tus categorías y precios" },
  { src: "/landing/captura-extras.png", alt: "Ficha de un platillo con extras y opción para quitar ingredientes", pie: "Extras y «sin cebolla» en un toque" },
  { src: "/landing/captura-carrito.png", alt: "Carrito con el total del pedido listo para enviar por WhatsApp", pie: "El total listo antes de enviar" },
];

const PREGUNTAS = [
  { p: "¿Necesito instalar algo?", r: "No. Pidewat funciona en el navegador del celular o de la computadora. Si quieres, tu panel se instala como app desde el navegador, sin pasar por una tienda de apps." },
  { p: "¿Mis clientes tienen que descargar una aplicación?", r: "No. Abren tu menú con un link o escaneando tu QR, y piden desde ahí." },
  { p: "¿Puedo usar mi WhatsApp actual?", r: "Sí. El pedido te llega a tu WhatsApp de siempre, ya ordenado y con su total." },
  { p: "¿Pidewat cobra comisión por pedido?", r: "No. Solo pagas tu mensualidad, vendas lo que vendas." },
  ...(FOTO ? [{ p: "¿Tengo que escribir todo mi menú?", r: "No. Le tomas foto a tu menú impreso, a tu pizarrón o a una hoja escrita a mano, o subes una que ya tengas en tu galería, y la app pasa tus platillos y precios. Antes de guardar los revisas y corriges lo que haga falta. En la prueba gratis puedes cargar 1 foto y con tu plan, 4 al mes." }] : []),
  { p: "¿Puedo cambiar precios y productos?", r: "Sí, desde tu panel en el celular: precios, fotos, horario y marcar productos como agotados." },
  { p: `¿Qué pasa después de los ${DIAS_PRUEBA} días?`, r: "Te avisamos antes. Si quieres seguir, activas tu mensualidad con Mercado Pago; nunca se cobra nada sin que tú lo autorices. Si no, tu menú se pausa y no pagas nada." },
  { p: "¿Cómo cancelo?", r: "Desde tu panel, cuando quieras. No hay plazos forzosos." },
  { p: "¿Necesito una computadora?", r: "No. Todo se maneja desde el celular." },
];

export default async function Landing() {
  // QR real que abre el menú de demostración de Pidewat
  const qr = await QRCode.toString(siteUrl() + "/demo", { type: "svg", margin: 0, color: { dark: "#1d1b19", light: "#ffffff" } });

  return (
    <div className={s.lp}>
      <MedirVisita />

      <header className={s.barra}>
        <div className={s.contenedor}>
          <Link href="/" className={s.marca} aria-label="Pidewat beta, inicio">Pide<span>wat</span><small className={s.beta}>beta</small></Link>
          <nav className={s.navLinks} aria-label="Secciones">
            <a href="#video">Video</a>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#demo">Demo</a>
            <a href="#precios">Precios</a>
            <a href="#preguntas">Preguntas</a>
          </nav>
          <div className={s.barraAcciones}>
            <a href="/entrar" className={s.entrar}>Entrar</a>
            <BotonProbar href={ESENCIAL} origen="barra" className={`${s.botonChico} ${s.barraProbar}`}>Probar GRATIS</BotonProbar>
          </div>
        </div>
      </header>

      <main>
        {/* 1 · Hero */}
        <section id="inicio" className={s.hero}>
          <div className={`${s.contenedor} ${s.heroGrid}`}>
            <div className={s.heroTexto}>
              <p className={s.etiqueta}>Para puestos, taquerías y fondas</p>
              <h1 className={s.heroTitulo}>Pedidos completos en tu <em>WhatsApp</em></h1>
              <p className={s.heroSub}>
                Comparte tu menú con un enlace o QR. Tu cliente elige platillos y extras. Tú recibes un solo mensaje con todo el pedido y el total.
              </p>
              <div className={s.heroCtas}>
                <BotonProbar href={ESENCIAL} origen="hero" className={s.botonPrincipal}>Probar GRATIS</BotonProbar>
                <BotonVerDemo className={s.botonSecundario}>Probar un pedido ↓</BotonVerDemo>
              </div>
              <a href="#video" className={s.heroVideoLink}><span aria-hidden="true">▶</span> Mira cómo funciona en 1 minuto</a>
              {FOTO && (
                <p className={s.heroFoto}>
                  <IconoCamara />
                  <span><strong>¿Ya tienes menú impreso?</strong> Tómale una foto o sube una de tu galería, y tus platillos y precios se cargan solos.</span>
                </p>
              )}
              <ul className={s.heroGarantias}>
                <li>Sin tarjeta</li>
                <li>Sin comisión por pedido</li>
                <li>Después de la prueba, {dinero(PLANES.base.mensual)} MXN al mes</li>
              </ul>
            </div>
            <div className={s.heroVisual}>
              <Telefono className={s.telefonoHero} etiqueta="Menú digital de una hamburguesería en Pidewat">
                <MenuMini />
              </Telefono>
              <div className={s.heroBurbuja}>
                <span className={s.heroBurbujaEtiqueta}>Así te llega</span>
                <BurbujaWhatsapp />
              </div>
            </div>
          </div>
        </section>

        {/* Video de 1 minuto: todo Pidewat explicado de punta a punta */}
        <section id="video" className={`${s.seccion} ${s.seccionCrema}`} aria-labelledby="t-video">
          <div className={`${s.contenedor} ${s.videoGrid}`}>
            <Revelar className={s.videoTexto}>
              <p className={s.numero}>Video · 1 minuto</p>
              <h2 id="t-video" className={s.titulo}>Mira cómo funciona en un minuto</h2>
              <p className={s.bajada}>De la libreta al pedido completo en tu WhatsApp, paso por paso.</p>
            </Revelar>
            <VideoLargo />
            <div className={s.videoDetalle}>
              <ul className={s.videoLista}>
                {FOTO && <li>Cargas tu menú con una foto</li>}
                <li>Compartes tu link o tu QR</li>
                <li>Tu cliente elige, agrega extras o quita ingredientes</li>
                <li>Ves cada pedido: nuevo, preparando y listo</li>
                <li>Sin comisiones por pedido</li>
              </ul>
              <BotonProbar href={ESENCIAL} origen="video" className={`${s.botonPrincipal} ${s.videoBoton}`}>Probar GRATIS</BotonProbar>
            </div>
          </div>
        </section>

        {/* Demo interactiva: la evidencia aparece antes que la explicación. */}
        <section id="demo" className={`${s.seccion} ${s.seccionTinta}`} aria-labelledby="t-demo">
          <div className={s.contenedor}>
            <Revelar>
              <p className={`${s.numero} ${s.numeroClaro}`}>01 · Pruébalo tú</p>
              <h2 id="t-demo" className={s.titulo}>Haz un pedido como lo haría tu cliente</h2>
              <p className={s.bajada}>Elige una hamburguesa, agrégale extras y toca «Pedir». Al final ves el mensaje exacto que le llega al negocio.</p>
            </Revelar>
            <DemoSeccion />
          </div>
        </section>

        {/* Capturas reales del menú de demostración de Pidewat (/demo) */}
        <section className={`${s.seccion} ${s.seccionCorta}`} aria-labelledby="t-real">
          <div className={s.contenedor}>
            <Revelar>
              <p className={s.numero}>Capturas reales</p>
              <h2 id="t-real" className={s.tituloChico}>Así se ve en el celular de tu cliente</h2>
            </Revelar>
            <div className={s.galeria}>
              {CAPTURAS.map((c, i) => (
                <Revelar key={c.src} retraso={i * 90} className={s.galeriaItem}>
                  <Telefono className={s.telefonoMini} etiqueta={c.alt}>
                    <Captura src={c.src} alt={c.alt} ancho={780} alto={1688} />
                  </Telefono>
                  <p>{c.pie}</p>
                </Revelar>
              ))}
            </div>
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="como-funciona" className={s.seccion} aria-labelledby="t-como">
          <div className={s.contenedor}>
            <Revelar>
              <p className={s.numero}>02 · Cómo funciona</p>
              <h2 id="t-como" className={s.titulo}>Empiezas en tres pasos</h2>
            </Revelar>
            <ol className={s.pasos}>
              <Revelar como="li" className={s.paso}>
                  <div className={s.pasoVisual} aria-hidden="true">
                    <div className={s.papel}>
                      <span>MENÚ</span><i /><i /><i /><i />
                    </div>
                    <span className={FOTO ? `${s.pasoFlecha} ${s.pasoCamara}` : s.pasoFlecha}>{FOTO ? <IconoCamara /> : "→"}</span>
                    <div className={s.mini}><MenuMini conCarrito={false} /></div>
                  </div>
                  <span className={s.pasoNum}>1</span>
                  {FOTO ? (
                    <>
                      <h3>Le tomas foto a tu menú</h3>
                      <p>Tómala en el momento o súbela de tu galería: menú impreso, pizarrón u hoja escrita a mano. La app lee tus platillos y precios, tú los revisas y listo. También puedes escribirlos uno por uno.</p>
                    </>
                  ) : (
                    <>
                      <h3>Armas tu menú en minutos</h3>
                      <p>Escribe el nombre y el precio de un platillo. Después puedes agregar fotos, tamaños y extras desde el celular.</p>
                    </>
                  )}
                </Revelar>
              <Revelar como="li" className={s.paso} retraso={100}>
                  <div className={s.pasoVisual} aria-hidden="true">
                    <div className={s.qrTarjeta}>
                      <div className={s.qr} dangerouslySetInnerHTML={{ __html: qr }} />
                      <span>Escanea y pide</span>
                    </div>
                  </div>
                  <span className={s.pasoNum}>2</span>
                  <h3>Compartes tu link o tu QR</h3>
                  <p>En el mostrador, en tus mesas, en tu estado de WhatsApp y en tus redes. Este QR abre un menú de ejemplo.</p>
                </Revelar>
              <Revelar como="li" className={s.paso} retraso={200}>
                  <div className={s.pasoVisual} aria-hidden="true">
                    <BurbujaWhatsapp className={s.burbujaChica} />
                  </div>
                  <span className={s.pasoNum}>3</span>
                  <h3>Recibes pedidos ordenados</h3>
                  <p>Te llegan a tu WhatsApp con productos, cantidades, extras y total. Solo confirmas y preparas.</p>
                </Revelar>
            </ol>
          </div>
        </section>

        {/* Precios */}
        <section id="precios" className={`${s.seccion} ${s.seccionCrema}`} aria-labelledby="t-precios">
          <div className={s.contenedor}>
            <Revelar>
              <p className={s.numero}>03 · Precios</p>
              <h2 id="t-precios" className={s.titulo}>Empieza GRATIS. Sin comisiones.</h2>
            </Revelar>
            <div className={`${s.planes} ${s.planesUno}`}>
              <Revelar className={`${s.plan} ${s.planDestacado}`}>
                <div className={s.planCabeza}>
                  <h3>Pidewat Esencial</h3>
                  <span className={s.planInsignia}>Sin tarjeta</span>
                </div>
                <p className={s.planPara}>Para puestos y negocios pequeños.</p>
                <p className={s.precio}><strong>GRATIS</strong> <span className={s.precioLetraChica}>{DIAS_PRUEBA} días. Después, {dinero(PLANES.base.mensual)} MXN al mes si decides seguir.</span></p>
                <ul className={s.planLista}>
                  {INCLUYE_ESENCIAL.map((x) => <li key={x}>{x}</li>)}
                </ul>
                <BotonProbar href={ESENCIAL} origen="planes" className={`${s.botonPrincipal} ${s.botonAncho}`}>Probar GRATIS</BotonProbar>
              </Revelar>
            </div>
            <p className={s.condiciones}>
              {DIAS_PRUEBA} días gratis, sin tarjeta. Al terminar, tú decides si activas tu mensualidad. Sin plazos forzosos: cancelas desde tu panel.
            </p>
          </div>
        </section>

        {/* Preguntas frecuentes */}
        <section id="preguntas" className={`${s.seccion} ${s.seccionCrema}`} aria-labelledby="t-preguntas">
          <div className={`${s.contenedor} ${s.contenedorAngosto}`}>
            <Revelar>
              <p className={s.numero}>04 · Preguntas</p>
              <h2 id="t-preguntas" className={s.titulo}>Lo que nos preguntan antes de empezar</h2>
            </Revelar>
            <div className={s.faq}>
              {PREGUNTAS.map((q) => (
                <details key={q.p}>
                  <summary>{q.p}</summary>
                  <p>{q.r}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="cta-final" className={s.final} aria-labelledby="t-final">
          <div className={`${s.contenedor} ${s.finalInterior}`}>
            <h2 id="t-final" className={s.finalTitulo}>Tu menú puede empezar a trabajar por ti</h2>
            <BotonProbar href={ESENCIAL} origen="final" className={s.botonBlanco}>Probar GRATIS</BotonProbar>
            <p className={s.finalCondiciones}>{DIAS_PRUEBA} días gratis · Sin tarjeta · Sin comisión por pedido · Cancelas cuando quieras</p>
          </div>
        </section>
      </main>

      <footer className={s.pie}>
        <div className={s.contenedor}>
          <span className={s.marca}>Pide<span>wat</span></span>
          <span>Hecho en Durango, México</span>
          <a href="/privacidad">Privacidad y cookies</a>
          <a href="/entrar">Entrar</a>
        </div>
      </footer>
      <CtaMovil href={ESENCIAL}>Probar GRATIS</CtaMovil>
    </div>
  );
}

function IconoCamara() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      <path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4V8Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="12" cy="13.2" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
