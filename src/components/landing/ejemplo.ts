import { mensajePedido, totalPedido } from "@/lib/whatsapp";

// La portada, el menú de papel y la demo comparten nombres, descripciones y precios.
export const CARTA = {
  clasica: { id: "clasica", nombre: "Hamburguesa clásica", desc: "Carne a la plancha, lechuga, jitomate y cebolla.", precio: 95 },
  hotdog: { id: "hotdog", nombre: "Hot dog jumbo", desc: "Salchicha jumbo con todo.", precio: 45 },
  papas: { id: "papas", nombre: "Papas a la francesa", desc: "Recién hechas.", precio: 40 },
};
export const PAPAS_GRANDES = 20;

// Lo que el cliente escribe en desorden y lo que llega cuando elige en el menú: es el mismo pedido.
export const SUELTOS = [
  { t: "Hola me das 2 hamburguesas", h: "1:02" },
  { t: "sin cebolla porfa", h: "1:03" },
  { t: "ah y unas papas grandes", h: "1:06" },
  { t: "¿cuánto sería?", h: "1:09" },
  { t: "paso por ellas, soy Mariana", h: "1:12" },
];

const lineas = [
  { nombre: CARTA.clasica.nombre, cantidad: 2, precio: CARTA.clasica.precio, nota: "Sencilla · Sin cebolla" },
  { nombre: CARTA.papas.nombre, cantidad: 1, precio: CARTA.papas.precio + PAPAS_GRANDES, nota: "Grandes" },
];
export const TOTAL_PORTADA = totalPedido(lineas);
export const MENSAJE_PORTADA = mensajePedido({
  negocio: "Burger Norte", modo: "menu", lineas, tipo: "recoger", nombreCliente: "Mariana", link: "pidewat.com/demo",
});
