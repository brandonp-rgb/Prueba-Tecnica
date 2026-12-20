// Cada estado tiene un color y una etiqueta fijos en toda la app
// (badges, gráficas y tablas). El color nunca va solo: siempre con su nombre.
export const ESTADOS = {
  ACTIVO: { etiqueta: 'Activo', color: '#0aac23', tono: 'bueno' },
  MORA: { etiqueta: 'Mora', color: '#dc3c3d', tono: 'critico' },
  CANCELADO: { etiqueta: 'Cancelado', color: '#257de0', tono: 'info' },
  ANULADO: { etiqueta: 'Anulado', color: '#8a8f98', tono: 'neutro' },
  PENDIENTE: { etiqueta: 'Pendiente', color: '#fbb315', tono: 'alerta' },
  PAGADA: { etiqueta: 'Pagada', color: '#0aac23', tono: 'bueno' },
  VENCIDA: { etiqueta: 'Vencida', color: '#dc3c3d', tono: 'critico' },
};

export const ESTADOS_CREDITO = ['ACTIVO', 'MORA', 'CANCELADO', 'ANULADO'];
