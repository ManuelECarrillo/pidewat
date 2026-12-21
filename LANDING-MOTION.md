# Pidewat · Motion Sites 2.2

La portada sirve a quien administra el negocio. La acción principal lleva a /empezar?plan=esencial. El botón de video permite elegir uno de seis capítulos del archivo original. El recibo de la portada abre la ficha del ejemplo en la demo, que arma el texto con la función de pedido de la aplicación. No hay envío.

Se partió de fcd688f, comprobado con la revisión de main y el HTML público. Se mantuvieron el alta simplificada, la oferta, la condición de la foto, los enlaces, el origen de los eventos, el MP4 y las rutas del menú y la app. El diseño previo 85cdcb4 se consultó como referencia visual. La simulación de lectura muestra datos fijos de Burger Norte y nunca solicita cámara o archivos.

## Diseño

Se eligió un pedido editable frente a una secuencia automática de pantallas. La prueba visual consiste en cambiar la cantidad y observar el precio en el mensaje. El teléfono y la notificación se mueven en planos diferentes solo con ratón y movimiento permitido. La inspiración para los trazos es [Reelmark de Motion Sites](https://motionsites.ai/?prompt=reelmark-v2). Los trazos y el símbolo de cubiertos se hicieron para esta portada. La identidad global y el icono de la app siguen intactos.

Las fotos representan productos del negocio ficticio de la demo. Se sirven archivos WebP locales, con miniaturas para la lista y la versión grande al abrir cada platillo. Las capturas del menú son las originales comprimidas.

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
