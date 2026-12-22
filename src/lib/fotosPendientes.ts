// Fotos elegidas en Inicio que todavía no llegan a «Cargar mi menú con una foto».
// Viven solo en la memoria de esta pestaña: se pasan de una pantalla a la otra y se olvidan.
let pendientes: File[] = [];

export const dejarFotos = (fotos: File[]) => { pendientes = fotos; };
export const tomarFotos = () => { const f = pendientes; pendientes = []; return f; };
