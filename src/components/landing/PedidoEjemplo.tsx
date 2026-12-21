"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type Muestra = { id: string; cantidad: number; opcion: string; sin?: string };
const Contexto = createContext<{
  muestra: Muestra | null;
  probar: (muestra: Muestra) => void;
} | null>(null);

export function PedidoEjemplo({ children }: { children: ReactNode }) {
  const [muestra, probar] = useState<Muestra | null>(null);
  return <Contexto.Provider value={{ muestra, probar }}>{children}</Contexto.Provider>;
}

export function usePedidoEjemplo() {
  const ctx = useContext(Contexto);
  if (!ctx) throw Error("Falta el contexto de la demo");
  return ctx;
}
