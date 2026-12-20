"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// Al entrar, recuerda elegir una contraseña que solo conozca el dueño (hasta que la cambie).
export default function AvisoClave({ nueva = false }: { nueva?: boolean }) {
  const ruta = usePathname();
  const [ver, setVer] = useState(false);
  useEffect(() => {
    try { setVer(sessionStorage.getItem("pidewat:clave-despues") !== "1"); } catch { setVer(true); }
  }, []);
  if (!ver || ruta.startsWith("/panel/qr")) return null;
  const despues = () => { try { sessionStorage.setItem("pidewat:clave-despues", "1"); } catch {} setVer(false); };
  return (
    <div className="alerta" style={{ marginBottom: 16 }}>
      <strong>{nueva ? "Elige tu contraseña" : "Te recomendamos cambiar tu contraseña."}</strong>
      <p style={{ margin: "4px 0 10px" }}>{nueva
        ? "La necesitas para volver a entrar a tu panel desde cualquier celular. Te toma 10 segundos."
        : "Elige una contraseña que solo tú sepas y úsala la próxima vez que entres."}</p>
      <div className="row wrap-flex">
        <Link className="btn btn-sm btn-p" href="/panel/negocio#clave" onClick={despues}>{nueva ? "Elegir contraseña" : "Cambiarla ahora"}</Link>
        <button type="button" className="btn btn-sm" onClick={despues}>Después</button>
      </div>
    </div>
  );
}
