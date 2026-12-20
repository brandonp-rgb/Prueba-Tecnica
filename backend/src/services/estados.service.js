// Mantiene al día los estados guardados en la base de datos:
//   - cuota PENDIENTE con fecha pasada  -> VENCIDA
//   - crédito ACTIVO con alguna cuota vencida -> MORA
//   - crédito en MORA que ya no tiene cuotas vencidas -> ACTIVO
// Se ejecuta para un crédito al consultarlo o pagarlo, y para todos
// con un proceso periódico (ver jobs/estados.job.js).
const { QueryTypes } = require('sequelize');
const { sequelize } = require('../models');
const { hoy } = require('../utils/fechas');

const ejecutar = async (filtroCredito, replacements, transaction) => {
  await sequelize.query(
    `UPDATE plan_pagos
        SET estado = 'VENCIDA'
      WHERE estado = 'PENDIENTE' AND fecha_vencimiento < :hoy ${filtroCredito.cuotas}`,
    { replacements, transaction, type: QueryTypes.UPDATE }
  );

  await sequelize.query(
    `UPDATE creditos
        SET estado = CASE
          WHEN EXISTS (SELECT 1 FROM plan_pagos p
                        WHERE p.credito_id = creditos.id AND p.estado = 'VENCIDA')
          THEN 'MORA' ELSE 'ACTIVO' END
      WHERE estado IN ('ACTIVO', 'MORA') ${filtroCredito.creditos}`,
    { replacements, transaction, type: QueryTypes.UPDATE }
  );
};

const sincronizarCredito = (creditoId, transaction) =>
  ejecutar(
    { cuotas: 'AND credito_id = :creditoId', creditos: 'AND id = :creditoId' },
    { hoy: hoy(), creditoId },
    transaction
  );

const sincronizarTodos = () => ejecutar({ cuotas: '', creditos: '' }, { hoy: hoy() });

module.exports = { sincronizarCredito, sincronizarTodos };
