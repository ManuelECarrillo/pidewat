"use client";

import { useState, type CSSProperties } from "react";
import { dinero } from "@/lib/formato";
import { medir } from "@/lib/medicion";
import s from "./Landing.module.css";

const MIN = 20, MAX = 600;

// Solo divide la cuota fija entre los pedidos: no promete ventas ni ahorros.
export default function Costo({ mensual }: { mensual: number }) {
  const [pedidos, mover] = useState(100);
  return (
    <div className={s.costo} style={{ "--v": (pedidos - MIN) / (MAX - MIN) } as CSSProperties}>
      <label htmlFor="pedidos-mes">Si tomas <b>{pedidos} pedidos</b> al mes</label>
      <input id="pedidos-mes" type="range" min={MIN} max={MAX} step={10} value={pedidos}
        aria-valuetext={`${pedidos} pedidos, ${dinero(mensual / pedidos)} por pedido`}
        onPointerDown={() => medir("demo_interaccion", { unaVez: true, detalle: "costo" })}
        onChange={e => mover(Number(e.currentTarget.value))} />
      <p>tu cuota sale a <strong>{dinero(Math.round(mensual / pedidos * 100) / 100)}</strong> por pedido</p>
      <small>Pagas siempre los mismos {dinero(mensual)} al mes. Vender más no te cuesta más.</small>
    </div>
  );
}
