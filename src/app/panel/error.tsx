"use client";

// Si algo falla al cargar una sección, el dueño ve qué hacer en vez de la pantalla de error en inglés.
export default function ErrorPanel({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="card stack" role="alert">
      <h1 style={{ fontSize: "1.3rem", margin: 0 }}>No pudimos cargar esta pantalla</h1>
      <p className="muted" style={{ marginBottom: 0 }}>Revisa tu conexión y vuelve a intentarlo. Tu menú y tus pedidos siguen guardados.</p>
      <button className="btn btn-p btn-block" onClick={reset}>Volver a intentar</button>
    </section>
  );
}
