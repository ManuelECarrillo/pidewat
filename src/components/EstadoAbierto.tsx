"use client";

import { useEffect, useState } from "react";
import { abiertoAhora, proximaApertura, type Horario } from "@/lib/horario";

// La página del menú se guarda en caché: «Abierto ahora» se vuelve a calcular en el celular del cliente
// (y cada minuto), para que nunca diga algo distinto de lo que pasa al pedir.
function useCerrado(horario: Horario | null | undefined, inicial: boolean) {
  const [cerrado, setCerrado] = useState(inicial);
  useEffect(() => {
    if (!horario) return;
    const ver = () => setCerrado(!abiertoAhora(horario));
    ver();
    const t = setInterval(ver, 60_000);
    return () => clearInterval(t);
  }, [horario]);
  return cerrado;
}

function Icono({ abierto }: { abierto: boolean }) {
  return abierto ? (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-13v4l2.8 2.1" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ) : (
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8v4m0 4h.01M4.9 19h14.2c1.4 0 2.3-1.5 1.6-2.7L13.6 4c-.7-1.3-2.5-1.3-3.2 0L3.3 16.3C2.6 17.5 3.5 19 4.9 19Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
  );
}

export function ChipAbierto({ horario, inicial }: { horario: Horario | null | undefined; inicial: boolean }) {
  const cerrado = useCerrado(horario, inicial);
  return (
    <span className={`estado-menu ${cerrado ? "cerrado" : "abierto"}`} role="status">
      <Icono abierto={!cerrado} />{cerrado ? "Cerrado" : "Abierto ahora"}
    </span>
  );
}

export function ProximaApertura({ horario, inicial }: { horario: Horario | null | undefined; inicial: boolean }) {
  const cerrado = useCerrado(horario, inicial);
  const texto = cerrado && horario ? proximaApertura(horario) : null;
  return texto ? <p className="horario-proximo">{texto}</p> : null;
}
