"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { tarjetaPng, guardar } from "@/lib/tarjetaQr";

// Compartir el menú: primero lo de todos los días (mandar el link) y después el QR.
export default function CompartirLink({ url, nombre, color, mesasActivas }: { url: string; nombre: string; color: string; mesasActivas: boolean }) {
  const [qr, setQr] = useState("");
  const [copiado, setCopiado] = useState(false);
  const [bajando, setBajando] = useState(false);
  const [estadoQr, setEstadoQr] = useState("");

  useEffect(() => {
    QRCode.toDataURL(url, { width: 1024, margin: 2, color: { dark: "#111111", light: "#ffffff" } }).then(setQr);
  }, [url]);

  async function copiar() {
    try { await navigator.clipboard.writeText(url); setCopiado(true); setTimeout(() => setCopiado(false), 1500); } catch { setEstadoQr("No se pudo copiar. Mantén presionado el enlace para copiarlo."); }
  }
  async function descargarQr() {
    setBajando(true);
    setEstadoQr("");
    try {
      const u = new URL(url);
      const png = await tarjetaPng({ url }, { nombre, color, dominio: u.host + u.pathname });
      const r = await guardar([png], `qr-${u.pathname.replace(/\W/g, "") || "menu"}`, `QR de ${nombre}`);
      if (r === "compartido") setEstadoQr("Elige dónde compartir tu QR.");
      if (r === "descargado") setEstadoQr("QR guardado en tu dispositivo.");
    } catch { setEstadoQr("No se pudo preparar el QR. Intenta de nuevo."); }
    finally { setBajando(false); }
  }
  const compartir = () => {
    const texto = `Ya puedes hacer tu pedido de ${nombre} desde aquí 👉 ${url}`;
    if (navigator.share) navigator.share({ title: nombre, text: texto, url }).catch(() => {});
    else window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`);
  };

  return (
    <div className="card compartir">
      <h3>Comparte tu menú</h3>
      <p className="compartir-link">{url.replace(/^https?:\/\//, "")}</p>
      <div className="compartir-botones">
        <button className="btn btn-p" onClick={compartir}>Compartir</button>
        <button className="btn" onClick={copiar}>{copiado ? "¡Copiado!" : "Copiar link"}</button>
      </div>
      {qr && (
        <div className="compartir-qr">
          <img src={qr} alt="Código QR de tu menú" width={104} height={104} />
          <div>
            <button className="btn btn-block" onClick={descargarQr} disabled={bajando}>{bajando ? "Preparando…" : "Guardar mi QR"}</button>
            <a className="btn btn-block" href="/panel/qr">{mesasActivas ? "Imprimir QR y mesas" : "Imprimir mi QR"}</a>
          </div>
        </div>
      )}
      {estadoQr && <p className="small" role="status" style={{ margin: "10px 0 0" }}>{estadoQr}</p>}
      <p className="small muted" style={{ margin: "12px 0 0" }}>Ponlo en tu estado de WhatsApp, en tu Facebook y en el mostrador.</p>
    </div>
  );
}
