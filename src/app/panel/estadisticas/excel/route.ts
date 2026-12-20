import { NextResponse } from "next/server";
import { VERES, rango, type Ver } from "@/lib/periodos";
import { CANALES, TIPOS, entre, leerRegistros } from "@/lib/reportes";
import { requiereDueno } from "@/lib/sesion";

export const dynamic = "force-dynamic";

// Una fila por platillo de cada pedido del periodo, para abrir en Excel (CSV con BOM para que respete acentos).
export async function GET(req: Request) {
  const url = new URL(req.url);
  const ver: Ver = VERES.includes(url.searchParams.get("ver") as Ver) ? (url.searchParams.get("ver") as Ver) : "7d";
  const atras = ver === "semana" || ver === "mes" ? Math.min(Math.max(Number.parseInt(url.searchParams.get("atras") || "0", 10) || 0, 0), 104) : 0;
  const { sb, negocio } = await requiereDueno();
  const r = rango(ver, atras);
  const { registros } = await leerRegistros(sb, negocio.id, r.inicio, r.fin);

  const celda = (v: unknown) => {
    const t = String(v ?? "");
    const seguro = /^[=+\-@\t\r]/.test(t) ? `'${t}` : t; // que Excel no lo tome como fórmula
    return /[",\n;]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
  };
  const fecha = new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit" });
  const hora = new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", hour: "2-digit", minute: "2-digit", hour12: false });
  const filas = [["Fecha", "Hora", "Cómo pidió", "Para dónde", "Estado", "Número", "Cliente", "Mesa", "Platillo", "Cantidad", "Precio", "Importe", "Opciones y notas", "Total del pedido"]];
  for (const x of entre(registros, r.inicio, r.fin)) {
    const base = [fecha.format(x.creado), hora.format(x.creado), CANALES[x.canal], x.tipo ? TIPOS[x.tipo] || x.tipo : "",
      x.canal === "whatsapp" ? "Sin confirmar" : x.estado || "", x.numero ?? "", x.nombre ?? "", x.mesa ?? ""];
    const lineas = x.items.length ? x.items : [{}];
    for (const l of lineas) {
      const c = Number(l.cantidad) || 0, p = Number(l.precio) || 0;
      filas.push([...base, l.nombre ?? "", c || "", p || "", c * p || "", l.nota ?? "", x.total].map(String));
    }
  }
  const csv = "\uFEFF" + filas.map((f) => f.map(celda).join(",")).join("\r\n");
  const nombre = `pidewat-${negocio.slug || "reporte"}-${r.ver}${atras ? `-${atras}` : ""}.csv`.replace(/[^a-z0-9.-]/gi, "-");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nombre}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
