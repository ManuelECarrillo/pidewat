import Cocina from "@/components/Cocina";
import { requiereDueno } from "@/lib/sesion";

export const metadata = { title: "Pedidos" };

export default async function PanelPedidos({ searchParams }: { searchParams: Promise<{ nuevo?: string }> }) {
  await requiereDueno();
  const { nuevo } = await searchParams;
  const registrado = Number(nuevo);
  return <Cocina registrado={Number.isInteger(registrado) && registrado > 0 ? registrado : undefined} />;
}
