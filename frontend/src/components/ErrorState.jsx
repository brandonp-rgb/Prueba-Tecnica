export default function ErrorState({ titulo = 'No se pudieron cargar los datos', error, onReintentar }) {
  return (
    <div className="estado estado--error" role="alert">
      <p className="estado__titulo">{titulo}</p>
      {error?.message && <p className="estado__mensaje">{error.message}</p>}
      {onReintentar && (
        <button type="button" className="boton boton--secundario" onClick={onReintentar}>
          Reintentar
        </button>
      )}
    </div>
  );
}
