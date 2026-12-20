// Funciones que hablan con el backend. Los componentes NUNCA las llaman directo:
// siempre pasan por los hooks de React Query (carpeta hooks/).
import { api } from './client';

export const obtenerResumen = () => api.get('/reportes/resumen').then((r) => r.data);

export const obtenerCreditos = (filtros) =>
  api.get('/creditos', { params: filtros }).then((r) => ({ items: r.data, paginacion: r.paginacion }));

export const obtenerCredito = (id) => api.get(`/creditos/${id}`).then((r) => r.data);

export const obtenerEstadoCuenta = (id) => api.get(`/creditos/${id}/estado-cuenta`).then((r) => r.data);

export const registrarPago = (id, pago) => api.post(`/creditos/${id}/pagos`, pago).then((r) => r.data);
