// Se ve al instante al cambiar de sección, mientras llega la información.
export default function Cargando() {
  return (
    <div className="cargando" role="status" aria-label="Cargando">
      <i style={{ width: "46%", height: 30 }} /><i style={{ height: 150 }} /><i style={{ height: 96 }} /><i style={{ height: 96 }} />
    </div>
  );
}
