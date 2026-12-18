"use client";

import { useEffect, useRef, useState } from "react";

// Campo trampa + hora de inicio + Cloudflare Turnstile (solo si hay llave pública). Va dentro del <form>.
const SITIO = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export default function Antirrobot({ reiniciar }: { reiniciar?: unknown }) {
  const caja = useRef<HTMLDivElement>(null);
  const [t0, setT0] = useState("");
  useEffect(() => {
    setT0(String(Date.now()));
  }, []);
  useEffect(() => {
    const cajaActual = caja.current;
    if (!SITIO || !cajaActual) return;
    const api = () => (window as Window & { turnstile?: {
      render(el: HTMLElement, opts: object): string;
      remove(id: string): void;
    } }).turnstile;
    let widget: string | undefined;
    const montar = () => {
      widget = api()?.render(cajaActual, { sitekey: SITIO, language: "es", theme: "light", size: "flexible" });
    };
    const anterior = document.getElementById("cf-turnstile");
    const script = anterior || document.createElement("script");
    if (api()) montar();
    else script.addEventListener("load", montar, { once: true });
    if (!anterior && script instanceof HTMLScriptElement) {
      script.id = "cf-turnstile";
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      document.head.appendChild(script);
    }
    return () => {
      script.removeEventListener("load", montar);
      if (widget !== undefined) api()?.remove(widget);
    };
  }, [reiniciar]);
  return (
    <>
      <input type="hidden" name="t0" value={t0} />
      <div className="trampa" aria-hidden="true"><label>Sitio web<input name="sitio_web" tabIndex={-1} autoComplete="off" /></label></div>
      {SITIO && <div ref={caja} style={{ margin: "4px 0 12px" }} />}
    </>
  );
}
