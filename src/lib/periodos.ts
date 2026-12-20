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

// ── Reportes: periodos rápidos (Hoy, Ayer, 7 días, 30 días) además de semana y mes ──
export type Ver = "hoy" | "ayer" | "7d" | "30d" | "semana" | "mes";
export const VERES: Ver[] = ["hoy", "ayer", "7d", "30d", "semana", "mes"];
export const DIAS_CORTOS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
export type Parte = { etiqueta: string; inicio: Date; fin: Date };
export type Rango = {
  ver: Ver; inicio: Date; fin: Date; titulo: string; nombre: string;
  partes: Parte[]; unidad: "hora" | "día" | "semana";
  previo: { inicio: Date; fin: Date }; vs: string;
};

const diaCorto = (ms: number) => { const d = new Date(ms); return `${DIAS_CORTOS[(d.getUTCDay() + 6) % 7]} ${d.getUTCDate()}`; };
export const horaMx = (d: Date) => pared(d).getUTCHours();
export const inicioDeHoy = (ahora = new Date()) => { const p = pared(ahora); return Date.UTC(p.getUTCFullYear(), p.getUTCMonth(), p.getUTCDate()); };
export const textoFecha = (d: Date) => { const p = pared(d); return `${DIAS_CORTOS[(p.getUTCDay() + 6) % 7].toLowerCase()} ${p.getUTCDate()} ${MESES[p.getUTCMonth()].slice(0, 3)}`; };
const nombreDia = (ms: number) => DIAS[(new Date(ms).getUTCDay() + 6) % 7].toLowerCase();

export function rango(ver: Ver, atras: number, ahora = new Date()): Rango {
  const hoy = inicioDeHoy(ahora);
  if (ver === "semana" || ver === "mes") {
    const p = periodo(ver, atras, ahora), q = periodo(ver, atras + 1, ahora);
    const nombre = ver === "semana" ? (atras === 0 ? "Esta semana" : atras === 1 ? "La semana pasada" : "Semana") : atras === 0 ? "Este mes" : "Mes";
    const partes = ver === "semana" ? p.partes.map((x, i) => ({ ...x, etiqueta: DIAS_CORTOS[i] })) : p.partes;
    return { ver, inicio: p.inicio, fin: p.fin, titulo: p.titulo, nombre, partes, unidad: ver === "semana" ? "día" : "semana",
      // El periodo en curso se compara con el anterior hasta el mismo punto (no contra uno completo)
      previo: { inicio: q.inicio, fin: atras === 0 ? new Date(q.inicio.getTime() + (ahora.getTime() - p.inicio.getTime())) : q.fin },
      vs: ver === "semana" ? (atras === 0 ? "la semana pasada hasta este momento" : "la semana anterior") : atras === 0 ? "el mes pasado al mismo día" : "el mes anterior" };
  }
  if (ver === "hoy" || ver === "ayer") {
    const ini = ver === "hoy" ? hoy : hoy - DIA;
    const partes = Array.from({ length: 24 }, (_, h) => ({ etiqueta: `${h % 12 || 12}${h < 12 ? "am" : "pm"}`, inicio: real(ini + h * 3_600_000), fin: real(ini + (h + 1) * 3_600_000) }));
    // Hoy se compara con el mismo día de la semana pasada hasta la misma hora
    const finPrevio = ver === "hoy" ? new Date(ahora.getTime() - 7 * DIA) : real(ini - 6 * DIA);
    return { ver, inicio: real(ini), fin: real(ini + DIA), titulo: diaCorto(ini) + " " + MESES[new Date(ini).getUTCMonth()].slice(0, 3),
      nombre: ver === "hoy" ? "Hoy" : "Ayer", partes, unidad: "hora",
      previo: { inicio: real(ini - 7 * DIA), fin: finPrevio }, vs: ver === "hoy" ? `el ${nombreDia(ini)} pasado a esta hora` : `el ${nombreDia(ini)} anterior` };
  }
  const n = ver === "7d" ? 7 : 30;
  const ini = hoy - (n - 1) * DIA, fin = hoy + DIA;
  const partes: Parte[] = [];
  if (n === 7) for (let i = 0; i < 7; i++) partes.push({ etiqueta: diaCorto(ini + i * DIA), inicio: real(ini + i * DIA), fin: real(ini + (i + 1) * DIA) });
  else for (let s = ini; s < fin; s += 7 * DIA) {
    const e = Math.min(fin, s + 7 * DIA);
    partes.push({ etiqueta: `${new Date(s).getUTCDate()} al ${new Date(e - DIA).getUTCDate()}`, inicio: real(s), fin: real(e) });
  }
  return { ver, inicio: real(ini), fin: real(fin), titulo: `${corta(new Date(ini))} al ${corta(new Date(hoy))}`,
    nombre: n === 7 ? "Últimos 7 días" : "Últimos 30 días", partes, unidad: n === 7 ? "día" : "semana",
    previo: { inicio: real(ini - n * DIA), fin: real(ini) }, vs: `los ${n} días anteriores` };
}
export const DIA_MS = DIA;
