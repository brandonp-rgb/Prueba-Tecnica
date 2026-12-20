const { QueryTypes } = require('sequelize');
const { sequelize, ESTADOS_CREDITO } = require('../models');
const { hoy, sumarMeses, primerDiaDelMes } = require('../utils/fechas');

const MESES_COLOCACION = 6;
const BUCKETS_MORA = ['1-30', '31-60', '61-90', '90+'];

const redondear = (valor) => Math.round(valor * 100) / 100;

const consultar = (sql, replacements = {}) =>
  sequelize.query(sql, { replacements, type: QueryTypes.SELECT });

const distribucionPorEstado = async () => {
  const filas = await consultar(
    `SELECT estado, COUNT(*) AS cantidad, SUM(monto) AS monto
       FROM creditos
      GROUP BY estado`
  );
  return ESTADOS_CREDITO.map((estado) => {
    const fila = filas.find((f) => f.estado === estado);
    return { estado, cantidad: fila ? fila.cantidad : 0, monto: fila ? fila.monto : 0 };
  });
};

const colocacionesUltimosMeses = async () => {
  const inicio = sumarMeses(primerDiaDelMes(hoy()), -(MESES_COLOCACION - 1));
  const filas = await consultar(
    `SELECT DATE_FORMAT(fecha_desembolso, '%Y-%m') AS mes, COUNT(*) AS cantidad, SUM(monto) AS monto
       FROM creditos
      WHERE fecha_desembolso >= :inicio AND estado <> 'ANULADO'
      GROUP BY mes
      ORDER BY mes`,
    { inicio }
  );

  // Todos los meses aparecen, aunque no haya colocaciones
  return Array.from({ length: MESES_COLOCACION }, (_, i) => {
    const mes = sumarMeses(inicio, i).slice(0, 7);
    const fila = filas.find((f) => f.mes === mes);
    return { mes, cantidad: fila ? fila.cantidad : 0, monto: fila ? fila.monto : 0 };
  });
};

const resumen = async () => {
  const [porEstado, colocaciones] = await Promise.all([distribucionPorEstado(), colocacionesUltimosMeses()]);
  const cantidad = (estado) => porEstado.find((e) => e.estado === estado).cantidad;

  const activos = cantidad('ACTIVO');
  const enMora = cantidad('MORA');
  const vigentes = activos + enMora;
  const montoColocado = porEstado
    .filter((e) => e.estado !== 'ANULADO')
    .reduce((total, e) => total + e.monto, 0);

  return {
    metricas: {
      creditos_activos: activos,
      creditos_en_mora: enMora,
      creditos_vigentes: vigentes,
      monto_total_colocado: redondear(montoColocado),
      // % de mora = créditos en mora / créditos vigentes (ACTIVO + MORA)
      porcentaje_mora: vigentes === 0 ? 0 : redondear((enMora / vigentes) * 100),
    },
    distribucion_estado: porEstado,
    colocaciones_mensuales: colocaciones,
  };
};

// Créditos en mora agrupados por días de atraso, contados desde su cuota vencida más antigua
const reporteMora = async () => {
  const filas = await consultar(
    `SELECT CASE
              WHEN dias <= 30 THEN '1-30'
              WHEN dias <= 60 THEN '31-60'
              WHEN dias <= 90 THEN '61-90'
              ELSE '90+'
            END AS bucket,
            COUNT(*) AS creditos,
            SUM(monto_vencido) AS monto_en_mora
       FROM (
             SELECT c.id,
                    DATEDIFF(:hoy, MIN(p.fecha_vencimiento)) AS dias,
                    SUM(p.monto_cuota - p.monto_pagado) AS monto_vencido
               FROM creditos c
               JOIN plan_pagos p
                 ON p.credito_id = c.id
                AND p.estado <> 'PAGADA'
                AND p.fecha_vencimiento < :hoy
              WHERE c.estado IN ('ACTIVO', 'MORA')
              GROUP BY c.id
            ) atrasos
      GROUP BY bucket`,
    { hoy: hoy() }
  );

  const buckets = BUCKETS_MORA.map((bucket) => {
    const fila = filas.find((f) => f.bucket === bucket);
    return {
      bucket,
      creditos: fila ? fila.creditos : 0,
      monto_en_mora: fila ? redondear(fila.monto_en_mora) : 0,
    };
  });

  return {
    fecha_corte: hoy(),
    buckets,
    total: {
      creditos: buckets.reduce((t, b) => t + b.creditos, 0),
      monto_en_mora: redondear(buckets.reduce((t, b) => t + b.monto_en_mora, 0)),
    },
  };
};

module.exports = { resumen, reporteMora };
