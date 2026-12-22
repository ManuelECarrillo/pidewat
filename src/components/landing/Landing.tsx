import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { PLANES, DIAS_PRUEBA } from "@/lib/planes";
import { dinero, siteUrl } from "@/lib/formato";
import { FOTOS_POR_MES, FOTOS_PRUEBA } from "@/lib/menuFoto";
import { BotonProbar, BotonVerDemo, MedirVisita } from "./Medicion";
import Portada from "./Portada";
import DemoSeccion from "./DemoSeccion";
import Papel from "./Papel";
import Comanda from "./Comanda";
import Costo from "./Costo";
import VideoLargo from "./VideoLargo";
import CtaMovil from "./CtaMovil";
import Revelar from "./Revelar";
import s from "./Landing.module.css";

// Landing comercial de Pidewat: le habla al dueño de un negocio de comida.
// Regla: aquí solo se anuncia lo que ya funciona. Pidewat está en beta con un solo plan (2026-12-02).
// 2026-12-22: rediseño. La portada deja ordenar con el dedo el pedido que el anuncio muestra a medias,
// la demo enseña a la vez el celular del cliente y el WhatsApp del negocio, y los textos se acortan.

// Pedidos reales tomados con Pidewat por negocios de Durango (order_events + orders, 2026-12-21: 377).
// Se redondea hacia abajo y no se nombra a ningún negocio sin su permiso.
const PEDIDOS_REALES = "más de 300";
const SOPORTE = "pidewat.soporte@gmail.com";
const CORREO = `mailto:${SOPORTE}?subject=Duda%20sobre%20Pidewat`;

const DUDAS = [
  { p: "¿Necesito computadora?", r: "No. Todo se maneja desde tu celular." },
  { p: "¿Mis clientes descargan algo?", r: "No. Abren tu menú con un link o tu QR." },
  { p: "¿Sirve para domicilio?", r: "Sí. Activas el envío con tu costo y el cliente pone su dirección." },
  { p: "¿Y si me atoro?", r: "Tu panel te guía paso a paso. Si algo falla,", correo: true },
];

// Lo que el dueño ya usa gratis contra Pidewat. Solo diferencias que existen hoy.
const COMPARA = [
  { que: "Tamaños, extras con precio y «sin cebolla»", foto: false, apps: true, pw: true },
  { que: "El total con extras y envío se suma solo", foto: false, apps: true, pw: true },
  { que: "Recoger, domicilio o comer ahí", foto: false, apps: true, pw: true },
  { que: "El pedido llega a tu WhatsApp", foto: true, apps: false, pw: true },
  { que: "Sin comisión por pedido", foto: true, apps: false, pw: true },
];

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
const PREGUNTAS = [
  { p: "¿Necesito instalar algo?", r: "No. Pidewat funciona en el navegador del celular o de la computadora. Si quieres, tu panel se instala como app desde el navegador, sin pasar por una tienda de apps." },
  { p: "¿Mis clientes tienen que descargar una aplicación?", r: "No. Abren tu menú con un link o escaneando tu QR, y piden desde ahí." },
  { p: "¿Puedo usar mi WhatsApp actual?", r: "Sí. El pedido te llega a tu WhatsApp de siempre, ya ordenado y con su total." },
  { p: "¿Pidewat cobra comisión por pedido?", r: "No. Solo pagas tu mensualidad, vendas lo que vendas." },
  ...(FOTO ? [{ p: "¿Tengo que escribir todo mi menú?", r: `No. Le tomas foto a tu menú impreso, a tu pizarrón o a una hoja escrita a mano, o subes una que ya tengas en tu galería, y la app pasa tus platillos y precios. Antes de guardar los revisas y corriges lo que haga falta. En la prueba gratis puedes cargar ${FOTOS_PRUEBA} fotos y con tu plan, ${FOTOS_POR_MES} al mes.` }] : []),
  { p: "¿Puedo cambiar precios y productos?", r: "Sí, desde tu panel en el celular: precios, fotos, horario y marcar productos como agotados." },
  { p: `¿Qué pasa después de los ${DIAS_PRUEBA} días?`, r: "Te avisamos antes. Si quieres seguir, activas tu mensualidad con Mercado Pago. Nunca se cobra nada sin que tú lo autorices. Si no, tu menú se pausa y no pagas nada." },
  { p: "¿Cómo cancelo?", r: "Desde tu panel, cuando quieras. No hay plazos forzosos." },
  { p: "¿Mi menú cambia todos los días?", r: "Desde tu celular agregas el guiso del día, cambias un precio o marcas algo como agotado en segundos. Tu link y tu QR no cambian." },
  { p: "¿Sirve para envíos a domicilio?", r: "Sí. En tu panel activas el envío a domicilio y pones tu costo de envío. Tu cliente escribe su dirección y te llega en el pedido." },
  { p: "¿Sirve si tengo mesas?", r: "Sí. Al registrarte eliges «Recoger y en mesa». Tu cliente elige «Comer aquí», pone su mesa y el pedido te llega con ese dato." },
  { p: "¿Tengo varias sucursales?", r: "Cada sucursal tiene su propio menú, su QR y su WhatsApp para pedidos. Regístrala aparte, con otro correo." },
  { p: "¿Pidewat es nuevo?", r: "Sí. Lo hacemos en Durango y ya lo usan negocios de comida para tomar sus pedidos todos los días. Algunas funciones nuevas, como el número de pedido para tu cliente, dicen «beta» mientras las probamos. Si algo falla, escríbenos a pidewat.soporte@gmail.com." },
];
const PREGUNTAS_A_LA_VISTA = 6;

