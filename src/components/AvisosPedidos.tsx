"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Estado = "cargando" | "sin-soporte" | "ios-instalar" | "bloqueado" | "apagado" | "prendido";

function llaveABytes(base64url: string) {
  const b64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  const bytes = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function registro() {
  await navigator.serviceWorker.register("/sw.js").catch(() => null);
  return navigator.serviceWorker.ready;
}

// Avisos al celular cuando un cliente hace un pedido, aunque Pidewat esté cerrado (Web Push).
// Cada celular se prende aparte (el del dueño, el de la cocina, el de un empleado con la misma cuenta).
// `llave` = llave pública del servidor; sin ella no se muestra nada.
// `guardaPedidos` = el negocio guarda los pedidos de sus clientes en la app (seguimiento o cocina).
export default function AvisosPedidos({ llave, guardaPedidos }: { llave: string | null; guardaPedidos: boolean }) {
  const [estado, setEstado] = useState<Estado>("cargando");
  const [ocupado, setOcupado] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [mensaje, setMensaje] = useState<{ ok: boolean; texto: string } | null>(null);

  useEffect(() => {
    if (!llave) return;
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
    const instalada = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const soporta = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    // En iPhone los avisos solo funcionan con Pidewat puesto en la pantalla de inicio
    if (!soporta) { setEstado(ios && !instalada ? "ios-instalar" : "sin-soporte"); return; }
    if (Notification.permission === "denied") { setEstado("bloqueado"); return; }
    registro()
      .then((r) => r.pushManager.getSubscription())
      .then((s) => setEstado(s && Notification.permission === "granted" ? "prendido" : "apagado"))
      .catch(() => setEstado("apagado"));
  }, [llave]);

  if (!llave || estado === "cargando" || estado === "sin-soporte") return null;

  async function prender(probar = false) {
    setOcupado(true);
    setMensaje(null);
    try {
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") { setEstado(permiso === "denied" ? "bloqueado" : "apagado"); return; }
      const r = await registro();
      const sub = (await r.pushManager.getSubscription())
        || (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llaveABytes(llave!) }));
      const res = await fetch("/api/avisos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...sub.toJSON(), probar }) });
      if (!res.ok) throw new Error();
      setEstado("prendido");
      setMensaje({ ok: true, texto: probar ? "Te mandamos un aviso de prueba. Si no te llegó, revisa que las notificaciones de este navegador estén permitidas." : "Listo. Cuando un cliente haga un pedido te llega un aviso a este celular, aunque tengas Pidewat cerrado." });
    } catch {
      setMensaje({ ok: false, texto: "No se pudieron prender los avisos. Revisa tu conexión y vuelve a intentarlo." });
    } finally {
      setOcupado(false);
    }
  }

  async function apagar() {
    setOcupado(true);
    setMensaje(null);
    try {
      const r = await registro();
      const sub = await r.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/avisos", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
        await sub.unsubscribe().catch(() => {});
      }
      setEstado("apagado");
    } finally {
      setOcupado(false);
    }
  }

  const prendido = estado === "prendido";
  const texto = prendido ? "Llegan a este celular" : estado === "apagado" ? "Toca para prenderlos" : "Toca para ver cómo";
  // Un solo botón junto al del sonido; la explicación sale abajo, solo cuando hace falta
  return (
    <>
      <button type="button" className={`aviso-boton ${prendido ? "on" : ""}`} disabled={ocupado} aria-expanded={estado === "apagado" ? undefined : abierto}
        onClick={() => { if (estado === "apagado") { setAbierto(true); prender(true); } else { setMensaje(null); setAbierto(!abierto); } }}>
        <b>{prendido ? "📲 Avisos prendidos" : "📲 Avisos apagados"}</b>
        <span>{ocupado ? "Un momento…" : texto}</span>
      </button>
      {abierto && (
        <div className="aviso-detalle small">
          {mensaje && <p role="status" className={mensaje.ok ? "" : "error-campo"}>{mensaje.texto}</p>}
          {estado === "ios-instalar" && <p><strong>En iPhone</strong>, primero pon Pidewat en tu pantalla de inicio (botón Compartir de Safari → «Agregar a inicio») y ábrelo desde ahí.</p>}
          {estado === "bloqueado" && <p><strong>Están bloqueados en este celular.</strong> Permite las notificaciones de Pidewat en los ajustes del navegador y vuelve a entrar aquí.</p>}
          {estado === "apagado" && !mensaje && !ocupado && <p>Te llega una notificación cada vez que un cliente hace un pedido, aunque tengas Pidewat cerrado.</p>}
          {(prendido || estado === "apagado") && !guardaPedidos && (
            <p>Avisan de los pedidos que caen en esta lista. Para que caigan los de tus clientes, prende el <Link href="/panel/negocio#seguimiento">seguimiento del pedido</Link>.</p>
          )}
          {prendido && (
            <div className="row">
              <button type="button" className="btn btn-sm" disabled={ocupado} onClick={() => prender(true)}>Mandar uno de prueba</button>
              <button type="button" className="btn btn-sm" disabled={ocupado} onClick={apagar}>Apagar</button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
