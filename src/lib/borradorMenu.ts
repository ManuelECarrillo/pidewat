import type { MenuLeido } from "@/lib/menuFoto";

// El menú que la foto ya leyó pero el dueño aún no guarda. Vive en su celular: si le entra una llamada
// o se recarga la página, lo recupera sin gastar otra foto.
const DIAS = 7;
const clave = (negocioId: string) => `pidewat:menu-leido:${negocioId}`;

export function guardarBorrador(negocioId: string, menu: MenuLeido) {
  try { localStorage.setItem(clave(negocioId), JSON.stringify({ menu, t: Date.now() })); } catch {}
}
export function borrarBorrador(negocioId: string) {
  try { localStorage.removeItem(clave(negocioId)); } catch {}
}
export function leerBorrador(negocioId: string): MenuLeido | null {
  try {
    const b = JSON.parse(localStorage.getItem(clave(negocioId)) || "null");
    if (!b || !Array.isArray(b.menu?.categorias) || !b.menu.categorias.length) return null;
    if (Date.now() - b.t > DIAS * 86_400_000) { borrarBorrador(negocioId); return null; }
    return b.menu;
  } catch { return null; }
}
