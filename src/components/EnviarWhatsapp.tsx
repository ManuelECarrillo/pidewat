"use client";

import { useEffect, useState } from "react";

// Último paso del pedido con seguimiento: el cliente manda su pedido (ya con número) por WhatsApp.
// El enlace lo dejó el menú en este mismo celular; si no está (otra pestaña, enlace compartido), no se muestra nada.
export default function EnviarWhatsapp({ id, numero }: { id: string; numero: number }) {
  const [enlace, setEnlace] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  useEffect(() => {
    try {
      setEnlace(sessionStorage.getItem(`pidewat:wa:${id}`));
      setEnviado(localStorage.getItem(`pidewat:enviado:${id}`) === "1");
    } catch {}
  }, [id]);

  if (!enlace) return null;
  const marcar = () => {
    setEnviado(true);
    try { localStorage.setItem(`pidewat:enviado:${id}`, "1"); } catch {}
  };

  return (
    <section className={`card pedido-enviar${enviado ? " enviado" : ""}`} aria-labelledby="enviar-titulo">
      {enviado ? (
        <>
          <p id="enviar-titulo" className="pedido-enviar-listo"><strong>Pedido #{numero} enviado por WhatsApp.</strong> Deja abierta esta página: aquí ves cuando esté listo.</p>
          <a className="btn btn-sm" href={enlace} target="_blank" rel="noopener noreferrer">Enviarlo otra vez</a>
        </>
      ) : (
        <>
          <p className="pedido-sobretitulo">Último paso</p>
          <h2 id="enviar-titulo">Manda tu pedido #{numero} por WhatsApp</h2>
          <p className="muted">Se abre WhatsApp con tu pedido ya escrito. Solo dale enviar y vuelve aquí para ver cómo va.</p>
          <a className="btn btn-wa btn-block" href={enlace} target="_blank" rel="noopener noreferrer" onClick={marcar}>Enviar por WhatsApp</a>
        </>
      )}
    </section>
  );
}
