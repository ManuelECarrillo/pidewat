"use client";

import { useState } from "react";
import { dinero } from "@/lib/formato";
import { CARTA } from "./ejemplo";
import s from "./Landing.module.css";

// Explica el flujo sin solicitar cámara, archivos o llamadas de IA.
export default function Lectura() {
  const [lista, ver] = useState(false);
  return (
    <div className={s.lectura} data-resultado={lista}>
      <div className={s.carta} aria-live="polite">
        <strong>{lista ? "Revisa los precios" : "Burger Norte"}</strong>
        {Object.values(CARTA).map(p =>
          <div key={p.id}><span>{p.nombre}</span><b>{dinero(p.precio)}</b></div>
        )}
      </div>
      <button type="button" onClick={() => ver(!lista)}>
        <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="3.5"/>
        </svg>
        {lista ? "Volver al papel" : "Leer menú de ejemplo"}
      </button>
    </div>
  );
}
