"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { guardarUtm, medir, preferenciaMeta } from "@/lib/medicion";

type Cola = ((...args: unknown[]) => void) & {
  queue: unknown[][];
  loaded: boolean;
  version: string;
  callMethod?: (...args: unknown[]) => void;
};
declare global {
  interface Window { fbq?: Cola; _fbq?: Cola }
}

const PIXEL = process.env.NEXT_PUBLIC_META_PIXEL_ID;
type Opcion = "aceptar" | "rechazar";

function cargarPixel() {
  if (!PIXEL || window.fbq) return;
  const fbq: Cola = Object.assign((...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  }, { queue: [] as unknown[][], loaded: true, version: "2.0" });
  window.fbq = window._fbq = fbq;
  fbq("set", "autoConfig", false, PIXEL);
  fbq("init", PIXEL);
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.append(script);
}

export default function MetaConsentimiento() {
  const ruta = usePathname();
  const publica = ruta === "/" || ruta === "/demo";
  const [eleccion, elegir] = useState<Opcion | null | undefined>(undefined);
  const [editar, cambiar] = useState(false);
  const ultima = useRef("");
  useEffect(() => {
    const actualizar = () => {
      const valor = preferenciaMeta();
      if (valor !== "aceptar") window.fbq?.("consent", "revoke");
      elegir(valor);
    };
    actualizar();
    cambiar(false);
    window.addEventListener("pageshow", actualizar);
    window.addEventListener("focus", actualizar);
    return () => {
      window.removeEventListener("pageshow", actualizar);
      window.removeEventListener("focus", actualizar);
    };
  }, [ruta]);

  // Las altas se atribuyen solo desde el servidor, después de crear el negocio.
  // No inicializar Meta en formularios, menús de comercios ni paneles.
  useEffect(() => {
    if (!publica || eleccion !== "aceptar" || preferenciaMeta() !== "aceptar") {
      ultima.current = "";
      window.fbq?.("consent", "revoke");
      return;
    }
    if (ultima.current === ruta) return;
    ultima.current = ruta;
    cargarPixel();
    window.fbq?.("consent", "grant");
    window.fbq?.("track", "PageView");
    if (ruta === "/demo") window.fbq?.("track", "ViewContent", { content_name: "demo" });
  }, [eleccion, publica, ruta]);

  if (!PIXEL || eleccion === undefined) return null;
  if (!editar && (eleccion || !publica)) {
    return ruta === "/privacidad" ? (
      <button className="btn preferencias-meta" onClick={() => cambiar(true)}>Cambiar cookies de anuncios</button>
    ) : null;
  }

  function decidir(valor: Opcion) {
    try {
      document.cookie = "pidewat_meta_consentimiento=" + valor + "; Path=/; Max-Age=15552000; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
      localStorage.removeItem("pidewat:meta-consentimiento");
    } catch {}
    const efectivo = preferenciaMeta() ?? "rechazar";
    elegir(efectivo);
    cambiar(false);
    guardarUtm();
    medir(efectivo === "aceptar" ? "cookies_aceptar" : "cookies_rechazar", { unaVez: true });
  }
  return (
    <aside className="aviso-cookies" aria-label="Preferencias de cookies" onKeyDown={e => { if (e.key === "Escape") decidir("rechazar"); }}>
      <button className="cerrar-aviso" aria-label="Cerrar sin aceptar" onClick={() => decidir("rechazar")}>×</button>
      <span>¿Nos permites medir anuncios con Meta? Al cerrar, se rechaza. <a href="/privacidad">Privacidad</a></span>
      <div>
        <button onClick={() => decidir("rechazar")}>Rechazar</button>
        <button onClick={() => decidir("aceptar")}>Aceptar</button>
      </div>
    </aside>
  );
}
