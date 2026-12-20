const MS_POR_DIA = 24 * 60 * 60 * 1000;

const offsetEnMinutos = (offset = process.env.TZ_OFFSET || '-06:00') => {
  const partes = /^([+-])(\d{2}):(\d{2})$/.exec(offset);
  if (!partes) throw new Error(`TZ_OFFSET inválido: ${offset}. Usa el formato -06:00`);
  const [, signo, horas, minutos] = partes;
  return (signo === '-' ? -1 : 1) * (Number(horas) * 60 + Number(minutos));
};

const formatear = (anio, mes, dia) =>
  `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

const separar = (fecha) => fecha.split('-').map(Number);

// Fecha de hoy en Guatemala
const hoy = (ahora = new Date()) =>
  new Date(ahora.getTime() + offsetEnMinutos() * 60 * 1000).toISOString().slice(0, 10);

// Suma meses respetando el fin de mes: 31 de enero + 1 mes = 28 (o 29) de febrero
const sumarMeses = (fecha, meses) => {
  const [anio, mes, dia] = separar(fecha);
  const totalMeses = mes - 1 + meses;
  const nuevoAnio = anio + Math.floor(totalMeses / 12);
  const nuevoMes = ((totalMeses % 12) + 12) % 12; // 0 = enero
  const ultimoDiaDelMes = new Date(Date.UTC(nuevoAnio, nuevoMes + 1, 0)).getUTCDate();
  return formatear(nuevoAnio, nuevoMes + 1, Math.min(dia, ultimoDiaDelMes));
};

// Días de calendario entre dos fechas (sin horas de por medio)
const diasEntre = (desde, hasta) => {
  const [a1, m1, d1] = separar(desde);
  const [a2, m2, d2] = separar(hasta);
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / MS_POR_DIA);
};

const primerDiaDelMes = (fecha) => `${fecha.slice(0, 7)}-01`;

module.exports = { hoy, sumarMeses, diasEntre, primerDiaDelMes };
