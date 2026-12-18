import type { Categoria, Negocio, Producto } from "./tipos";

// Negocio de demostración (inventado) para enseñar Pidewat sin base de datos: /demo
const B = "demo";

export const negocioDemo: Negocio = {
  id: B,
  slug: "demo",
  name: "Burger Norte",
  whatsapp: process.env.NEXT_PUBLIC_PIDEWAT_WHATSAPP || "5216180000000",
  description: "Hamburguesas al carbón, hot dogs y papas hechas al momento.",
  address: "Av. Juárez 123, Centro",
  hours: "Mar a Dom 18:00 a 23:30",
  horario: null, // la demo siempre recibe pedidos, para enseñarla a cualquier hora
  logo_url: null,
  cover_url: null,
  color: "#d9480f",
  mode: "menu",
  accepts_table: true,
  accepts_pickup: true,
  accepts_delivery: true,
  delivery_fee: 25,
  delivery_note: "Solo zona Centro y colonias cercanas.",
  plan: "base",
  trial_ends_at: "2099-01-01T00:00:00Z",
  paid_until: null,
  paused: false,
};

const cats: [string, string][] = [
  ["hamburguesas", "Hamburguesas"],
  ["hotdogs", "Hot dogs"],
  ["papas", "Papas y extras"],
  ["bebidas", "Bebidas"],
];

export const categoriasDemo: Categoria[] = cats.map(([id, name], i) => ({ id, business_id: B, name, position: i }));

const p = (category_id: string, name: string, price: number, description: string | null = null, available = true, ingredientes: string[] = []): Omit<Producto, "position" | "id"> => ({
  business_id: B, category_id, name, price, description, image_url: null, available, ingredientes,
});

// Para enseñar tamaños y extras (plan Esencial)
const conOpciones = (x: Omit<Producto, "position" | "id">, opciones: unknown) => ({ ...x, opciones });
const extrasBurger = [
  { nombre: "Carne", tipo: "una", obligatorio: true, opciones: [{ nombre: "Sencilla", precio: 0 }, { nombre: "Doble", precio: 30 }] },
  { nombre: "Extras", tipo: "varias", obligatorio: false, max: 3, opciones: [{ nombre: "Queso extra", precio: 10 }, { nombre: "Tocino", precio: 15 }, { nombre: "Piña", precio: 10 }] },
];
const extrasDogo = [{ nombre: "Extras", tipo: "varias", obligatorio: false, max: 2, opciones: [{ nombre: "Queso derretido", precio: 10 }, { nombre: "Tocino", precio: 10 }] }];

const lista = [
  conOpciones(p("hamburguesas", "Hamburguesa clásica", 95, "Carne al carbón, queso americano, lechuga y jitomate.", true, ["Cebolla", "Jitomate", "Lechuga", "Chiles"]), extrasBurger),
  conOpciones(p("hamburguesas", "Hamburguesa BBQ", 115, "Con tocino, aros de cebolla y salsa BBQ.", true, ["Cebolla", "Pepinillos"]), extrasBurger),
  conOpciones(p("hamburguesas", "Hamburguesa hawaiana", 110, "Con piña asada y jamón.", true, ["Cebolla", "Jitomate"]), extrasBurger),
  p("hamburguesas", "Hamburguesa de pollo", 105, "Pechuga empanizada y aderezo de chipotle."),
  conOpciones(p("hotdogs", "Hot dog jumbo", 45, "Salchicha jumbo envuelta en tocino.", true, ["Cebolla", "Jitomate", "Chiles", "Mostaza"]), extrasDogo),
  conOpciones(p("hotdogs", "Hot dog sencillo", 35, null, true, ["Cebolla", "Jitomate", "Mostaza"]), extrasDogo),
  p("hotdogs", "Hot dog de salchicha de pavo", 40, null, false),
  conOpciones(p("papas", "Papas a la francesa", 45, "Con sal y catsup.", true), [
    { nombre: "Tamaño", tipo: "una", obligatorio: true, opciones: [{ nombre: "Medianas", precio: 0 }, { nombre: "Grandes", precio: 15 }] },
  ]),
  p("papas", "Papas gajo con queso", 70),
  p("papas", "Aros de cebolla", 60),
  conOpciones(p("bebidas", "Refresco 600 ml", 25, null), [
    { nombre: "Sabor", tipo: "una", obligatorio: true, opciones: [{ nombre: "Cola", precio: 0 }, { nombre: "Naranja", precio: 0 }, { nombre: "Manzana", precio: 0 }] },
  ]),
  p("bebidas", "Agua de horchata 1 L", 35),
  p("bebidas", "Malteada de vainilla", 55),
];

export const productosDemo: Producto[] = lista.map((x, i) => ({ ...x, id: `d${i}`, position: i }));
