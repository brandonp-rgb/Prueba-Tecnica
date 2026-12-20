import Skeleton from './Skeleton';

// Tarjeta con un número grande. Se reutiliza en el resumen y en el detalle.
export default function MetricCard({ titulo, valor, detalle, tono = 'neutro', cargando = false }) {
  return (
    <article className={`metric-card metric-card--${tono}`}>
      <h3 className="metric-card__titulo">{titulo}</h3>
      {cargando ? (
        <>
          <Skeleton alto="2rem" ancho="70%" />
          <Skeleton alto="0.9rem" ancho="50%" />
        </>
      ) : (
        <>
          <p className="metric-card__valor">{valor}</p>
          {detalle && <p className="metric-card__detalle">{detalle}</p>}
        </>
      )}
    </article>
  );
}
