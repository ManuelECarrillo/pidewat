"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import { dinero } from "@/lib/formato";
import { medir } from "@/lib/medicion";
import { MENSAJE_PORTADA, SUELTOS, TOTAL_PORTADA } from "./ejemplo";
import { textoWhatsapp } from "./formatoWa";
import Escena from "./Escena";
import { useDeslizador } from "./useDeslizador";
import s from "./Portada.module.css";

// Dónde flota cada mensaje suelto, en centésimas del ancho del escenario: x, y, giro y profundidad.
const LUGARES = [
  [0, 9, -6, 1.1], [57, 24, 5, .7], [2, 42, 3, 1.4], [60, 58, -5, 1], [5, 73, -3, .8],
];

// El anuncio promete ordenar el pedido que llega a medias. La portada deja hacerlo con el dedo:
// --p va de 0 (cinco mensajes sueltos) a 1 (un solo WhatsApp completo) y todo lo demás sale de ahí en CSS.
export default function Portada() {
  const [listo, ordenar] = useState(false);
  const { escenario, control, poner, animar, tomar } = useDeslizador<HTMLDivElement>({
    variable: "--p", recorrido: [0, 1], duracion: 1900, espera: 1300, visible: .3,
    alCambiar: v => ordenar(v > .6),
  });
  const tocar = () => { tomar(); medir("demo_interaccion", { unaVez: true, detalle: "portada" }); };
  const ir = (v: number) => { tocar(); animar(v, 1100); };

  return (
    <div ref={escenario} className={s.portada} data-orden={listo ? "listo" : "suelto"}>
      <noscript><style>{`[data-orden]{--p:1!important}[data-control]{display:none!important}`}</style></noscript>
      <Escena className={s.escenario}>
        <div className={s.luz} aria-hidden="true" />
        <div className={s.platoGrande} aria-hidden="true">
          <Image src="/landing/clasica.webp" alt="" width={660} height={410} priority unoptimized />
        </div>
        <div className={s.platoChico} aria-hidden="true">
          <Image src="/landing/papas.webp" alt="" width={380} height={220} unoptimized />
        </div>

        <div className={s.telefono} aria-hidden="true">
          <div className={s.pantalla}>
            <div className={s.cabeza}><b>M</b><span>Mariana<small>en línea</small></span></div>
            <div className={s.dudas}>
              <span>¿Sencillas o dobles?</span>
              <span>¿Las 2 sin cebolla?</span>
              <span className={s.escribiendo}><i /><i /><i /></span>
            </div>
          </div>
        </div>

        <ul className={s.sueltos} aria-label="Así llega un pedido por chat">
          {SUELTOS.map((m, i) => (
            <li key={m.t} style={{ "--i": i, "--x": LUGARES[i][0], "--y": LUGARES[i][1], "--g": LUGARES[i][2], "--z": LUGARES[i][3] } as CSSProperties}>
              {m.t}<small>{m.h}</small>
            </li>
          ))}
        </ul>

        <div className={s.pedido} role="group" aria-label="Así llega el mismo pedido con Pidewat">
          <div className={s.pedidoCabeza}>
            <svg viewBox="0 0 36 36" aria-hidden="true">
              <path stroke="white" strokeWidth="2.3" fill="none" d="M6 30l2-6a12 12 0 1 1 5 4z"/>
              <path fill="white" d="M14 11q-4 1-2 6c2 5 9 10 12 6l.5-2q-1-1-4-2l-1.5 2q-3-1-5-5l2-1-1-4z"/>
            </svg>
            <span>Mariana eligió en tu menú</span><small>1:03</small>
          </div>
          <div className={s.pedidoTexto}>{textoWhatsapp(MENSAJE_PORTADA)}</div>
        </div>
      </Escena>

      <div className={s.control} data-control="">
        <button type="button" onClick={() => ir(0)} aria-pressed={!listo}>5 mensajes<small>¿y el total?</small></button>
        <div className={s.riel}>
          <input ref={control} type="range" min={0} max={100} step={1} defaultValue={0}
            aria-label="Desliza para ordenar el pedido"
            aria-valuetext={listo ? `Un solo WhatsApp completo, total ${dinero(TOTAL_PORTADA)}` : "Cinco mensajes sueltos"}
            onPointerDown={tocar} onKeyDown={tocar}
            onChange={e => poner(Number(e.currentTarget.value) / 100)} />
          <span aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m9 7-5 5 5 5M15 7l5 5-5 5"/></svg></span>
        </div>
        <button type="button" onClick={() => ir(1)} aria-pressed={listo}>1 WhatsApp<small>Total {dinero(TOTAL_PORTADA)}</small></button>
      </div>
    </div>
  );
}
