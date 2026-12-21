import Link from "next/link";
import QRCode from "qrcode";
import { PLANES, DIAS_PRUEBA } from "@/lib/planes";
import { dinero, siteUrl } from "@/lib/formato";
import { BotonProbar, MedirVisita } from "./Medicion";
import { BurbujaWhatsapp, Captura, MenuMini, Telefono } from "./Mockups";
import Lectura from "./Lectura";
import { PedidoEjemplo } from "./PedidoEjemplo";
import Portada from "./Portada";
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
  { src: "/landing/captura-menu.webp", alt: "Menú digital de un negocio de antojitos en Pidewat", pie: "Tu menú, con tus categorías y precios" },
  { src: "/landing/captura-extras.webp", alt: "Ficha de un platillo con extras y opción para quitar ingredientes", pie: "Extras y «sin cebolla» en un toque" },
  { src: "/landing/captura-carrito.webp", alt: "Carrito con el total del pedido listo para enviar por WhatsApp", pie: "El total listo antes de enviar" },
];

const PREGUNTAS = [
  { p: "¿Necesito instalar algo?", r: "No. Pidewat funciona en el navegador del celular o de la computadora. Si quieres, tu panel se instala como app desde el navegador, sin pasar por una tienda de apps." },
  { p: "¿Mis clientes tienen que descargar una aplicación?", r: "No. Abren tu menú con un link o escaneando tu QR, y piden desde ahí." },
  { p: "¿Puedo usar mi WhatsApp actual?", r: "Sí. El pedido te llega a tu WhatsApp de siempre, ya ordenado y con su total." },
  { p: "¿Pidewat cobra comisión por pedido?", r: "No. Solo pagas tu mensualidad, vendas lo que vendas." },
  ...(FOTO ? [{ p: "¿Tengo que escribir todo mi menú?", r: "No. Le tomas foto a tu menú impreso, a tu pizarrón o a una hoja escrita a mano, o subes una que ya tengas en tu galería, y la app pasa tus platillos y precios. Antes de guardar los revisas y corriges lo que haga falta. En la prueba gratis puedes cargar 1 foto y con tu plan, 4 al mes." }] : []),
  { p: "¿Puedo cambiar precios y productos?", r: "Sí, desde tu panel en el celular: precios, fotos, horario y marcar productos como agotados." },
  { p: `¿Qué pasa después de los ${DIAS_PRUEBA} días?`, r: "Te avisamos antes. Si quieres seguir, activas tu mensualidad con Mercado Pago. Nunca se cobra nada sin que tú lo autorices. Si no, tu menú se pausa y no pagas nada." },
  { p: "¿Cómo cancelo?", r: "Desde tu panel, cuando quieras. No hay plazos forzosos." },
  { p: "¿Necesito una computadora?", r: "No. Todo se maneja desde el celular." },
];

