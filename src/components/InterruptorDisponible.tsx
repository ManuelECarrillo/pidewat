"use client";

import { unstable_rethrow } from "next/navigation";
import { useOptimistic } from "react";
import { alternarAgotado } from "@/app/panel/acciones";
import { avisar } from "./Avisos";

// Prende o apaga un platillo con un toque, sin abrirlo. Cambia al instante y se regresa solo si no se pudo guardar.
export default function InterruptorDisponible({ id, nombre, disponible }: { id: string; nombre: string; disponible: boolean }) {
  const [hay, setHay] = useOptimistic(disponible);
  async function cambiar(f: FormData) {
    setHay(!hay);
    try {
      await alternarAgotado(f);
    } catch (e) {
      unstable_rethrow(e);
      avisar("No se pudo cambiar. Revisa tu conexión e inténtalo otra vez.", false);
    }
  }
  return (
    <form action={cambiar} className="interruptor">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="available" value={String(!hay)} />
      <button role="switch" aria-checked={hay} aria-label={`${nombre} disponible`}>
        <i aria-hidden="true" />
        <span aria-hidden="true">{hay ? "Hay" : "Agotado"}</span>
      </button>
    </form>
  );
}
