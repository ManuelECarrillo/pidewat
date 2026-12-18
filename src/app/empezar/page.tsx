import { DIAS_PRUEBA, PLANES } from "@/lib/planes";
import { dinero } from "@/lib/formato";
import type { Metadata } from "next";
import Link from "next/link";
import FormEmpezar from "./FormEmpezar";

export const metadata: Metadata = {
  title: "Prueba Pidewat 14 días gratis",
  description: "Crea gratis tu menú de Pidewat: menú digital con pedidos por WhatsApp para tu negocio de comida. Sin tarjeta.",
  robots: { index: false },
};

export default function Empezar() {
  return (
    <main className="empezar">
      <header>
        <Link href="/" className="marca">Pide<b>wat</b></Link>
        <Link href="/entrar">Ya tengo cuenta</Link>
      </header>
      <div className="alta">
        <section>
          <span className="paso">Plan Esencial · Sin tarjeta</span>
          <h1>Crea tu menú digital</h1>
          <p>{DIAS_PRUEBA} días gratis. Después, {dinero(PLANES.base.mensual)} MXN al mes.</p>
          <div className="muestra">
            <strong>Del menú a tu WhatsApp</strong>
            <p>Agrega tu primer platillo, comparte tu enlace o QR y recibe el pedido con el total calculado.</p>
            <div className="ticket">
              <b>Pedido de ejemplo</b><span>Para recoger</span>
              <span>3 × Taco de asada</span><b>$75</b>
              <span>1 × Agua de jamaica</span><b>$25</b>
              <strong>Total</strong><strong>$100</strong>
            </div>
          </div>
        </section>
        <FormEmpezar plan="esencial" />
      </div>
    </main>
  );
}
