import type { ReactNode } from "react";
import s from "./Demo.module.css";

// Marco de celular con HTML real adentro. Si trae botones (la demo) va como grupo; si no, como imagen.
export default function Telefono({ children, className = "", etiqueta, interactivo = false }: { children: ReactNode; className?: string; etiqueta?: string; interactivo?: boolean }) {
  return (
    <div className={`${s.telefono} ${className}`} role={interactivo ? "group" : "img"} aria-label={etiqueta}>
      <div className={s.telefonoBisel}>
        <div className={s.telefonoNotch} aria-hidden="true" />
        <div className={s.telefonoPantalla}>{children}</div>
      </div>
    </div>
  );
}
