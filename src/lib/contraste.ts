/** Tinta legible para texto que se coloca directamente sobre un color hexadecimal. */
export function tintaContraste(hex: string): "#fff" | "#1d1b19" {
  const limpio = hex.trim().replace(/^#/, "");
  const completo = /^[\da-f]{3}$/i.test(limpio)
    ? limpio.split("").map((canal) => canal + canal).join("")
    : limpio;

  if (!/^[\da-f]{6}$/i.test(completo)) return "#1d1b19";

  const canales = [0, 2, 4].map((inicio) => Number.parseInt(completo.slice(inicio, inicio + 2), 16) / 255);
  const lineal = (canal: number) => (canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4);
  const luminancia = 0.2126 * lineal(canales[0]) + 0.7152 * lineal(canales[1]) + 0.0722 * lineal(canales[2]);
  const tinta = 0.011; // luminancia aproximada de #1d1b19
  const contrasteBlanco = 1.05 / (luminancia + 0.05);
  const contrasteTinta = (luminancia + 0.05) / (tinta + 0.05);

  return contrasteBlanco >= contrasteTinta ? "#fff" : "#1d1b19";
}
