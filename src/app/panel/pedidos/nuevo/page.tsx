import Link from "next/link";
import Menu from "@/components/Menu";
import { siteUrl } from "@/lib/formato";
import { tintaContraste } from "@/lib/contraste";
import { requiereDueno } from "@/lib/sesion";
import type { Categoria, Producto } from "@/lib/tipos";

export const metadata = { title: "Tomar pedido" };

// El dueño anota el pedido de un cliente en persona o por teléfono, con el mismo menú, extras y total.
export default async function TomarPedido() {
  const { sb, negocio } = await requiereDueno();
  const [{ data: categorias }, { data: productos }] = await Promise.all([
    sb.from("categories").select("*").eq("business_id", negocio.id).order("position").order("name"),
    sb.from("products").select("*").eq("business_id", negocio.id).order("position").order("name"),
  ]);
  const link = `${siteUrl().replace(/^https?:\/\//, "")}/${negocio.slug}`;
  return (
    <div className="tomar-pedido-pagina" style={{ ["--c" as string]: negocio.color, ["--c-ink" as string]: tintaContraste(negocio.color) }}>
      <div className="row between wrap-flex" style={{ marginBottom: 4 }}>
        <h1 style={{ fontSize: "1.5rem", margin: 0 }}>Tomar pedido</h1>
        <Link href="/panel/pedidos" className="btn btn-sm">Volver a pedidos</Link>
      </div>
      <p className="small muted" style={{ marginTop: 0 }}>Toca lo que pide tu cliente y al final «Registrar pedido».</p>
      {productos?.length ? (
        <div className="menu-publico menu-mostrador">
          <Menu negocio={negocio} categorias={(categorias || []) as Categoria[]} productos={(productos || []) as Producto[]} link={link} mostrador />
        </div>
      ) : (
        <div className="alerta">Tu menú está vacío. <Link href="/panel/menu"><strong>Agrega tus platillos</strong></Link> para poder tomar pedidos.</div>
      )}
    </div>
  );
}
