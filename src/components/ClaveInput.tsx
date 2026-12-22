"use client";

import { useState } from "react";

// Una sola vez la contraseña, con «Ver» para revisarla (en vez de escribirla dos veces).
export default function ClaveInput() {
  const [ver, setVer] = useState(false);
  return (
    <label className="f">Contraseña nueva <span className="h">8 letras o números como mínimo</span>
      <span className="row" style={{ marginTop: 4 }}>
        <input className="i grow" style={{ marginTop: 0, minWidth: 0 }} name="clave" type={ver ? "text" : "password"} autoComplete="new-password" autoCapitalize="none" minLength={8} required />
        <button type="button" className="btn btn-sm" aria-pressed={ver} onClick={() => setVer(!ver)}>{ver ? "Ocultar" : "Ver"}</button>
      </span>
    </label>
  );
}
