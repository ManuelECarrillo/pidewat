"use client";

import { startTransition, useActionState } from "react";
import type { ResultadoAlta } from "@/app/admin/acciones";
import { avisar } from "./Avisos";

// Formulario de una tarjeta de «Mi negocio». Si algo está mal, dice qué y deja lo escrito como estaba.
export default function FormSeccion({ accion, parte, boton = "Guardar", children }: {
  accion: (prev: ResultadoAlta | null, f: FormData) => Promise<ResultadoAlta>;
  parte?: string;
  boton?: string;
  children: React.ReactNode;
}) {
  const [r, enviar, pendiente] = useActionState(async (prev: ResultadoAlta | null, f: FormData) => {
    const nuevo = await accion(prev, f);
    avisar(nuevo.mensaje, nuevo.ok);
    return nuevo;
  }, null);
  return (
    <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); startTransition(() => enviar(f)); }}>
      {parte && <input type="hidden" name="parte" value={parte} />}
      {children}
      {r && !r.ok && <p className="alerta alerta-bad" role="alert">{r.mensaje}</p>}
      <button className="btn btn-p btn-block" disabled={pendiente}>{pendiente ? "Guardando…" : boton}</button>
    </form>
  );
}
