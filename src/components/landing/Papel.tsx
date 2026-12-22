"use client";

import Image from "next/image";
import { dinero } from "@/lib/formato";
import { medir } from "@/lib/medicion";
import { CARTA } from "./ejemplo";
import { useDeslizador } from "./useDeslizador";
import s from "./Papel.module.css";

const PLATOS = Object.values(CARTA);

// El menú de papel y el menú digital, uno encima del otro. La línea se arrastra para pasar de uno a otro.
// Es un ejemplo fijo: no pide cámara, archivos ni usa la lectura con IA.
export default function Papel() {
  const { escenario, control, poner, tomar } = useDeslizador<HTMLDivElement>({
    variable: "--v", recorrido: [0, .97, .58], duracion: 1500, espera: 350, visible: .6,
  });
  const tocar = () => { tomar(); medir("demo_interaccion", { unaVez: true, detalle: "papel" }); };
  return (
    <div ref={escenario} className={s.papel}>
      <div className={s.hoja} aria-hidden="true">
        <strong>Burger Norte</strong>
        {PLATOS.map(p => <div key={p.id}><span>{p.nombre}</span><i /><b>{dinero(p.precio)}</b></div>)}
        <small>¡Pregunte por los extras!</small>
      </div>
      <div className={s.digital} aria-hidden="true">
        <strong><b>BN</b>Burger Norte</strong>
        {PLATOS.map(p => (
          <div key={p.id}>
            <Image src={`/landing/${p.id}${p.id === "clasica" ? "" : "-mini"}.webp`} alt="" width={56} height={56} unoptimized />
            <span>{p.nombre}<b>{dinero(p.precio)}</b></span><i>+</i>
          </div>
        ))}
      </div>
      <input ref={control} type="range" min={0} max={100} defaultValue={0} aria-label="Pasa del menú de papel al menú digital"
        onPointerDown={tocar} onKeyDown={tocar} onChange={e => poner(Number(e.currentTarget.value) / 100)} />
      <span className={s.linea} aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m9 7-5 5 5 5M15 7l5 5-5 5"/></svg></span>
    </div>
  );
}
