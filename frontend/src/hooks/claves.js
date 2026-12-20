// Nombres de las consultas en la caché de React Query.
// Tenerlos en un solo lugar evita escribir mal una llave al invalidarla.
export const claves = {
  resumen: ['resumen'],
  creditos: (filtros) => ['creditos', filtros],
  todosLosCreditos: ['creditos'],
  credito: (id) => ['credito', id],
  estadoCuenta: (id) => ['estado-cuenta', id],
};
