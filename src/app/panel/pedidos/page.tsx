import AvisosPedidos from "@/components/AvisosPedidos";
import Cocina from "@/components/Cocina";
import { llavePublicaAvisos } from "@/lib/avisos";
import { requiereDueno } from "@/lib/sesion";

export const metadata = { title: "Pedidos" };

export default async function PanelPedidos({ searchParams }: { searchParams: Promise<{ nuevo?: string }> }) {
  const { negocio } = await requiereDueno();
  const { nuevo } = await searchParams;
  const registrado = Number(nuevo);
  return (
    <Cocina
      registrado={Number.isInteger(registrado) && registrado > 0 ? registrado : undefined}
      avisos={<AvisosPedidos llave={llavePublicaAvisos()} guardaPedidos={Boolean(negocio.seguimiento || negocio.cocina)} />}
    />
  );
}
