"use client";

import { unstable_rethrow } from "next/navigation";
import { avisar } from "./Avisos";

type AccionFormulario = (formData: FormData) => void | Promise<void>;

// Conserva las server actions existentes y avisa cómo terminó el guardado.
export default function FormularioConAviso({ accion, children, className, exito }: {
  accion: AccionFormulario;
  children: React.ReactNode;
  className?: string;
  exito: string;
}) {
  async function enviar(f: FormData) {
    try {
      await accion(f);
      avisar(exito);
    } catch (e) {
      unstable_rethrow(e); // la sesión venció: deja que Next lleve a /entrar
      avisar("No se guardó. Revisa tu conexión e inténtalo otra vez.", false);
    }
  }
  return <form action={enviar} className={className}>{children}</form>;
}
