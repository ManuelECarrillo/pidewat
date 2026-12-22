import Link from "next/link";
import { estadoNegocio } from "@/lib/estado";
import { cupoFotos } from "@/lib/menuFoto";
import { requiereDueno } from "@/lib/sesion";
import type { NegocioMenu } from "@/lib/tipos";
import CargarConFoto from "./CargarConFoto";

export const metadata = { title: "Cargar menú con foto" };
// Leer varias fotos puede tardar más de lo normal
export const maxDuration = 120;

export default async function MenuConFoto() {
  const { sb, user, negocio } = await requiereDueno();
  const { count } = await sb.from("products").select("id", { count: "exact", head: true }).eq("business_id", negocio.id);
  const { owner_id: _o, owner_email: _e, mp_preapproval_id: _m, notes: _n, precio_mensual: _p, created_at: _c, plan: _pl, trial_ends_at: _t, paid_until: _pu, paused: _pa, ...publico } = negocio;

  return (
    <div className="stack" style={{ maxWidth: 720 }}>
      <div className="row" style={{ alignItems: "center", gap: 10 }}>
        <Link href="/panel/menu" className="btn btn-sm" aria-label="Volver a Mi menú">←</Link>
        <h1 style={{ fontSize: "1.35rem", margin: 0 }}>Carga tu menú con una foto</h1>
      </div>
      {process.env.ANTHROPIC_API_KEY ? (
        <CargarConFoto negocio={publico as NegocioMenu} productosActuales={count || 0} cupo={cupoFotos(user.app_metadata?.menu_foto, estadoNegocio(negocio).clave)} />
      ) : (
        <div className="alerta">Esta función estará lista muy pronto. Mientras, puedes <Link href="/panel/menu#agregar"><strong>agregar tus platillos a mano</strong></Link>.</div>
      )}
    </div>
  );
}
