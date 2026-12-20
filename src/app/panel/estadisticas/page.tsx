import { requiereDueno } from "@/lib/sesion";
import VistaReportes from "./Vista";

export const metadata = { title: "Reportes" };

// Reportes del dueño. Solo lectura y con su sesión (RLS: solo sus pedidos).
export default async function Reportes({ searchParams }: { searchParams: Promise<{ ver?: string; atras?: string }> }) {
  const { sb, negocio } = await requiereDueno();
  return <VistaReportes sb={sb} negocio={negocio} q={await searchParams} />;
}

