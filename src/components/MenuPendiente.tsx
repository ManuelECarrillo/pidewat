"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { leerBorrador } from "@/lib/borradorMenu";
import { contarProductos } from "@/lib/menuFoto";

// Si dejó a medias la revisión del menú que leyó la foto, se lo recuerda para que no lo pierda
export default function MenuPendiente({ negocioId }: { negocioId: string }) {
  const [platillos, setPlatillos] = useState(0);
  useEffect(() => { const m = leerBorrador(negocioId); setPlatillos(m ? contarProductos(m) : 0); }, [negocioId]);
  if (!platillos) return null;
  return (
    <div className="alerta alerta-ok menu-pendiente" role="status">
      <p><strong>Te falta guardar tu menú.</strong> Ya leímos {platillos === 1 ? "1 platillo" : `${platillos} platillos`} de tu foto.</p>
      <Link href="/panel/menu/foto" className="btn btn-p btn-block">Revisar y guardar</Link>
    </div>
  );
}
