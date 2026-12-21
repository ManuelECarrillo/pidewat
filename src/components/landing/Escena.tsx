"use client";

import { useEffect, useRef, type ReactNode } from "react";

// La posición es una mejora visual. Los controles y la lectura no dependen del puntero.
export default function Escena({ children, className }: { children: ReactNode; className: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const media = matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)");
    const conexion = (navigator as Navigator & { connection?: EventTarget & {saveData?: boolean} }).connection;
    let frame = 0;
    const reset = () => {
      cancelAnimationFrame(frame);
      el.style.removeProperty("--ms-x");
      el.style.removeProperty("--ms-y");
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || !media.matches || conexion?.saveData || document.hidden) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--ms-x", String(2 * (e.clientX - r.left) / r.width - 1));
        el.style.setProperty("--ms-y", String(2 * (e.clientY - r.top) / r.height - 1));
      });
    };
    const ctrl = new AbortController();
    const opts = { signal: ctrl.signal };
    el.addEventListener("pointermove", move, opts);
    el.addEventListener("pointerleave", reset, opts);
    media.addEventListener("change", reset, opts);
    conexion?.addEventListener?.("change", reset, opts);
    document.addEventListener("visibilitychange", reset, opts);
    const observer = typeof IntersectionObserver === "undefined" ? null :
      new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) reset(); });
    observer?.observe(el);
    return () => { ctrl.abort(); observer?.disconnect(); reset(); };
  }, []);
  return <div ref={ref} data-ms-scene="" className={className}>{children}</div>;
}
