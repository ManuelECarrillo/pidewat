"use client";

import { useEffect, useState } from "react";

type Aviso = { ok: boolean; mensaje: string };
const EVENTO = "pidewat:aviso";

// Aviso breve al pie de la pantalla. Lo pinta <Avisos /> desde el layout, así se ve aunque
// la tarjeta que lo mandó se cierre o desaparezca al guardar.
// Sale un instante después: si se pinta dentro de la acción del formulario, React retiene los datos nuevos hasta que el aviso se quita.
export const avisar = (mensaje: string, ok = true) =>
  window.setTimeout(() => window.dispatchEvent(new CustomEvent<Aviso>(EVENTO, { detail: { ok, mensaje } })), 30);

export default function Avisos() {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  useEffect(() => {
    let reloj: number;
    const mostrar = (e: Event) => {
      const a = (e as CustomEvent<Aviso>).detail;
      setAviso(a);
      window.clearTimeout(reloj);
      reloj = window.setTimeout(() => setAviso(null), a.ok ? 3_000 : 6_000);
    };
    window.addEventListener(EVENTO, mostrar);
    return () => { window.removeEventListener(EVENTO, mostrar); window.clearTimeout(reloj); };
  }, []);
  return (
    <div role="status" aria-live="polite">
      {aviso && <p className={`aviso-exito ${aviso.ok ? "" : "aviso-error"}`}>{aviso.mensaje}</p>}
    </div>
  );
}
