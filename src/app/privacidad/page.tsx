import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Aviso de privacidad", description: "Cómo usa Pidewat los datos que nos compartes." };

export default function Privacidad() {
  const wa = process.env.NEXT_PUBLIC_PIDEWAT_WHATSAPP;
  return (
    <main className="wrap" style={{ maxWidth: 680, padding: "28px 16px 56px" }}>
      <Link href="/" className="marca">Pide<b>wat</b></Link>
      <h1 style={{ fontSize: "1.6rem", marginTop: 18 }}>Aviso de privacidad</h1>
      <p className="muted small">Última actualización: 18 de diciembre de 2026</p>
      <h2 style={{ fontSize: "1.1rem" }}>Qué datos pedimos</h2>
      <p>Cuando pides una prueba: nombre de tu negocio, tu nombre, tu WhatsApp y, si quieres, el tipo de negocio y la ciudad. Cuando usas Pidewat: tu correo para entrar al panel y la información de tu menú.</p>
      <h2 style={{ fontSize: "1.1rem" }}>Para qué los usamos</h2>
      <p>Para atender tu solicitud, configurar tu menú, darte soporte, medir el uso como explicamos abajo y cobrar tu plan si decides contratarlo. No vendemos ni rentamos tus datos.</p>
      <h2 style={{ fontSize: "1.1rem" }}>Tus clientes</h2>
      <p>Cuando un cliente elige WhatsApp, el mensaje se abre para que lo envíe. Para las estadísticas registramos los platillos, cantidades y total. Si el pedido tiene número o se gestiona desde el panel, se pueden conservar también nombre, mesa, notas y estado para prepararlo y dar seguimiento. En el dispositivo del cliente se recuerdan el carrito, nombre y dirección cuando se capturan.</p>
      <h2 style={{ fontSize: "1.1rem" }}>Medición de la página</h2>
      <p>Contamos visitas y clics de esta página sin cookies y sin identificarte, para saber qué partes sirven.</p>
      <p>Solo si aceptas las cookies de anuncios usamos el píxel de Meta en la portada y la demo. Al crear un negocio o solicitar una demostración podemos enviar a Meta la conversión, dirección IP, navegador, identificador de clic y versiones de tu correo y WhatsApp transformadas con una función hash para comparar coincidencias. Si cierras el aviso o rechazas, la app funciona igual y no enviamos esos eventos a Meta. Conservamos métricas propias de uso y campaña. Puedes cambiar tu decisión al final de esta página.</p>
      <h2 style={{ fontSize: "1.1rem" }}>Tus derechos</h2>
      <p>Puedes pedirnos ver, corregir o borrar tus datos, o dejar de recibir mensajes, escribiéndonos{wa ? <> por <a href={`https://wa.me/${wa}`}>WhatsApp</a></> : ""}.</p>
      <p>Responsable: Eduardo Carrillo Arévalo. Correo de contacto: <a href="mailto:pidewat.soporte@gmail.com">pidewat.soporte@gmail.com</a>.</p>
    </main>
  );
}
