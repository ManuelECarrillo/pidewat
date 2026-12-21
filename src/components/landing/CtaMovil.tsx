"use client";

import { useEffect, useState, type ReactNode } from "react";
import { BotonProbar } from "./Medicion";
import s from "./Landing.module.css";

export default function CtaMovil({ href, children }: { href: string; children: ReactNode }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const acciones = Array.from(document.querySelectorAll<HTMLAnchorElement>('main a[href^="/empezar"]'));
    const actualizar = () => {
      const hero = document.getElementById("inicio");
      const final = document.getElementById("cta-final");
      if (!hero || !final) return;
      const pasoHero = window.scrollY > hero.offsetHeight * .7;
      const cercaDelFinal = final.getBoundingClientRect().top < window.innerHeight * 1.15;
      const otraAccion = acciones.some(a => {
        const r = a.getBoundingClientRect();
        return r.top < window.innerHeight - 16 && r.bottom > 78;
      });
      const ver = pasoHero && !cercaDelFinal && !otraAccion;
      setVisible(ver);
      // Eduardo (2026-11-27): un solo «Probar gratis» en celular. Mientras se ve la barra de abajo, el de arriba se esconde (CSS).
      document.documentElement.toggleAttribute("data-cta-movil", ver || (pasoHero && otraAccion));
    };
    actualizar();
    window.addEventListener("scroll", actualizar, { passive: true });
    window.addEventListener("resize", actualizar);
    return () => {
      window.removeEventListener("scroll", actualizar);
      window.removeEventListener("resize", actualizar);
      document.documentElement.removeAttribute("data-cta-movil");
    };
  }, []);

  if (!visible) return null;
  return (
    <div className={s.ctaMovil}>
      <BotonProbar href={href} origen="movil" className={s.ctaMovilBoton}>{children}</BotonProbar>
    </div>
  );
}
