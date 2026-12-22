import Link from "next/link";
import Avisos from "@/components/Avisos";
import NavPanel from "@/components/NavPanel";
import { esAdmin, negocioActual, usuarioActual } from "@/lib/sesion";

export const dynamic = "force-dynamic";
export const metadata = { title: "Mi panel" };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user } = await usuarioActual();
  const [admin, negocio] = user ? await Promise.all([esAdmin(), negocioActual()]) : [false, null];
  return (
    <div className="panel-app">
      <header className="top">
        <div className="wrap-ancho">
          <Link href="/panel" className="marca">Pide<b>wat</b></Link>
          <div className="grow" />
          <NavPanel />
          {admin && <Link href="/admin" className="btn btn-sm">Admin</Link>}
          {negocio && <a href={`/${negocio.slug}?desde=panel`} className="btn btn-sm">Ver mi menú</a>}
        </div>
      </header>
      <main className="wrap-ancho panel-main" style={{ padding: "18px 16px 48px" }}>{children}</main>
      <Avisos />
    </div>
  );
}
