"use client";

import { useEffect, useState } from "react";

// Último paso del pedido con seguimiento: el cliente manda su pedido (ya con número) por WhatsApp.
// El enlace lo dejó el menú en este mismo celular; si no está (otra pestaña, enlace compartido), no se muestra nada.
export default function EnviarWhatsapp({ id, numero, estadoInicial }: { id: string; numero: number; estadoInicial: string }) {
  const [estado, setEstado] = useState(estadoInicial);
  const [enlace, setEnlace] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(false);

  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem(`pidewat:wa:${id}`) || "null");
      if (g?.u && Date.now() - Number(g.t) < 12 * 3_600_000) setEnlace(String(g.u));
      setEnviado(localStorage.getItem(`pidewat:enviado:${id}`) === "1");
    } catch {}
    // La barra de estado avisa cuando el negocio mueve el pedido
    const oir = (e: Event) => setEstado(String((e as CustomEvent).detail));
    window.addEventListener("pidewat:estado", oir);
    return () => window.removeEventListener("pidewat:estado", oir);
  }, [id]);

  // Si el negocio ya lo está preparando (o ya está listo), ya lo tiene: no hace falta pedirle que lo mande
  if (!enlace || estado !== "nuevo") return null;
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
          <a className="btn btn-wa btn-block" href={enlace} target="_blank" rel="noopener noreferrer" onClick={marcar}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3.5A11.8 11.8 0 0 0 12.1 0C5.6 0 .3 5.3.3 11.8c0 2.1.6 4.2 1.7 5.9L.2 24l6.5-1.7a11.8 11.8 0 0 0 5.4 1.3h.1c6.5 0 11.8-5.3 11.8-11.8 0-3.2-1.3-6.1-3.5-8.3ZM12.1 21.6c-1.8 0-3.6-.5-5.1-1.4l-.4-.2-3.9 1 1-3.8-.3-.4a9.8 9.8 0 1 1 8.7 4.8Zm5.4-7.4c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-.9 1.2-.3.2-.6.1a8 8 0 0 1-2.3-1.4 8.7 8.7 0 0 1-1.6-2c-.2-.3 0-.4.1-.6l.5-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-1-2.3c-.2-.5-.5-.4-.7-.4h-.6c-.2 0-.5.1-.8.4s-1 1-1 2.5 1 2.9 1.1 3.1c.1.2 2.1 3.2 5 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.9-.8 2.1-1.6.3-.8.3-1.5.2-1.6 0-.1-.3-.2-.6-.4Z" fill="currentColor" /></svg>
            Enviar por WhatsApp
          </a>
          <p className="muted">Se abre WhatsApp con tu pedido ya escrito. Solo dale enviar y vuelve aquí para ver cómo va.</p>
        </>
      )}
    </section>
  );
}
