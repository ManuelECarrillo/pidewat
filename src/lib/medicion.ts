"use client";

// Medición propia de la landing: sin cookies, sin datos personales, sin píxel de terceros.
// Cada evento manda solo su nombre, la página y las UTM de la visita (guardadas en esta pestaña).
// Un registro gratis NO es una compra: las suscripciones pagadas se cuentan aparte, en el servidor.
export type EventoLanding =
  | "landing_visita" | "ver_demo" | "demo_interaccion" | "probar_click"
  | "registro_inicio" | "cookies_aceptar" | "cookies_rechazar";

const LLAVE = "pidewat:utm";
const CAMPOS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "p"] as const;
const HORA_FBCLID = "fbclid_visto_ms";

export function preferenciaMeta() {
  try {
    const valor = document.cookie.split("; ").find(c => c.startsWith("pidewat_meta_consentimiento="))?.split("=")[1];
    if (valor === "aceptar" || valor === "rechazar") return valor;
  } catch {}
  return null;
}

export function guardarUtm() {
  try {
    const q = new URLSearchParams(window.location.search);
    const previo = leerUtm();
    const utm: Record<string, string> = {};
    for (const c of CAMPOS) {
      if (c === "fbclid" && preferenciaMeta() !== "aceptar") continue;
      const v = q.get(c);
      if (v) utm[c] = v.slice(0, c === "fbclid" ? 500 : 100);
    }
    if (utm.fbclid) utm[HORA_FBCLID] = previo.fbclid === utm.fbclid && previo[HORA_FBCLID] ? previo[HORA_FBCLID] : String(Date.now());
    sessionStorage.setItem(LLAVE, JSON.stringify(Object.keys(utm).length ? utm : previo));
  } catch {}
}

export function leerUtm(incluirClic = true): Record<string, string> {
  try {
    const datos = JSON.parse(sessionStorage.getItem(LLAVE) || "{}");
    if (!incluirClic || preferenciaMeta() !== "aceptar") {
      delete datos.fbclid;
      delete datos[HORA_FBCLID];
    }
    return datos;
  } catch { return {}; }
}

const yaEnviados = new Set<string>();

// `unaVez`: para eventos que solo cuentan una vez por visita y detalle (ej. la primera interacción con la demo)
export function medir(evento: EventoLanding, opciones: { unaVez?: boolean; detalle?: string } = {}) {
  if (opciones.unaVez) {
    const clave = `${evento}:${opciones.detalle ?? ""}`;
    if (yaEnviados.has(clave)) return;
    yaEnviados.add(clave);
  }
  try {
    const cuerpo = JSON.stringify({ evento, pagina: window.location.pathname, detalle: opciones.detalle?.slice(0, 40), utm: leerUtm(false) });
    navigator.sendBeacon("/api/medir", new Blob([cuerpo], { type: "application/json" }));
  } catch {}
}