export default async function Landing() {
  // QR real que abre el menú de demostración de Pidewat
  const qr = await QRCode.toString(siteUrl() + "/demo", { type: "svg", margin: 0, color: { dark: "#1d1b19", light: "#ffffff" } });

  return (
    <div className={s.lp} data-motion-sites="2.2">
      <MedirVisita />

      <header className={s.barra}>
        <div className={s.contenedor}>
          <Link href="/" className={s.marca} aria-label="Pidewat beta, inicio">
              <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
                <path fill="#116847" d="M2 15C2 6 8 2 18 2s16 5 16 14-6 15-16 15q-3 0-6-1l-9 4 2-9q-3-3-3-10"/>
                <path stroke="white" fill="none" strokeWidth="2" strokeLinecap="round" d="M10 9v5q0 3 4 3t4-3V9m-4 0v16m10 0V9q-4 4-3 10h3"/>
              </svg>Pide<span>wat</span><small className={s.beta}>beta</small></Link>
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

      <PedidoEjemplo>
      <main>
        {/* 1 · Hero */}
        <section id="inicio" className={s.hero}>
          <div className={`${s.contenedor} ${s.heroGrid}`}>
            <div className={s.heroTexto}>
              <p className={s.etiqueta}>
                <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 11v10h16V11M2 8l2-5h16l2 5v1a2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0 2.5 2.5 0 0 1-5 0zM7 9l1-6m4 6V3m5 6-1-6M8 21v-6h5v6"/>
                </svg>Para negocios de comida
              </p>
              <h1 className={s.heroTitulo}>
                Tu menú digital.<br />Tus pedidos por<br />
                <em>WhatsApp<svg viewBox="0 0 380 20" preserveAspectRatio="none" aria-hidden="true"><path fill="#ffb82d" d="M1 14C60-2 268-7 378 12Q380 16 374 16C248 7 112 9 5 19Q-1 19 1 14"/></svg></em>
              </h1>
              <p className={s.heroSub}>
                {FOTO ? "Toma una foto de tu menú o súbela desde tu galería. Revisa los precios y comparte tu enlace o QR." : "Comparte tu menú con un enlace o QR. Tu cliente elige los platillos y los extras."} Recibe todo el pedido en un solo mensaje, con el total listo.
              </p>
              <div className={s.heroCtas}>
                <BotonProbar href={ESENCIAL} origen="hero" className={s.botonPrincipal}>Probar GRATIS
                  <svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
                </BotonProbar>
                <a href="#video" className={s.botonSecundario}>
                  <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" fill="none"/><path fill="currentColor" d="M10 7.4v9.2l7-4.6z"/></svg>
                  Ver video · 1:14
                </a>
              </div>
              <ul className={s.heroGarantias}>
                <li>{DIAS_PRUEBA} días sin tarjeta</li><li>Sin comisión por pedido</li>
                <li>Después, {dinero(PLANES.base.mensual)} MXN al mes si decides continuar.</li>
              </ul>
            </div>
            <Portada />
          </div>
        </section>

        {/* Índice interactivo del video original de Pidewat. */}
        <section id="video" className={`${s.seccion} ${s.cine}`} aria-labelledby="t-video">
          <VideoLargo conFoto={FOTO} />
        </section>

        {/* Demo interactiva: la evidencia aparece antes que la explicación. */}
        <section id="demo" className={`${s.seccion} ${s.seccionTinta}`} aria-labelledby="t-demo">
          <div className={s.contenedor}>
            <Revelar>
              <p className={`${s.numero} ${s.numeroClaro}`}>01 · Pruébalo tú</p>
              <h2 id="t-demo" className={s.titulo}>Pide como si fueras tu cliente</h2>
              <p className={s.bajada}>Personaliza tu pedido y toca «Pedir por WhatsApp». Verás el mensaje que recibiría el negocio.</p>
            </Revelar>
            <noscript>Activa JavaScript para la demo o consulta las capturas más abajo.</noscript>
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
                  <a href={c.src} aria-label={`Ampliar captura. ${c.alt}`}>
                    <Telefono className={s.telefonoMini} etiqueta={c.alt}>
                      <Captura src={c.src} alt={c.alt} ancho={780} alto={1688} />
                    </Telefono>
                  </a>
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
              <h2 id="t-como" className={s.titulo}>De tu cocina a WhatsApp en tres pasos</h2>
            </Revelar>
            <ol className={s.pasos}>
              <Revelar como="li" className={s.paso}>
                {FOTO ? <Lectura /> : (
                  <div className={s.pasoVisual} aria-hidden="true">
                    <div className={s.papel}><span>MENÚ</span><i /><i /><i /><i /></div>
                    <span className={s.pasoFlecha}>→</span>
                    <div className={s.mini}><MenuMini conCarrito={false} /></div>
                  </div>
                )}
                  <span className={s.pasoNum}>1</span>
                  {FOTO ? (
                    <>
                      <h3>Le tomas foto a tu menú</h3>
                      <p>Toma una foto del menú o súbela desde la galería. Revisa los platillos y precios antes de guardarlos. También puedes escribirlos a mano.</p>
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
              <h2 id="t-preguntas" className={s.titulo}>Preguntas frecuentes</h2>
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
            <h2 id="t-final" className={s.finalTitulo}>Crea tu menú y recibe tu primer pedido</h2>
            <BotonProbar href={ESENCIAL} origen="final" className={s.botonBlanco}>Probar GRATIS</BotonProbar>
            <p className={s.finalCondiciones}>{DIAS_PRUEBA} días gratis · Sin tarjeta · Sin comisión por pedido · Cancelas cuando quieras</p>
          </div>
        </section>
      </main>
      </PedidoEjemplo>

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
