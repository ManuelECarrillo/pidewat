// Cargar el menú con una foto: lo que Claude lee de las fotos y lo que el dueño revisa antes de guardar.
// Este archivo se usa en el celular (vista previa editable) y en el servidor (para volver a limpiar antes de guardar):
// lo que venga del navegador nunca se guarda tal cual.

import type { GrupoOpciones } from "./opciones";

export type TamanoLeido = { nombre: string; precio: number };
export type ProductoLeido = {
  nombre: string;
  precio: number | null; // null = no se alcanzó a leer: el dueño lo tiene que poner
  descripcion: string;
  tamanos: TamanoLeido[]; // Ej. Chico 30 / Grande 45. Vacío si tiene un solo precio
  duda: string; // Por qué conviene revisarlo ("no se lee bien el precio"). Vacío si se leyó claro
};
export type CategoriaLeida = { nombre: string; productos: ProductoLeido[] };
export type MenuLeido = { categorias: CategoriaLeida[]; aviso: string };

export const MAX_FOTOS = 4; // por lectura
// Cupo de fotos por negocio (decisión de Eduardo 2026-12-07; la prueba subió de 1 a 3 el 2026-12-22 por los menús de varias hojas):
// 3 fotos en total durante los 14 días de prueba, 4 al mes con el plan pagado (se renuevan el día 1).
export const FOTOS_PRUEBA = 3;
export const FOTOS_POR_MES = 4;

// Lo guardado en app_metadata.menu_foto (solo el servidor lo cambia)
export type UsoFotos = { mes?: string; fotos?: number; prueba?: number; total?: number };
export type Cupo = { tipo: "prueba" | "mes" | "sin-plan"; disponibles: number; limite: number };

// Mes actual en hora de México, ej. "2026-12"
export const mesMx = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date()).slice(0, 7);

// estado = clave de estadoNegocio(): "prueba", "activo", "vencido" o "pausado"
export function cupoFotos(meta: unknown, estado: string): Cupo {
  const m = (meta && typeof meta === "object" ? meta : {}) as UsoFotos;
  if (estado === "prueba") {
    return { tipo: "prueba", limite: FOTOS_PRUEBA, disponibles: Math.max(0, FOTOS_PRUEBA - (Number(m.prueba) || 0)) };
  }
  if (estado === "activo") {
    const usadas = m.mes === mesMx() ? Math.max(0, Number(m.fotos) || 0) : 0;
    return { tipo: "mes", limite: FOTOS_POR_MES, disponibles: Math.max(0, FOTOS_POR_MES - usadas) };
  }
  return { tipo: "sin-plan", limite: 0, disponibles: 0 };
}

// Lo que se guarda después de usar n fotos (n negativo = se regresan)
export function usarFotos(meta: unknown, tipo: Cupo["tipo"], n: number): UsoFotos {
  const m = (meta && typeof meta === "object" ? meta : {}) as UsoFotos;
  const total = Math.max(0, (Number(m.total) || 0) + n);
  if (tipo === "prueba") return { ...m, prueba: Math.max(0, (Number(m.prueba) || 0) + n), total };
  const mes = mesMx();
  const usadas = m.mes === mes ? Number(m.fotos) || 0 : 0;
  return { ...m, mes, fotos: Math.max(0, usadas + n), total };
}

// Texto para el dueño: "Te queda 1 foto en tu prueba", "Este mes te quedan 3 fotos"
export function textoCupo(c: Cupo) {
  const fotos = c.disponibles === 1 ? "1 foto" : `${c.disponibles} fotos`;
  if (c.tipo === "prueba") return `En tu prueba gratis ${c.disponibles === c.limite ? "tienes" : c.disponibles === 1 ? "te queda" : "te quedan"} ${fotos}`;
  return `Este mes te ${c.disponibles === 1 ? "queda" : "quedan"} ${fotos}`;
}
export function textoSinCupo(c: Cupo) {
  if (c.tipo === "prueba") return `Ya usaste las ${FOTOS_PRUEBA} fotos de tu prueba gratis. Con tu plan tienes ${FOTOS_POR_MES} fotos al mes.`;
  if (c.tipo === "mes") return `Ya usaste tus ${FOTOS_POR_MES} fotos de este mes. El día 1 se renuevan.`;
  return "Cargar el menú con foto está incluido en tu plan. Renueva tu plan para usarlo.";
}
export const MAX_PRODUCTOS = 150;
const MAX_CATEGORIAS = 30;

