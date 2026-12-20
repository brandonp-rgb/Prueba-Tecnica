import Skeleton from './Skeleton';
import EmptyState from './EmptyState';

// Tabla genérica: no sabe nada de créditos. Recibe qué columnas mostrar y las filas.
//
// columnas: [{ clave, titulo, ordenable?, alinear?, render?(fila) }]
// orden:    { campo, direccion: 'asc' | 'desc' }   (opcional)
// paginacion: { page, total_paginas, total }       (opcional)
export default function DataTable({
  columnas,
  filas = [],
  obtenerClave = (fila) => fila.id,
  cargando = false,
  actualizando = false,
  mensajeVacio,
  orden,
  onOrdenar,
  onFilaClick,
  paginacion,
  onCambiarPagina,
  obtenerClaseFila,
}) {
  const alOrdenar = (columna) => {
    if (!columna.ordenable || !onOrdenar) return;
    const mismaColumna = orden?.campo === columna.clave;
    onOrdenar({ campo: columna.clave, direccion: mismaColumna && orden.direccion === 'asc' ? 'desc' : 'asc' });
  };

  const indicadorOrden = (columna) => {
    if (orden?.campo !== columna.clave) return '↕';
    return orden.direccion === 'asc' ? '↑' : '↓';
  };

  const ariaSort = (columna) => {
    if (orden?.campo !== columna.clave) return 'none';
    return orden.direccion === 'asc' ? 'ascending' : 'descending';
  };

  return (
    <div className={`tabla ${actualizando ? 'tabla--actualizando' : ''}`}>
      <div className="tabla__scroll">
        <table>
          <thead>
            <tr>
              {columnas.map((columna) => (
                <th
                  key={columna.clave}
                  scope="col"
                  className={`alinear-${columna.alinear ?? 'izquierda'}`}
                  aria-sort={columna.ordenable ? ariaSort(columna) : undefined}
                >
                  {columna.ordenable && onOrdenar ? (
                    <button type="button" className="tabla__orden" onClick={() => alOrdenar(columna)}>
                      {columna.titulo} <span aria-hidden="true">{indicadorOrden(columna)}</span>
                    </button>
                  ) : (
                    columna.titulo
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cargando &&
              Array.from({ length: 5 }, (_, i) => (
                <tr key={`skeleton-${i}`}>
                  {columnas.map((columna) => (
                    <td key={columna.clave}>
                      <Skeleton />
                    </td>
                  ))}
                </tr>
              ))}

            {!cargando && filas.length === 0 && (
              <tr>
                <td colSpan={columnas.length}>
                  <EmptyState mensaje={mensajeVacio} />
                </td>
              </tr>
            )}

            {!cargando &&
              filas.map((fila) => (
                <tr
                  key={obtenerClave(fila)}
                  className={[onFilaClick ? 'fila-clickeable' : '', obtenerClaseFila?.(fila) ?? ''].join(' ')}
                  onClick={onFilaClick ? () => onFilaClick(fila) : undefined}
                  onKeyDown={onFilaClick ? (e) => e.key === 'Enter' && onFilaClick(fila) : undefined}
                  tabIndex={onFilaClick ? 0 : undefined}
                >
                  {columnas.map((columna) => (
                    <td key={columna.clave} className={`alinear-${columna.alinear ?? 'izquierda'}`}>
                      {columna.render ? columna.render(fila) : fila[columna.clave]}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {paginacion && paginacion.total > 0 && (
        <nav className="tabla__paginacion" aria-label="Paginación">
          <span>
            Página {paginacion.page} de {paginacion.total_paginas} · {paginacion.total} registros
          </span>
          <div className="tabla__botones">
            <button
              type="button"
              className="boton boton--secundario"
              disabled={paginacion.page <= 1}
              onClick={() => onCambiarPagina(paginacion.page - 1)}
            >
              ← Anterior
            </button>
            <button
              type="button"
              className="boton boton--secundario"
              disabled={paginacion.page >= paginacion.total_paginas}
              onClick={() => onCambiarPagina(paginacion.page + 1)}
            >
              Siguiente →
            </button>
          </div>
        </nav>
      )}
    </div>
  );
}
