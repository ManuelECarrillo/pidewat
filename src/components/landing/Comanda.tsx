"use client";

import { useState } from "react";
import s from "./Landing.module.css";

const RENGLONES = [
  { n: 2, que: "Hamburguesa clásica", nota: "Sin cebolla" },
  { n: 1, que: "Papas a la francesa", nota: "Grandes" },
];

// Como en el panel: al palomear el primer platillo el pedido pasa a «Preparando».
export default function Comanda() {
  const [hechos, marcar] = useState<number[]>([]);
  const estado = hechos.length === 0 ? "Nuevo" : hechos.length < RENGLONES.length ? "Preparando" : "Listo";
  return (
    <div className={s.comanda} data-estado={estado}>
      <div className={s.comandaCabeza}><strong>#12</strong><span>Mariana<small>Pasa a recoger</small></span><b role="status">{estado}</b></div>
      {RENGLONES.map((r, i) => {
        const hecho = hechos.includes(i);
        return (
          <button key={r.que} type="button" aria-pressed={hecho} onClick={() => marcar(h => hecho ? h.filter(x => x !== i) : [...h, i])}>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path pathLength={1} d="m5 12.5 4.5 4.5L19 7.5"/></svg>
            <span><b>{r.n} ×</b> {r.que}<small>{r.nota}</small></span>
          </button>
        );
      })}
    </div>
  );
}
