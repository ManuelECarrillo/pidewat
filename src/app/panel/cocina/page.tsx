import { redirect } from "next/navigation";

// La pantalla de cocina ahora es «Pedidos» y está en todos los negocios.
export default function PanelCocina() {
  redirect("/panel/pedidos");
}