const texto = (x: unknown, max: number) => String(x ?? "").replace(/\s+/g, " ").trim().slice(0, max);
// "$1,250", "28.50", "28,50" o 45 → número; lo que no se entienda → null
export function leerPrecio(x: unknown): number | null {
  if (typeof x === "number") return Number.isFinite(x) && x >= 0 ? Math.min(99999, Math.round(x * 100) / 100) : null;
  let t = String(x ?? "").replace(/[^0-9.,]/g, "");
  if (!t) return null;
  t = /,\d{1,2}$/.test(t) && !t.includes(".") ? t.replace(",", ".") : t.replace(/,/g, "");
  const n = parseFloat(t);
  return Number.isFinite(n) && n >= 0 ? Math.min(99999, Math.round(n * 100) / 100) : null;
}

// Acepta lo que venga (de Claude o del celular) y regresa siempre algo válido y acotado
export function limpiarMenuLeido(raw: unknown): MenuLeido {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const categorias: CategoriaLeida[] = [];
  let total = 0;
  for (const c of (Array.isArray(o.categorias) ? o.categorias : []).slice(0, MAX_CATEGORIAS)) {
    const cc = (c && typeof c === "object" ? c : {}) as Record<string, unknown>;
    const productos: ProductoLeido[] = [];
    for (const p of Array.isArray(cc.productos) ? cc.productos : []) {
      if (total >= MAX_PRODUCTOS) break;
      const pp = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
      const nombre = texto(pp.nombre, 120);
      if (!nombre) continue;
      const vistos = new Set<string>();
      const tamanos = (Array.isArray(pp.tamanos) ? pp.tamanos : []).map((t) => {
        const tt = (t && typeof t === "object" ? t : {}) as Record<string, unknown>;
        return { nombre: texto(tt.nombre, 40), precio: leerPrecio(tt.precio) };
      }).filter((t): t is TamanoLeido => {
        const l = t.nombre.toLowerCase();
        if (!t.nombre || t.precio === null || vistos.has(l)) return false;
        vistos.add(l);
        return true;
      }).slice(0, 12);
      productos.push({
        nombre,
        precio: tamanos.length >= 2 ? Math.min(...tamanos.map((t) => t.precio)) : leerPrecio(pp.precio),
        descripcion: texto(pp.descripcion, 400),
        tamanos: tamanos.length >= 2 ? tamanos : [],
        duda: texto(pp.duda, 160),
      });
      total++;
    }
    if (productos.length) categorias.push({ nombre: texto(cc.nombre, 60), productos });
  }
  return { categorias, aviso: texto(o.aviso, 300) };
}

export const contarProductos = (m: MenuLeido) => m.categorias.reduce((s, c) => s + c.productos.length, 0);

// Tamaños → opciones del platillo: el precio base es el más barato y cada tamaño suma la diferencia
export function opcionesDeTamanos(p: ProductoLeido): GrupoOpciones[] {
  if (p.tamanos.length < 2) return [];
  const base = Math.min(...p.tamanos.map((t) => t.precio));
  return [{
    nombre: "Tamaño", tipo: "una", obligatorio: true, max: 1,
    opciones: p.tamanos.map((t) => ({ nombre: t.nombre, precio: Math.round((t.precio - base) * 100) / 100 })),
  }];
}

// Lo que se le pide a Claude que regrese. Sin límites numéricos: la API no los acepta en el esquema; se acotan arriba.
export const ESQUEMA_MENU = {
  type: "object",
  additionalProperties: false,
  required: ["aviso", "categorias"],
  properties: {
    aviso: {
      type: "string",
      description: "Vacío si todo bien. Si la foto no es un menú o casi no se lee, explícalo en una frase corta para el dueño.",
    },
    categorias: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["nombre", "productos"],
        properties: {
          nombre: { type: "string", description: "Nombre de la sección tal como viene (Tacos, Bebidas…). Vacío si el menú no tiene secciones." },
          productos: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["nombre", "precio", "descripcion", "tamanos", "duda"],
              properties: {
                nombre: { type: "string" },
                precio: { anyOf: [{ type: "number" }, { type: "null" }], description: "Precio en pesos. null si no viene o no se lee." },
                descripcion: { type: "string", description: "Lo que dice el menú debajo del nombre (ingredientes, tamaño). Vacío si no hay." },
                tamanos: {
                  type: "array",
                  description: "Solo si el mismo producto tiene varios precios por tamaño o presentación (Chico/Grande, Orden/Media orden). Si no, vacío.",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: ["nombre", "precio"],
                    properties: { nombre: { type: "string" }, precio: { type: "number" } },
                  },
                },
                duda: { type: "string", description: "Vacío si se leyó claro. Si no, una frase corta de qué revisar, ej. «No se lee bien el precio»." },
              },
            },
          },
        },
      },
    },
  },
} as const;
