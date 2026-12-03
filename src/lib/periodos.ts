// Semanas (lunes a domingo) y meses en hora de México (UTC-6, sin horario de verano desde 2022).
const DESFASE = 6 * 3_600_000;
const DIA = 86_400_000;
export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

export type Tipo = "semana" | "mes";
export type Periodo = { tipo: Tipo; inicio: Date; fin: Date; titulo: string; partes: { etiqueta: string; inicio: Date; fin: Date }[] };

// Fecha «de pared» en México expresada como UTC (para usar getUTC*)
const pared = (d: Date) => new Date(d.getTime() - DESFASE);
const real = (ms: number) => new Date(ms + DESFASE);
const corta = (d: Date) => `${d.getUTCDate()} ${MESES[d.getUTCMonth()].slice(0, 3)}`;

export function periodo(tipo: Tipo, atras: number, ahora = new Date()): Periodo {
  const p = pared(ahora);
  if (tipo === "semana") {
    const hoy = Date.UTC(p.getUTCFullYear(), p.getUTCMonth(), p.getUTCDate());
    const lunes = hoy - ((p.getUTCDay() + 6) % 7) * DIA - atras * 7 * DIA;
    const partes = DIAS.map((d, i) => ({ etiqueta: d, inicio: real(lunes + i * DIA), fin: real(lunes + (i + 1) * DIA) }));
    const domingo = new Date(lunes + 6 * DIA);
    return { tipo, inicio: real(lunes), fin: real(lunes + 7 * DIA), titulo: `${corta(new Date(lunes))} al ${corta(domingo)}`, partes };
  }
  const y = p.getUTCFullYear(), m = p.getUTCMonth() - atras;
  const ini = Date.UTC(y, m, 1), sig = Date.UTC(y, m + 1, 1);
  const partes: Periodo["partes"] = [];
  // Partes del mes: semanas de lunes a domingo, recortadas al mes
  let s = ini;
  while (s < sig) {
    const d = new Date(s);
    const finSemana = Math.min(sig, s + (7 - ((d.getUTCDay() + 6) % 7)) * DIA);
    const ultimo = new Date(finSemana - DIA).getUTCDate();
    partes.push({ etiqueta: ultimo === d.getUTCDate() ? `Día ${ultimo}` : `${d.getUTCDate()} al ${ultimo}`, inicio: real(s), fin: real(finSemana) });
    s = finSemana;
  }
  const t = new Date(ini);
  return { tipo, inicio: real(ini), fin: real(sig), titulo: `${MESES[t.getUTCMonth()][0].toUpperCase()}${MESES[t.getUTCMonth()].slice(1)} ${t.getUTCFullYear()}`, partes };
}

export const diaSemana = (d: Date) => (pared(d).getUTCDay() + 6) % 7;
