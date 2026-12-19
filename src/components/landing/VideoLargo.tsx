"use client";

import { useRef, useState } from "react";
import s from "./Landing.module.css";

// Video de 1 minuto que explica Pidewat. No se descarga hasta que el visitante toca «Ver video»
// (preload="none"), para que la landing cargue rápido en celulares con datos.
export default function VideoLargo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [activo, setActivo] = useState(false);

  function reproducir() {
    const v = ref.current;
    if (!v) return;
    setActivo(true);
    v.muted = false;
    v.play().catch(() => {});
  }

  return (
    <div className={s.videoMarco}>
      <video
        ref={ref}
        className={s.video}
        src="/video/pidewat-como-funciona.mp4"
        poster="/video/pidewat-como-funciona.jpg"
        preload="none"
        playsInline
        controls={activo}
        controlsList="nodownload noplaybackrate"
        disablePictureInPicture
        onEnded={() => setActivo(false)}
        aria-label="Video: cómo funciona Pidewat en un minuto"
      />
      {!activo && (
        <button type="button" className={s.videoPlay} onClick={reproducir} aria-label="Reproducir el video de 1 minuto">
          <span className={s.videoCirculo} aria-hidden="true">
            <svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
          </span>
          <span className={s.videoEtiqueta}>Ver video · 1 min</span>
        </button>
      )}
    </div>
  );
}
