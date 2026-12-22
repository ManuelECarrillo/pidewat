import Link from "next/link";
import BotonEnviar from "./BotonEnviar";
import EntradaFoto from "./EntradaFoto";
import FormularioConAviso from "./FormularioConAviso";
import { guardarProducto } from "@/app/panel/acciones";
import { FOTOS_PRUEBA, textoCupo, textoSinCupo, type Cupo } from "@/lib/menuFoto";

function AltaRapida() {
  return (
    <FormularioConAviso accion={guardarProducto} className="alta-rapida" exito="Platillo agregado. Ya se puede pedir.">
      <label className="f">Nombre del platillo
        <input className="i" name="name" required pattern=".*\S.*" maxLength={120} placeholder="Ej. Taco de asada" />
      </label>
      <label className="f">Precio (MXN)
        <input className="i" name="price" inputMode="decimal" required pattern="[0-9]{1,6}([.,][0-9]{1,2})?" title="Escribe el precio en pesos, por ejemplo 28 o 28.50" placeholder="25" />
      </label>
      <BotonEnviar>Guardar platillo</BotonEnviar>
    </FormularioConAviso>
  );
}

// Primera entrada, con el menú vacío: lo primero es tomarle foto al menú. Escribirlo a mano queda como segunda opción.
// `cupo` = null cuando la lectura de fotos no está disponible.
export default function OnboardingPanel({ cupo, bienvenida }: { cupo: Cupo | null; bienvenida: boolean }) {
  const foto = Boolean(cupo?.disponibles);
  return (
    <section className="inicio-menu card">
      <div className="inicio-cabecera">
        {bienvenida && <div className="paso">Tu cuenta está lista</div>}
        <h2>{foto ? "Tómale foto a tu menú" : "Agrega tu primer platillo"}</h2>
        <p>{foto
          ? "Nosotros lo escribimos por ti, con platillos y precios. Lo revisas antes de publicarlo."
          : "Con el nombre y el precio ya aparece en tu menú. Lo demás lo agregas después."}</p>
        {foto && <EntradaFoto />}
        {foto && <p className="inicio-tip">Sirve impreso, en pizarrón o escrito en una hoja. {cupo!.tipo === "prueba" && FOTOS_PRUEBA === 1 ? "Tu prueba incluye 1 foto: que salga completo y con buena luz." : `${textoCupo(cupo!)}.`}</p>}
      </div>
      {foto ? (
        <details className="nuevo">
          <summary>Prefiero escribirlo a mano</summary>
          <AltaRapida />
        </details>
      ) : (
        <div className="inicio-alta">
          <AltaRapida />
          {cupo && <p className="small muted" style={{ margin: 0 }}>{textoSinCupo(cupo)}</p>}
        </div>
      )}
      <div className="inicio-siguiente">
        <p>Después: <Link href="/panel/negocio#horario">pones tu horario</Link> y compartes tu link y tu QR.</p>
      </div>
    </section>
  );
}
