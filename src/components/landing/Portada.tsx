"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { dinero } from "@/lib/formato";
import { CARTA } from "./ejemplo";
import { BotonVerDemo } from "./Medicion";
import { usePedidoEjemplo } from "./PedidoEjemplo";
import Escena from "./Escena";
import s from "./Portada.module.css";

const muestras = [
  { ...CARTA.clasica, opcion: "Sencilla", sin: "Cebolla", etiqueta: "hamburguesa" },
  { ...CARTA.hotdog, opcion: "Sin extras", sin: "Mostaza", etiqueta: "hot dog" },
  { ...CARTA.papas, opcion: "Chicas", sin: undefined, etiqueta: "papas" },
];

export default function Portada() {
  const { probar } = usePedidoEjemplo();
  const [animar, animacion] = useState(false);
  const [indice, elegir] = useState(0);
  const plato = muestras[indice];
  const [cantidad, cambiar] = useState(2);
  const [activo, activar] = useState(false);
  useEffect(() => activar(true), []);
  const total = dinero(cantidad * plato.precio);
  return (
    <Escena className={s.marco}>
      <div className={s.sol} data-plato={plato.id} data-cambio={animar || undefined} />
      <svg className={s.trazos} aria-hidden="true" viewBox="0 0 560 590" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g stroke="currentColor" strokeWidth="5">
          <path d="M168 49l-19-20M189 39l-3-26M208 40l7-14"/>
          <path d="M511 413l32 3m-42 19 24 17m-47-4 10 26"/>
        </g>
        <path stroke="currentColor" strokeWidth="3.5" d="M184 164c-51 5-66 53-41 54 26 1 11-58-18-16-14 22-9 65 14 94m-26-11 28 15 4-29"/>
        <path fill="#fffcf4" d="M503 113q4 26 24 29-21 4-24 29-3-24-24-29 21-3 24-29M533 100q2 13 13 16-12 2-13 16-2-13-13-16 11-3 13-16"/>
      </svg>
      <div className={s.orbita} role="group" aria-label="Cambia el platillo del pedido de ejemplo">
        {muestras.map((item, i) => (
          <button key={item.id} type="button" aria-pressed={i === indice} disabled={!activo}
            aria-label={`Ver ${item.nombre.toLowerCase()}`} onClick={() => {
              animacion(!(navigator as Navigator & { connection?: {saveData?: boolean} }).connection?.saveData);
              elegir(i);
            }}>
            <Image alt="" src={`/landing/${item.id}${i ? "-mini" : ""}.webp`} width={96} height={96} unoptimized />
          </button>
        ))}
      </div>
      <div className={s.movil}>
        <div className={s.pantalla}>
          <div className={s.foto}>
            <Image key={plato.id} src={`/landing/${plato.id}.webp`} alt={plato.nombre} priority={indice === 0} loading="eager" unoptimized width={660} height={410} />
            <span aria-hidden="true">9:41</span><i />
            <svg aria-hidden="true" width="43" height="12" viewBox="0 0 43 12" fill="white">
              <path d="M0 10V7h2v3zm4 0V5h2v5zm4 0V3h2v7zm4 0V1h2v9zM16 4q5-5 10 0l-5 6z"/>
              <rect x="29" y="2" width="13" height="8" rx="2"/>
            </svg>
          </div>
          <div className={s.ficha}>
            <div className={s.tienda}><b>BN</b> Burger Norte</div>
            <strong>{plato.nombre}</strong>
            <small>{plato.desc}</small>
            <div className={s.detalle}><span>{plato.opcion}</span><b>{dinero(plato.precio)}</b></div>
            <div className={s.contador} role="group" aria-label="Cantidad del pedido de ejemplo">
              <button type="button" disabled={!activo || cantidad <= 1} aria-label={`Restar ${plato.etiqueta}`} onClick={() => cambiar(c => c - 1)}>−</button>
              <b>{cantidad}</b>
              <button type="button" disabled={!activo || cantidad >= 9} aria-label={`Sumar ${plato.etiqueta}`} onClick={() => cambiar(c => c + 1)}>+</button>
            </div>
          </div>
        </div>
      </div>
      <div className={s.recibo} role="status" aria-label="Resumen de ejemplo" aria-live="polite" aria-atomic="true">
        <div className={s.chat}>
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <path stroke="white" strokeWidth="2.3" fill="none" d="M6 30l2-6a12 12 0 1 1 5 4z"/>
            <path fill="white" d="M14 11q-4 1-2 6c2 5 9 10 12 6l.5-2q-1-1-4-2l-1.5 2q-3-1-5-5l2-1-1-4z"/>
          </svg>
          WhatsApp <small>ahora</small>
        </div>
        <strong>Nuevo pedido</strong>
        <span>{cantidad} × {plato.nombre}</span>
        <span>{plato.sin ? `Sin ${plato.sin.toLowerCase()}` : plato.opcion} · Para recoger</span>
        <div className={s.total}>Total <b key={total}>{total}</b></div>
        <BotonVerDemo className={s.probar} preparar={() => probar({
          id: plato.id, cantidad, opcion: plato.opcion, sin: plato.sin,
        })}>Probar este pedido <span aria-hidden="true">→</span></BotonVerDemo>
      </div>
    </Escena>
  );
}
