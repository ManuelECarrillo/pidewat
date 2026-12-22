# Pidewat · Motion Sites 2.2

La portada sirve a quien administra el negocio. La acción principal lleva a /empezar?plan=esencial. No se envía ningún pedido desde esta página.

Versión del 22 de diciembre de 2026, sobre main 8c3133c. Se mantuvieron el alta de 3 datos, la oferta, los enlaces, los eventos de medición, el MP4 y las rutas del menú y de la app.

## Diseño

La idea es una transformación que la persona mueve con el dedo. Continúa el anuncio «Pedido confuso».

| Sección | Qué se puede tocar | Qué demuestra |
|---|---|---|
| Portada | Deslizador de «5 mensajes» a «1 WhatsApp» | Los mensajes sueltos se vuelven un pedido completo con total |
| Demo | Menú de ejemplo | El WhatsApp del negocio se escribe con cada toque, con la función de pedido de la app |
| Cómo funciona | Deslizador de papel a menú digital, QR y comanda | La foto del menú, el enlace y la preparación por platillo |
| Precio | Deslizador de pedidos al mes | Cuánto sale la cuota por pedido |

- `useDeslizador.ts` mueve una sola variable CSS. Arrastrar no vuelve a dibujar React. Cada deslizador se mueve solo una vez y se detiene en cuanto la persona lo toca.
- Los deslizadores son `input type="range"`: funcionan con teclado y lector de pantalla.
- Con «reducir movimiento» o ahorro de datos, todo aparece en su estado final y sin animaciones (`html[data-quieto]`). Sin JavaScript la portada muestra el pedido terminado.
- Los toques en portada, papel y costo se registran como `demo_interaccion` con ese detalle. El embudo del administrador no los cuenta como uso del demo.
- No se añadieron librerías de animación.

Las fotos representan productos del negocio ficticio de la demo. Se sirven archivos WebP locales, con miniaturas para la lista y la versión grande al abrir cada platillo.

| Material de muestra | Fuente de la foto en Pexels |
|---|---|
| Clásica | [Foto 1639557](https://images.pexels.com/photos/1639557/pexels-photo-1639557.jpeg) |
| BBQ | [Foto 12325079](https://www.pexels.com/photo/cheeseburger-with-fries-12325079/) |
| Hot dog | [Foto 41076389](https://www.pexels.com/photo/delicious-hot-dog-with-mustard-and-ketchup-41076389/) |
| Papas | [Foto 2271110](https://www.pexels.com/photo/fries-on-brown-table-2271110/) |
| Refresco | [Foto 20045266](https://www.pexels.com/photo/cola-with-ice-in-glass-20045266/) |

## Referencias y criterios

- [7UP](https://www.7up.com/en) permite explorar sabores. Aquí una selección cambia el plato, los datos del pedido y el total que se lleva a la ficha.
- [Linear](https://linear.app/) organiza la explicación del trabajo en etapas. En la demo cada paso sigue la acción de la persona.
- [Owner](https://www.owner.com/online-ordering) presenta pedidos online desde la perspectiva del negocio. En Pidewat se mantuvo el alta del dueño separada de la simulación de su cliente.
- [Apple](https://www.apple.com/airpods-pro/) da acceso a momentos destacados. En este caso se revisó el video original de 73.6 segundos y se añadieron saltos a 0, 18, 27, 34, 43 y 50 segundos.

Se descartó montar el video automáticamente bajo el título por el coste del MP4. Tampoco se añadió un modelo WebGL de menú. La disposición con planos CSS permite operar los botones y conservar texto seleccionable.

## Antes de cualquier despliegue autorizado

- Compilar para el entorno correcto con NEXT_PUBLIC_SITE_URL para que el QR y los metadatos apunten al dominio de destino. No distribuir la compilación local.
- Ensayar con dispositivos reales, consentimiento, registro y primer pedido en un entorno de pruebas. El evento de medición se simuló durante la revisión visual.
- Verificar precio, plazo, textos y marca con la persona responsable. Las imágenes de muestra corresponden a una tienda ficticia.
