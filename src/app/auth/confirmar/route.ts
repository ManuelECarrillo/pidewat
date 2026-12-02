import { NextResponse, type NextRequest } from "next/server";
import { randomBytes } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { supabaseServidor } from "@/lib/supabase/servidor";

// Destino de los enlaces de correo (confirmar cuenta, recuperar contraseña, cambio de correo).
// verifyOtp deja la sesión en cookies y manda a cada quien a su siguiente paso.
const TIPOS = new Set(["signup", "magiclink", "recovery", "email_change"]);

export async function GET(req: NextRequest) {
  const token_hash = req.nextUrl.searchParams.get("token_hash") || "";
  const type = req.nextUrl.searchParams.get("type") || "";
  const ir = (ruta: string) => NextResponse.redirect(new URL(ruta, req.nextUrl.origin));
  if (!token_hash || !TIPOS.has(type)) return ir("/entrar?error=enlace");
  const sb = await supabaseServidor();
  // ¿Este navegador ya tenía abierta la cuenta? (quien se registró aquí mismo)
  const { data: antes } = await sb.auth.getUser();
  const { data, error } = await sb.auth.verifyOtp({ token_hash, type: type as "signup" | "magiclink" | "recovery" | "email_change" });
  if (error) return ir(type === "recovery" ? "/recuperar?error=enlace" : "/entrar?error=enlace");
  // Tocar cualquier enlace que mandamos a su correo prueba que el correo es suyo: quita el aviso de confirmarlo
  const confirmaCorreo = Boolean(data.user?.user_metadata?.correo_pendiente);
  if (confirmaCorreo) await sb.auth.updateUser({ data: { correo_pendiente: false } });
  // Si confirma desde un navegador que no tenía la sesión, puede que otra persona haya registrado este correo con
  // su propia contraseña. El dueño real del correo se queda con la cuenta: se anula esa contraseña, se cierran las
  // demás sesiones y él elige la suya.
  if (confirmaCorreo && type !== "recovery" && data.user && antes.user?.id !== data.user.id) {
    try {
      await supabaseAdmin().auth.admin.updateUserById(data.user.id, { password: randomBytes(24).toString("base64url") });
      await sb.auth.signOut({ scope: "others" });
      return ir("/nueva-clave?motivo=correo");
    } catch (e) { console.error("confirmar", (e as Error).message); }
  }
  if (type === "recovery") return ir("/nueva-clave");
  if (type === "email_change") return ir("/admin?correo=ok");
  // Confirmó su correo después de registrarse, o entró con el enlace de acceso que le mandamos desde el admin
  return ir(confirmaCorreo ? "/panel?correo=ok" : "/panel?bienvenida=1");
}
