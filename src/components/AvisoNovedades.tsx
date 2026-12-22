"use client";

import Link from "next/link";
import { useTransition } from "react";
import { cerrarNovedades } from "@/app/panel/correo";
import { NOVEDADES } from "@/lib/novedades";

export default function AvisoNovedades() {
  const [cerrando, iniciar] = useTransition();
  return (
    <div className="novedades" role="status">
      <p><strong>{NOVEDADES.titulo}</strong> {NOVEDADES.texto} <Link href={NOVEDADES.enlace.href}>{NOVEDADES.enlace.texto}</Link></p>
      <button className="btn btn-sm" disabled={cerrando} onClick={() => iniciar(() => cerrarNovedades(NOVEDADES.version))}>
        {cerrando ? "Listo…" : "Entendido"}
      </button>
    </div>
  );
}
