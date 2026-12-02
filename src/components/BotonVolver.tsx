"use client";

import { useEffect, useState } from "react";

// En el menú público abierto desde el panel (el link trae ?desde=panel|admin): regresa sin salirse de la app instalada.
// El parámetro se lee aquí, en el navegador, para que la página del menú se pueda servir de caché.
export default function BotonVolver() {
  const [a, setA] = useState<"/panel" | "/admin" | null>(null);
  useEffect(() => {
    const desde = new URLSearchParams(window.location.search).get("desde");
    if (desde === "panel" || desde === "admin") setA(desde === "admin" ? "/admin" : "/panel");
  }, []);
  if (!a) return null;
  const volver = () => {
    if (window.history.length > 1 && document.referrer.startsWith(window.location.origin)) window.history.back();
    else window.location.href = a;
  };
  return (
    <button type="button" className="volver" onClick={volver}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {a === "/admin" ? "Volver al admin" : "Volver a mi panel"}
    </button>
  );
}
