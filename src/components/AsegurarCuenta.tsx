"use client";

import { cambiarClave } from "@/app/panel/acciones";
import { Acordeon, Desplegable } from "./Acordeon";
import AvisoCorreo from "./AvisoCorreo";
import ClaveInput from "./ClaveInput";
import FormSeccion from "./FormSeccion";

// Lo que falta para no perder la cuenta, en renglones que se abren al tocarlos.
// Solo sale en Inicio y nunca antes de lo principal.
export default function AsegurarCuenta({ clave, correo }: { clave: "elegir" | "cambiar" | null; correo: string | null }) {
  if (!clave && !correo) return null;
  return (
    <Acordeon>
      <section className="card asegurar" aria-labelledby="asegurar-titulo">
        <h2 id="asegurar-titulo">Asegura tu cuenta</h2>
        {clave && (
          <Desplegable id="elegir-clave" className="renglon" titulo={<>
            {clave === "elegir" ? "Elige tu contraseña" : "Cambia tu contraseña"}
            <span className="small muted">{clave === "elegir" ? "Para volver a entrar desde cualquier celular" : "Pon una que solo tú sepas"}</span>
          </>}>
            <FormSeccion accion={cambiarClave} boton="Guardar contraseña"><ClaveInput /></FormSeccion>
          </Desplegable>
        )}
        {correo && (
          <Desplegable id="confirmar-correo" className="renglon" titulo={<>
            Confirma tu correo
            <span className="small muted" style={{ overflowWrap: "anywhere" }}>{correo}</span>
          </>}>
            <AvisoCorreo correo={correo} />
          </Desplegable>
        )}
      </section>
    </Acordeon>
  );
}
