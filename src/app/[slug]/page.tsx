import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BotonVolver from "@/components/BotonVolver";
import { ChipAbierto, ProximaApertura } from "@/components/EstadoAbierto";
import Menu from "@/components/Menu";
import { categoriasDemo, negocioDemo, productosDemo } from "@/lib/demo";
import { estadoNegocio } from "@/lib/estado";
import { siteUrl } from "@/lib/formato";
import { tintaContraste } from "@/lib/contraste";
import { abiertoAhora } from "@/lib/horario";
import { SLUGS_RESERVADOS } from "@/lib/planes";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseConfigurado, supabasePublico } from "@/lib/supabase/publico";
import { COLUMNAS_MENU, type Categoria, type NegocioMenu, type Producto } from "@/lib/tipos";

export const revalidate = 30;
// Sin esto Next no guarda en caché las rutas con [slug]: cada menú se arma la primera vez y se reutiliza 30 s
export async function generateStaticParams() { return []; }

function IconoEstado({ abierto }: { abierto: boolean }) {
  return abierto ? (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4l2.8 2.1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v4m0 4h.01M4.9 19h14.2c1.4 0 2.3-1.5 1.6-2.7L13.6 4c-.7-1.3-2.5-1.3-3.2 0L3.3 16.3C2.6 17.5 3.5 19 4.9 19Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
  );
}

function IconoUbicacion() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.1 7-12a7 7 0 1 0-14 0c0 5.9 7 12 7 12Zm0-9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>;
}

async function cargar(slug: string) {
  if (slug === "demo") {
    const { plan, trial_ends_at, paid_until, paused, ...negocio } = negocioDemo;
    return { negocio, activo: true, categorias: categoriasDemo, productos: productosDemo };
  }
  if (SLUGS_RESERVADOS.has(slug) || !supabaseConfigurado()) return null;
  const sb = supabasePublico();
  let { data: negocio, error } = await sb.from("businesses").select(COLUMNAS_MENU).eq("slug", slug).maybeSingle<NegocioMenu>();
  // Mientras no se corra la migración del seguimiento (2026-12-02), el menú sigue igual que antes
  if (error) ({ data: negocio, error } = await sb.from("businesses").select(COLUMNAS_MENU.replace(", seguimiento", "")).eq("slug", slug).maybeSingle<NegocioMenu>());
  // Mientras no se corra la migración del horario (2026-10-30-horario.sql), el menú sigue funcionando sin él
  if (error) ({ data: negocio, error } = await sb.from("businesses").select(COLUMNAS_MENU.replace(/, horario.*$/, "")).eq("slug", slug).maybeSingle<NegocioMenu>());
  // Si la base falló, se lanza el error: así Next conserva la última página buena en vez de guardar un «no existe»
  // (un QR impreso nunca debe dar 404 por una caída momentánea). null solo cuando de verdad no hay ese negocio.
  if (error) throw new Error(`menu ${slug}: ${error.message}`);
  if (!negocio) return null;
  const [{ data: cobro }, { data: categorias }, { data: productos }] = await Promise.all([
    // Si está en pausa se decide aquí en el servidor; esas fechas nunca llegan al navegador
    supabaseAdmin().from("businesses").select("trial_ends_at, paid_until, paused").eq("id", negocio.id).single(),
    sb.from("categories").select("*").eq("business_id", negocio.id).order("position").order("name"),
    sb.from("products").select("*").eq("business_id", negocio.id).order("position").order("name"),
  ]);
  // Si falló una consulta, no sustituir una página válida por un menú vacío o reactivar una pausa.
  if (!cobro || !categorias || !productos) throw new Error("No se pudo recuperar el menú completo.");
  return {
    negocio, activo: estadoNegocio(cobro).activo,
    categorias: (categorias || []) as Categoria[], productos: (productos || []) as Producto[],
  };
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const d = await cargar(slug);
  if (!d) return {};
  return {
    title: { absolute: `${d.negocio.name} · Haz tu pedido` },
    description: d.negocio.description || `Menú de ${d.negocio.name}. Pide por WhatsApp.`,
    openGraph: d.negocio.cover_url ? { images: [d.negocio.cover_url] } : undefined,
  };
}

// Ojo: aquí no se lee ?mesa ni ?desde. Leerlos en el servidor impedía guardar la página en caché
// (4 consultas por cada escaneo de QR); ahora los lee el navegador.
export default async function PaginaNegocio({ params }: Props) {
  const { slug } = await params;
  const d = await cargar(slug);
  if (!d) notFound();
  const { negocio } = d;
  const link = `${siteUrl().replace(/^https?:\/\//, "")}/${negocio.slug}`;
  const inicial = negocio.name.trim().charAt(0).toUpperCase();
  const cerrado = Boolean(negocio.horario && !abiertoAhora(negocio.horario));
  const tinta = tintaContraste(negocio.color);
  const mapa = negocio.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(negocio.address)}` : null;

  return (
    <main className="menu-publico" style={{ ["--c" as string]: negocio.color, ["--c-ink" as string]: tinta }}>
      <BotonVolver />
      <div className={negocio.cover_url ? "portada" : "portada toldo"}>
        {negocio.id === "demo" && <a className="demo-insignia" href="/">← Pidewat · Menú de ejemplo</a>}
        {negocio.cover_url && <img src={negocio.cover_url} alt="" width={1440} height={480} fetchPriority="high" decoding="async" />}
      </div>
      <div className="wrap cabecera">
        <div className="cabecera-local">
          <div className="logo" style={negocio.logo_url ? { backgroundImage: `url(${negocio.logo_url})` } : undefined}>
            {!negocio.logo_url && inicial}
          </div>
          <div className="cabecera-local-info">
            <h1>{negocio.name}</h1>
            <div className="cabecera-chips">
              {negocio.id === "demo" ? <b className="sin-envio">Prueba sin enviar mensajes</b> : <ChipAbierto horario={negocio.horario} inicial={cerrado} />}
              {negocio.id !== "demo" && negocio.hours && <span className="horario-menu"><IconoEstado abierto /><span>{negocio.hours}</span></span>}
            </div>
          </div>
        </div>
        <ProximaApertura horario={negocio.horario} inicial={cerrado} />
        {negocio.description && <p className="muted">{negocio.description}</p>}
        {negocio.id !== "demo" && negocio.address && mapa && <div className="direccion-menu"><span>{negocio.address}</span><a className="como-llegar" href={mapa} target="_blank" rel="noopener noreferrer" aria-label={`Cómo llegar a ${negocio.name}`}><IconoUbicacion />Cómo llegar</a></div>}
      </div>

      {d.activo ? (
        <Menu negocio={negocio} categorias={d.categorias} productos={d.productos} link={link} />
      ) : (
        <div className="wrap" style={{ paddingTop: 24 }}>
          <div className="alerta">
            <strong>Este menú está en pausa por el momento.</strong>
            <p style={{ margin: "6px 0 12px" }}>Puedes escribirle directo al negocio por WhatsApp.</p>
            <a className="btn btn-wa" href={`https://wa.me/${negocio.whatsapp}`}>Escribir por WhatsApp</a>
          </div>
        </div>
      )}

      <footer className="pie">
        Menú hecho con <a href="/">Pidewat</a> · Pedidos por WhatsApp sin comisión
      </footer>
    </main>
  );
}
