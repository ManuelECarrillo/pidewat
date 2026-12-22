"use client";

import { useState } from "react";
import { dinero } from "@/lib/formato";
import Demo, { type EnVivo } from "./Demo";
import Telefono from "./Telefono";
import { textoWhatsapp } from "./formatoWa";
import s from "./Demo.module.css";

const Logo = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round"><path d="M4 20l1.3-4.2A8 8 0 1 1 8.5 19z" /></svg>
);

// Dos vistas del mismo pedido: el celular del cliente y el WhatsApp del negocio, que se escribe con cada toque.
export default function DemoSeccion() {
  const [vivo, setVivo] = useState<EnVivo | null>(null);
  return (
    <div className={s.demoGrid}>
      <div className={s.columna}>
        <div className={s.tira} role="status">
          <Logo />
          <span>
            <strong>{vivo?.platillo ?? "WhatsApp del negocio"}</strong>
            <small key={vivo?.mensaje} className={s.cambio}>{!vivo ? "Toca un platillo y mira" : vivo.enviado ? "Pedido recibido ✓" : vivo.nota || "Tal como está en el menú"}</small>
          </span>
          {vivo && <b key={vivo.total} className={s.cambio}>{dinero(vivo.total)}</b>}
        </div>
        <Telefono className={s.telefonoDemo} etiqueta="Demostración interactiva del menú de Pidewat" interactivo>
          <Demo onCambio={setVivo} />
        </Telefono>
        <p className={s.demoAviso}>Negocio de ejemplo. No se envía ningún pedido.</p>
      </div>

      <div className={s.vivo} data-enviado={vivo?.enviado || undefined}>
        <div className={s.vivoCabeza}>
          <Logo />
          <span><strong>WhatsApp del negocio</strong><small>Se escribe con cada toque</small></span>
          <span>{vivo?.enviado ? "Recibido ✓" : "En vivo"}</span>
        </div>
        <div className={s.vivoFondo}>
          {vivo ? (
            <div key={vivo.mensaje} className={`${s.burbuja} ${s.cambio}`}>
              <div className={s.burbujaTexto}>{textoWhatsapp(vivo.mensaje)}</div>
            </div>
          ) : <p className={s.vivoVacio}>Elige un platillo en el celular. Aquí aparece el pedido, ya con su total.</p>}
        </div>
      </div>
    </div>
  );
}
