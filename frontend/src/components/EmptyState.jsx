export default function EmptyState({ mensaje = 'No hay datos para mostrar.' }) {
  return (
    <div className="estado estado--vacio">
      <p className="estado__mensaje">{mensaje}</p>
    </div>
  );
}
