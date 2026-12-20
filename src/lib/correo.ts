import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { siteUrl } from "./formato";

// Correo saliente por SMTP (Gmail con contraseña de aplicación, Brevo o Resend: todos dan SMTP).
// Variables en Vercel: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM. Sin ellas, correoActivo() = false
// y el registro entra directo sin verificar (como antes), para no romper nada mientras se configura.
export const correoActivo = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

let transporte: Transporter | null = null;
function smtp() {
  if (!transporte) {
    const port = Number(process.env.SMTP_PORT || 465);
    transporte = nodemailer.createTransport({
      host: process.env.SMTP_HOST, port, secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporte;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function plantilla(titulo: string, texto: string, boton: string, url: string) {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#f6f3ee;font-family:Arial,Helvetica,sans-serif;color:#1d1b19">
<div style="max-width:480px;margin:0 auto;padding:28px 20px">
<p style="font-size:22px;font-weight:bold;margin:0 0 18px">Pide<span style="color:#1f8a4c">wat</span></p>
<div style="background:#fff;border-radius:16px;padding:24px">
<h1 style="font-size:20px;margin:0 0 10px">${esc(titulo)}</h1>
<p style="font-size:15px;line-height:1.5;margin:0 0 20px">${esc(texto)}</p>
<a href="${url}" style="display:inline-block;background:#1f8a4c;color:#fff;text-decoration:none;font-weight:bold;padding:14px 22px;border-radius:12px">${esc(boton)}</a>
<p style="font-size:12px;color:#6b665f;margin:20px 0 0">Si no fuiste tú, ignora este correo. El enlace vence en 1 hora.</p>
</div></div></body></html>`;
}

async function enviar(para: string, asunto: string, html: string, texto: string) {
  await smtp().sendMail({ from: process.env.SMTP_FROM || `Pidewat <${process.env.SMTP_USER}>`, to: para, subject: asunto, html, text: texto });
}

// El enlace apunta a NUESTRA ruta /auth/confirmar con el token_hash (no al dominio de Supabase), así no
// depende de la lista de redirecciones de Supabase y la sesión queda en nuestras cookies.
export const enlaceAuth = (tokenHash: string, tipo: "signup" | "magiclink" | "recovery" | "email_change", base = siteUrl()) =>
  `${base}/auth/confirmar?token_hash=${encodeURIComponent(tokenHash)}&type=${tipo}`;

export function correoConfirmar(para: string, negocio: string, url: string) {
  return enviar(para, "Confirma tu correo de Pidewat",
    plantilla("Confirma tu correo", `Tu menú de ${negocio} ya está creado y tus 14 días gratis empezaron. Toca el botón para confirmar tu correo y entrar a tu panel; ahí eliges tu contraseña si aún no la tienes.`, "Confirmar mi correo", url),
    `Confirma tu correo de Pidewat: ${url}`);
}

export function correoRecuperar(para: string, url: string) {
  return enviar(para, "Cambia tu contraseña de Pidewat",
    plantilla("Cambia tu contraseña", "Pediste cambiar tu contraseña. Toca el botón y escribe una nueva.", "Poner contraseña nueva", url),
    `Cambia tu contraseña de Pidewat: ${url}`);
}

// Alta desde el admin o «no puedo entrar»: enlace de un solo uso que deja al dueño en su panel, donde elige su contraseña.
export function correoAcceso(para: string, negocio: string, url: string) {
  return enviar(para, `Entra a tu panel de ${negocio} en Pidewat`,
    plantilla("Tu panel de Pidewat está listo", `Toca el botón para entrar al panel de ${negocio}. Ahí eliges tu contraseña y configuras tu menú. El botón sirve una sola vez.`, "Entrar a mi panel", url),
    `Entra a tu panel de Pidewat (sirve una sola vez y vence en 1 hora): ${url}`);
}

// Aviso interno para Eduardo cada vez que entra un negocio nuevo, para darle seguimiento el mismo día.
// Va a AVISO_ALTAS_PARA (o, si no existe, a la misma cuenta que manda los correos). Nunca frena el alta.
export async function avisarAlta(datos: { tipo: "prueba" | "demo"; negocio: string; giro: string; whatsapp: string; utm: Record<string, string> }) {
  const para = process.env.AVISO_ALTAS_PARA || process.env.SMTP_USER;
  if (!correoActivo() || !para) return;
  const que = datos.tipo === "prueba" ? "empezó su prueba gratis (Esencial)" : "pidió demostración (Restaurante)";
  const origenTxt = datos.utm.utm_campaign ? `${datos.utm.utm_source || "?"} / ${datos.utm.utm_campaign}${datos.utm.utm_content ? ` / ${datos.utm.utm_content}` : ""}` : datos.utm.fbclid ? "anuncio de Meta (sin UTM)" : "directo u orgánico";
  const lineas = [`${datos.negocio} ${que}.`, `Giro: ${datos.giro || "sin dato"}`, `WhatsApp: ${datos.whatsapp}`, `Llegó por: ${origenTxt}`];
  const texto = lineas.join("\n");
  const html = `<!doctype html><html lang="es"><body style="font-family:Arial,Helvetica,sans-serif;color:#1d1b19">${lineas.map((l) => `<p style="margin:0 0 8px">${esc(l)}</p>`).join("")}</body></html>`;
  try { await enviar(para, `Pidewat: alta nueva · ${datos.negocio}`, html, texto); } catch (e) { console.error("aviso alta", e instanceof Error ? e.message : e); }
}
