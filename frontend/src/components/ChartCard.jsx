import Skeleton from './Skeleton';
import ErrorState from './ErrorState';
import EmptyState from './EmptyState';

// Marco para una gráfica: título y sus estados de carga, error y vacío
export default function ChartCard({ titulo, descripcion, cargando, error, onReintentar, vacio, children }) {
  return (
    <section className="panel chart-card">
      <header className="panel__encabezado">
        <h2>{titulo}</h2>
        {descripcion && <p className="panel__descripcion">{descripcion}</p>}
      </header>
      {cargando && <Skeleton alto="260px" />}
      {!cargando && error && <ErrorState error={error} onReintentar={onReintentar} />}
      {!cargando && !error && vacio && <EmptyState mensaje="Todavía no hay datos para esta gráfica." />}
      {!cargando && !error && !vacio && children}
    </section>
  );
}
