"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { dejarFotos } from "@/lib/fotosPendientes";

const RUTA = "/panel/menu/foto";

// «Tomar foto» y «Elegir de mi galería» listos para usarse en Inicio: abren la cámara de una vez
// y la foto pasa a la pantalla donde se lee y se revisa.
export default function EntradaFoto() {
  const router = useRouter();
  useEffect(() => { router.prefetch(RUTA); }, [router]);
  const recibir = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fotos = Array.from(e.target.files || []);
    e.target.value = "";
    if (!fotos.length) return;
    dejarFotos(fotos);
    router.push(RUTA);
  };
  return (
    <div className="entrada-foto">
      <label className="btn btn-foto">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13.5" r="3.6" /></svg>
        Tomar foto
        <input type="file" accept="image/*" capture="environment" onChange={recibir} />
      </label>
      <label className="btn btn-galeria">
        Elegir de mi galería
        <input type="file" accept="image/*" multiple onChange={recibir} />
      </label>
    </div>
  );
}
