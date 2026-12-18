import Link from "next/link";
import BotonEnviar from "./BotonEnviar";
import FormularioConAviso from "./FormularioConAviso";
import { guardarProducto } from "@/app/panel/acciones";

export function AltaRapida() {
  return (
    <FormularioConAviso accion={guardarProducto} className="alta-rapida" exito="Platillo agregado.">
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

export default function OnboardingPanel({ horario }: { horario: boolean }) {
  return (
    <section className="inicio-menu card">
      <div className="inicio-cabecera">
        <div className="paso">Primeros pasos</div>
        <h2>Agrega tu primer platillo</h2>
        <p>Con el nombre y el precio ya aparece en tu menú. Puedes agregar fotos y extras después.</p>
      </div>
      <div className="inicio-alta">
        <AltaRapida />
        {process.env.ANTHROPIC_API_KEY && <Link className="btn btn-block" href="/panel/menu/foto">Importar menú desde una foto</Link>}
        <Link href="/panel/menu#agregar">Agregar con foto, tamaños o extras →</Link>
      </div>
      <div className="inicio-siguiente">
        <Link href="/panel/negocio"><b>{horario ? "✓" : "2"}</b>Revisar WhatsApp y horario <span>→</span></Link>
        <p><b>3</b>Ver tu menú y compartir el QR</p>
      </div>
    </section>
  );
}