const Flecha = () => (
  <svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>
);
const Pregunta = ({ p, r }: { p: string; r: string }) => <details><summary>{p}</summary><p>{r}</p></details>;

export default async function Landing() {
  // QR real que abre el menú de demostración de Pidewat
  const qr = await QRCode.toString(siteUrl() + "/demo", { type: "svg", margin: 0, color: { dark: "#08261d", light: "#ffffff" } });

  return (
    <div className={s.lp} data-motion-sites="2.2">
      <MedirVisita />

      <header className={s.barra}>
        <div className={s.contenedor}>
          <Link href="/" className={s.marca} aria-label="Pidewat, inicio">
            <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
              <path fill="#7be8ab" d="M2 15C2 6 8 2 18 2s16 5 16 14-6 15-16 15q-3 0-6-1l-9 4 2-9q-3-3-3-10"/>
              <path stroke="#08261d" fill="none" strokeWidth="2.2" strokeLinecap="round" d="M10 9v5q0 3 4 3t4-3V9m-4 0v16m10 0V9q-4 4-3 10h3"/>
            </svg>Pide<span>wat</span></Link>
          <nav className={s.navLinks} aria-label="Secciones">
            <a href="#demo">Demo</a>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#video">Video</a>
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
        {/* Portada: la primera acción posible es ordenar el pedido */}
        <section id="inicio" className={s.hero}>
          <div className={`${s.contenedor} ${s.heroGrid}`}>
            <div className={s.heroTexto}>
              <p className={s.heroPregunta}>¿Te mandan el pedido en 5 mensajes?</p>
              <h1 className={s.heroTitulo}>
                Recíbelo completo en un solo{" "}
                <em>WhatsApp<svg viewBox="0 0 380 20" preserveAspectRatio="none" aria-hidden="true"><path fill="#ffcb52" d="M1 14C60-2 268-7 378 12Q380 16 374 16C248 7 112 9 5 19Q-1 19 1 14"/></svg></em>
              </h1>
              <p className={s.heroSub}>Tu cliente elige en tu menú digital y te llega con extras, «sin cebolla» y el total.</p>
              <div className={s.heroCtas}>
                <BotonProbar href={ESENCIAL} origen="hero" className={s.botonPrincipal}>Probar GRATIS <Flecha /></BotonProbar>
                <BotonVerDemo className={s.botonFantasma}>Ver un ejemplo</BotonVerDemo>
              </div>
              <p className={s.heroNota}>{DIAS_PRUEBA} días gratis · Sin tarjeta · Sin comisión</p>
            </div>
            <Portada />
            <div className={s.heroDatos}>
              <p><strong>{PEDIDOS_REALES[0].toUpperCase() + PEDIDOS_REALES.slice(1)} pedidos</strong> ya tomados con Pidewat por negocios de comida en Durango.</p>
              <p>Después de la prueba, {dinero(PLANES.base.mensual)} MXN al mes, cuota fija. Tú decides si sigues.</p>
              <a href="#video"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" fill="none"/><path fill="currentColor" d="M10 7.4v9.2l7-4.6z"/></svg>Ver el video de 1 minuto</a>
            </div>
          </div>
        </section>

        {/* Demo: el celular del cliente y el WhatsApp del negocio al mismo tiempo */}
        <section id="demo" className={`${s.seccion} ${s.hoja}`} aria-labelledby="t-demo">
          <div className={s.contenedor}>
            <Revelar className={s.encabezado}>
              <h2 id="t-demo" className={s.titulo}>Pide como si fueras tu cliente</h2>
              <p className={s.bajada}>Toca un platillo. El pedido se escribe solo en el WhatsApp del negocio.</p>
            </Revelar>
            <noscript><p className={s.bajada}>La demo necesita JavaScript. También puedes abrir el <a href="/demo">menú de ejemplo</a>.</p></noscript>
            <DemoSeccion />
          </div>
        </section>

        {/* Lo que preguntan antes de tocar «Probar GRATIS» */}
        <section className={s.dudas} aria-label="Dudas rápidas">
          <dl className={`${s.contenedor} ${s.dudasGrid}`}>
            {DUDAS.map((d) => (
              <div key={d.p}>
                <dt>{d.p}</dt>
                <dd>{d.r}{d.correo && <> <a href={CORREO}>escríbenos</a>.</>}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="como-funciona" className={s.seccion} aria-labelledby="t-como">
          <div className={s.contenedor}>
            <Revelar className={s.encabezado}>
              <h2 id="t-como" className={s.titulo}>De tu menú de papel a tu primer pedido</h2>
            </Revelar>
            <ol className={s.pasos}>
              <Revelar como="li" className={`${s.paso} ${s.pasoGrande}`}>
                <Papel />
                <div className={s.pasoTexto}>
                  <h3>{FOTO ? "Le tomas foto a tu menú" : "Armas tu menú en minutos"}</h3>
                  <p>{FOTO
                    ? "La app pasa tus platillos y precios. Tú los revisas antes de guardar. También puedes escribirlos."
                    : "Escribe el nombre y el precio de un platillo. Después agregas fotos, tamaños y extras."}</p>
                </div>
              </Revelar>
              <Revelar como="li" className={s.paso} retraso={90}>
                <div className={`${s.pasoVisual} ${s.pasoQr}`}>
                  <a href="/demo" className={s.qrTarjeta} aria-label="Abrir el menú de ejemplo">
                    <span className={s.qr} dangerouslySetInnerHTML={{ __html: qr }} />
                    <span>Escanéalo o tócalo</span>
                  </a>
                </div>
                <div className={s.pasoTexto}>
                  <h3>Compartes tu link o tu QR</h3>
                  <p>En el mostrador, en tus mesas y en tu estado de WhatsApp.</p>
                </div>
              </Revelar>
              <Revelar como="li" className={s.paso} retraso={180}>
                <div className={`${s.pasoVisual} ${s.pasoComanda}`}><Comanda /></div>
                <div className={s.pasoTexto}>
                  <h3>Recibes, preparas y palomeas</h3>
                  <p>Te llega a tu WhatsApp. En tu panel marcas cada platillo con el seguimiento de pedidos (beta).</p>
                </div>
              </Revelar>
            </ol>
          </div>
        </section>

        <section id="video" className={`${s.seccion} ${s.cine}`} aria-labelledby="t-video">
          <VideoLargo conFoto={FOTO} />
        </section>

        {/* Comparación con lo que ya usan gratis o con las apps de reparto */}
        <section id="comparar" className={`${s.seccion} ${s.hoja}`} aria-labelledby="t-comparar">
          <div className={`${s.contenedor} ${s.contenedorAngosto}`}>
            <Revelar className={s.encabezado}>
              <h2 id="t-comparar" className={s.titulo}>Lo que no hace el catálogo de WhatsApp</h2>
              <p className={s.bajada}>Con una foto del menú, tu cliente igual te escribe «¿con qué lleva?».</p>
            </Revelar>
            <Revelar>
              <table className={s.compara}>
                <thead><tr><td /><th scope="col">Foto o catálogo</th><th scope="col">Apps de reparto</th><th scope="col">Pidewat</th></tr></thead>
                <tbody>
                  {COMPARA.map((f) => (
                    <tr key={f.que}>
                      <th scope="row">{f.que}</th>
                      {[f.foto, f.apps, f.pw].map((v, i) => <td key={i} data-si={v || undefined}>{v ? "Sí" : "No"}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </Revelar>
          </div>
        </section>

        <section id="precios" className={`${s.seccion} ${s.precios}`} aria-labelledby="t-precios">
          <div className={s.contenedor}>
            <Revelar className={s.plan}>
              <div className={s.planOferta}>
                <h2 id="t-precios">Pidewat Esencial</h2>
                <p className={s.precio}><strong>GRATIS</strong><span>{DIAS_PRUEBA} días, sin tarjeta. Después, {dinero(PLANES.base.mensual)} MXN al mes si decides seguir, o {dinero(PLANES.base.anual)} al año (2 meses gratis).</span></p>
                <BotonProbar href={ESENCIAL} origen="planes" className={`${s.botonPrincipal} ${s.botonAncho}`}>Probar GRATIS <Flecha /></BotonProbar>
                <p className={s.condiciones}>Nada se cobra sin que tú lo autorices. Cancelas desde tu panel.</p>
              </div>
              <Costo mensual={PLANES.base.mensual} />
              <ul className={s.planLista}>
                {INCLUYE_ESENCIAL.map((x) => <li key={x}>{x}</li>)}
              </ul>
            </Revelar>
          </div>
        </section>

        <section id="preguntas" className={s.seccion} aria-labelledby="t-preguntas">
          <div className={`${s.contenedor} ${s.faqGrid}`}>
            <Revelar className={s.faqTitulo}>
              <h2 id="t-preguntas" className={s.titulo}>Preguntas frecuentes</h2>
              <p className={s.bajada}>¿Falta la tuya? Escríbenos a <a href={CORREO}>{SOPORTE}</a></p>
            </Revelar>
            <div className={s.faq}>
              {PREGUNTAS.slice(0, PREGUNTAS_A_LA_VISTA).map((q) => <Pregunta key={q.p} {...q} />)}
              <details className={s.faqMas}>
                <summary>Ver {PREGUNTAS.length - PREGUNTAS_A_LA_VISTA} preguntas más</summary>
                <div>{PREGUNTAS.slice(PREGUNTAS_A_LA_VISTA).map((q) => <Pregunta key={q.p} {...q} />)}</div>
              </details>
            </div>
          </div>
        </section>

        <section id="cta-final" className={s.final} aria-labelledby="t-final">
          <div className={`${s.contenedor} ${s.finalInterior}`}>
            <h2 id="t-final" className={s.finalTitulo}>Que el próximo pedido te llegue completo</h2>
            <BotonProbar href={ESENCIAL} origen="final" className={`${s.botonPrincipal} ${s.botonGrande}`}>Probar GRATIS <Flecha /></BotonProbar>
            <p>{DIAS_PRUEBA} días gratis · Sin tarjeta · Sin comisión por pedido · Cancelas cuando quieras</p>
          </div>
          <div className={s.mesa} aria-hidden="true">
            {["papas", "clasica", "hotdog"].map((f, i) => (
              <span key={f} style={{ "--i": i } as CSSProperties}><Image src={`/landing/${f}.webp`} alt="" width={380} height={220} loading="lazy" unoptimized /></span>
            ))}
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
