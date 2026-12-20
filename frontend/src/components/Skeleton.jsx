// Caja gris animada que ocupa el lugar del contenido mientras carga
export default function Skeleton({ alto = '1rem', ancho = '100%' }) {
  return <span className="skeleton" style={{ height: alto, width: ancho }} aria-hidden="true" />;
}
