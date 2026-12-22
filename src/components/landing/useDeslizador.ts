"use client";

import { useCallback, useEffect, useRef } from "react";

// Un control deslizable (input range) que mueve una sola variable CSS del escenario, de 0 a 1.
// Se escribe directo en el DOM: arrastrar no vuelve a dibujar React, así va fluido en celulares sencillos.
// La primera vez que el escenario se ve, se mueve solo una vez para mostrar que se puede tocar.
type Opciones = {
  variable: string;
  /** Recorrido automático, en valores de 0 a 1. El primero es la espera en la posición inicial. */
  recorrido: number[];
  duracion: number;
  espera?: number;
  /** Parte del escenario que debe verse antes de moverse solo. */
  visible?: number;
  alCambiar?: (valor: number) => void;
};

export function useDeslizador<E extends HTMLElement>({ variable, recorrido, duracion, espera = 0, visible = .5, alCambiar }: Opciones) {
  const escenario = useRef<E>(null);
  const control = useRef<HTMLInputElement>(null);
  const cuadro = useRef(0);
  const avisar = useRef(alCambiar);
  avisar.current = alCambiar;

  const poner = useCallback((v: number) => {
    escenario.current?.style.setProperty(variable, v.toFixed(4));
    if (control.current) control.current.value = String(Math.round(v * 100));
    avisar.current?.(v);
  }, [variable]);

  const animar = useCallback((destino: number, ms: number, alTerminar?: () => void) => {
    cancelAnimationFrame(cuadro.current);
    if (quieto()) { poner(destino); alTerminar?.(); return; }
    const desde = Number(control.current?.value ?? 0) / 100;
    let inicio = 0;
    const paso = (ahora: number) => {
      inicio ||= ahora;
      const t = Math.min(1, (ahora - inicio) / ms);
      const suave = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      poner(desde + (destino - desde) * suave);
      if (t < 1) cuadro.current = requestAnimationFrame(paso);
      else alTerminar?.();
    };
    cuadro.current = requestAnimationFrame(paso);
  }, [poner]);

  // La persona manda: en cuanto toca el control se detiene el movimiento automático.
  const tomado = useRef(false);
  const tomar = useCallback(() => { tomado.current = true; cancelAnimationFrame(cuadro.current); }, []);

  const ruta = recorrido.join(",");
  useEffect(() => {
    const el = escenario.current;
    if (!el) return;
    const pasos = ruta.split(",").map(Number);
    const final = pasos[pasos.length - 1];
    // Con ahorro de datos también se apagan las animaciones que hace el CSS solo (ver Landing.module.css).
    if (quieto()) document.documentElement.dataset.quieto = "";
    if (quieto() || typeof IntersectionObserver === "undefined") { poner(final); return; }
    let reloj: ReturnType<typeof setTimeout> | undefined;
    const seguir = (i: number) => {
      if (tomado.current || i >= pasos.length) return;
      animar(pasos[i], duracion, () => seguir(i + 1));
    };
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      reloj = setTimeout(() => seguir(1), espera);
    }, { threshold: visible });
    io.observe(el);
    return () => { io.disconnect(); clearTimeout(reloj); cancelAnimationFrame(cuadro.current); };
  }, [animar, poner, ruta, duracion, espera, visible]);

  return { escenario, control, poner, animar, tomar };
}

function quieto() {
  const conexion = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return Boolean(conexion?.saveData) || matchMedia("(prefers-reduced-motion: reduce)").matches;
}
