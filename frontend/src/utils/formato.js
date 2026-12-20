// Formatos para mostrar datos. Las fechas llegan como texto 'YYYY-MM-DD' y se
// formatean sin convertirlas a Date, para que la zona horaria no cambie el día.
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const quetzales = new Intl.NumberFormat('es-GT', { style: 'currency', currency: 'GTQ' });
const quetzalesCortos = new Intl.NumberFormat('es-GT', {
  style: 'currency',
  currency: 'GTQ',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export const formatearQuetzales = (valor) => quetzales.format(valor ?? 0);

export const formatearQuetzalesCorto = (valor) => quetzalesCortos.format(valor ?? 0);

export const formatearFecha = (fecha) => {
  if (!fecha) return '—';
  const [anio, mes, dia] = fecha.slice(0, 10).split('-');
  return `${Number(dia)} ${MESES[Number(mes) - 1]} ${anio}`;
};

export const formatearMes = (mes) => {
  const [anio, numero] = mes.split('-');
  return `${MESES[Number(numero) - 1]} ${anio.slice(2)}`;
};

export const formatearPorcentaje = (valor) => `${(valor ?? 0).toFixed(2)} %`;
