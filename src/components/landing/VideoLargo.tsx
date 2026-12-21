"use client";

import { useEffect, useRef, useState } from "react";
import { BotonProbar } from "./Medicion";
import s from "./Landing.module.css";

const src = "/video/pidewat-como-funciona.mp4";
const poster = "/video/pidewat-como-funciona.webp";

// Los puntos de entrada pertenecen a la edición de 73.6 segundos.
export default function VideoLargo({ conFoto }: { conFoto: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [posicion, mover] = useState(0);
  const [activo, activar] = useState(false);
  const [error, avisar] = useState(false);
  const partes = [
    [0, "Del chat a un pedido claro"],
    [18, conFoto ? "Carga tu menú con una foto" : "Prepara tu menú digital"],
    [27, "Comparte tu enlace o tu QR"],
    [34, "Elige extras y recibe el pedido"],
    [43, "Anota pedidos de mostrador"],
    [50, "De la cocina a la entrega"],
  ] as const;
  const actual = partes.reduce((n, [t], i) => posicion >= t ? i : n, 0);

  useEffect(() => {
    const video = ref.current;
    if (!video || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !document.fullscreenElement && !document.pictureInPictureElement) video.pause();
    });
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  function reproducir(inicio: number) {
    const v = ref.current;
    if (!v) return;
    const r = v.getBoundingClientRect();
    if (r.top < 76 || r.bottom > window.innerHeight - 80) {
      window.scrollBy({ top: r.top - 92, behavior: "instant" });
    }
    avisar(false);
    if (v.error) v.load();
    activar(true);
    v.currentTime = inicio;
    mover(inicio);
    v.play().catch(e => {
      if (e.name !== "AbortError") {
        activar(false);
        avisar(true);
      }
    });
  }
  return (
    <div className={`${s.contenedor} ${s.videoGrid}`}>
      <div className={s.videoTitulo}>
        <p className={s.numero}>Recorrido en video · 1:14</p>
        <h2 id="t-video" className={s.titulo}>Mira cómo llega un pedido a tu cocina.</h2>
        <p className={s.bajada}>Ve el video completo o elige la parte que te interesa.</p>
      </div>
      <div className={s.proyector}>
        <div className={s.videoMarco}>
          <video ref={ref} src={src} poster={poster} preload="none" playsInline controls={activo}
            onTimeUpdate={e => mover(e.currentTarget.currentTime)}
            onEnded={() => { activar(false); mover(0); }}
            onError={() => { activar(false); avisar(true); }}
            aria-label="Cómo funciona Pidewat" />
          {!activo && <button type="button" className={s.videoPlay} onClick={() => reproducir(0)} aria-label="Reproducir el video de Pidewat">
            <span aria-hidden="true"><svg viewBox="0 0 24 24" width="32" height="32" fill="currentColor"><path d="M7 4v16l13-8z"/></svg></span>
          </button>}
        </div>
      </div>
      <div className={s.videoDetalle}>
        <div className={s.capitulos} role="group" aria-label="Capítulos del video">
          {partes.map(([t, nombre], i) => (
            <button type="button" key={t} onClick={() => reproducir(t)}
              aria-current={activo && actual === i ? "step" : undefined} data-segundo={t}>
              <span>0:{String(t).padStart(2,"0")}</span>{nombre}
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M7 4v16l13-8z"/></svg>
            </button>
          ))}
        </div>
        {error && <p role="alert">El video no pudo reproducirse. Puedes volver a intentarlo o <a href="#demo">probar el menú</a>.</p>}
        {!conFoto && <p>La lectura de menú por foto que aparece en el video no está disponible en esta versión.</p>}
        <noscript><a href={src}>Abrir el video de Pidewat (MP4)</a></noscript>
        <BotonProbar href="/empezar?plan=esencial" origen="video" className={s.botonPrincipal}>Probar GRATIS</BotonProbar>
      </div>
    </div>
  );
}
