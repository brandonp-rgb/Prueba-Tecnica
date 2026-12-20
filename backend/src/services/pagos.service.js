const { Op, UniqueConstraintError } = require('sequelize');
const { sequelize, Credito, PlanPago, Pago } = require('../models');
const AppError = require('../utils/AppError');
const { hoy } = require('../utils/fechas');
const { aCentavos, aQuetzales, sumarCentavos } = require('../utils/dinero');
const { sincronizarCredito } = require('./estados.service');
const {
  pendiente,
  esExigible,
  interesPagado,
  saldoCapitalCentavos,
  saldoParaCancelarCentavos,
} = require('./saldos.service');

const ESTADOS_QUE_ACEPTAN_PAGO = ['ACTIVO', 'MORA'];

const quetzales = (centavos) => `Q${aQuetzales(centavos).toFixed(2)}`;

// Reparte el monto entre las cuotas, de la más vieja a la más nueva
const aplicarEnOrden = (cuotas, montoCentavos) => {
  const totalPendiente = sumarCentavos(cuotas, pendiente);
  if (montoCentavos > totalPendiente) {
    throw AppError.unprocessable(
      `El pago (${quetzales(montoCentavos)}) supera lo pendiente del crédito (${quetzales(totalPendiente)})`
    );
  }

  const cambios = [];
  let restante = montoCentavos;
  for (const cuota of cuotas) {
    if (restante === 0) break;
    const aplicado = Math.min(pendiente(cuota), restante);
    const nuevoPagado = aCentavos(cuota.monto_pagado) + aplicado;
    const completa = nuevoPagado === aCentavos(cuota.monto_cuota);
    cambios.push({ cuota, aplicado, nuevoPagado, nuevoEstado: completa ? 'PAGADA' : cuota.estado });
    restante -= aplicado;
  }
  return cambios;
};

// Liquida todo: cuotas exigibles completas; cuotas futuras solo su capital
const aplicarCancelacion = (cuotasNoPagadas, montoCentavos, fechaHoy, credito, todasLasCuotas) => {
  const requerido = saldoParaCancelarCentavos(credito, todasLasCuotas, fechaHoy);
  if (montoCentavos !== requerido) {
    throw AppError.unprocessable(
      `Para cancelar el crédito hoy se necesitan exactamente ${quetzales(requerido)}`
    );
  }

  return cuotasNoPagadas.map((cuota) => {
    const pagadoAntes = aCentavos(cuota.monto_pagado);
    const nuevoPagado = esExigible(cuota, fechaHoy)
      ? aCentavos(cuota.monto_cuota)
      : interesPagado(cuota) + aCentavos(cuota.capital);
    return { cuota, aplicado: nuevoPagado - pagadoAntes, nuevoPagado, nuevoEstado: 'PAGADA' };
  });
};

const buscarPorLlave = async (creditoId, idempotencyKey) => {
  const pago = await Pago.findOne({ where: { idempotency_key: idempotencyKey } });
  if (!pago) return null;
  if (pago.credito_id !== creditoId) {
    throw AppError.conflict('Esa llave de idempotencia ya se usó para otro crédito');
  }
  const credito = await Credito.findByPk(creditoId);
  const cuotas = await PlanPago.findAll({ where: { credito_id: creditoId } });
  return {
    repetido: true,
    pago,
    cuotas_afectadas: [],
    credito: { id: credito.id, estado: credito.estado, saldo_pendiente: aQuetzales(saldoCapitalCentavos(credito, cuotas)) },
  };
};

const registrarPago = async (creditoId, { monto, tipo, idempotency_key: idempotencyKey }) => {
  if (idempotencyKey) {
    const anterior = await buscarPorLlave(creditoId, idempotencyKey);
    if (anterior) return anterior;
  }

  try {
    return await sequelize.transaction(async (transaction) => {
      const credito = await Credito.findByPk(creditoId, { transaction, lock: transaction.LOCK.UPDATE });
      if (!credito) throw AppError.notFound(`El crédito ${creditoId} no existe`);
      if (!ESTADOS_QUE_ACEPTAN_PAGO.includes(credito.estado)) {
        throw AppError.unprocessable(`No se puede pagar un crédito en estado ${credito.estado}`);
      }

      await sincronizarCredito(creditoId, transaction);

      const cuotasNoPagadas = await PlanPago.findAll({
        where: { credito_id: creditoId, estado: { [Op.ne]: 'PAGADA' } },
        order: [['numero_cuota', 'ASC']],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      const fechaHoy = hoy();
      const montoCentavos = aCentavos(monto);
      const todasLasCuotas = await PlanPago.findAll({ where: { credito_id: creditoId }, transaction });
      const cambios =
        tipo === 'CANCELACION'
          ? aplicarCancelacion(cuotasNoPagadas, montoCentavos, fechaHoy, credito, todasLasCuotas)
          : aplicarEnOrden(cuotasNoPagadas, montoCentavos);

      const pago = await Pago.create(
        { credito_id: creditoId, monto, tipo, idempotency_key: idempotencyKey || null },
        { transaction }
      );

      for (const { cuota, nuevoPagado, nuevoEstado } of cambios) {
        await cuota.update(
          {
            monto_pagado: aQuetzales(nuevoPagado),
            estado: nuevoEstado,
            fecha_pago: nuevoEstado === 'PAGADA' ? fechaHoy : null,
          },
          { transaction }
        );
      }

      const cuotasActualizadas = await PlanPago.findAll({ where: { credito_id: creditoId }, transaction });
      const quedanPendientes = cuotasActualizadas.some((c) => c.estado !== 'PAGADA');
      if (quedanPendientes) {
        await sincronizarCredito(creditoId, transaction);
      } else {
        await credito.update({ estado: 'CANCELADO' }, { transaction });
      }
      await credito.reload({ transaction });

      return {
        repetido: false,
        pago,
        cuotas_afectadas: cambios.map(({ cuota, aplicado, nuevoEstado }) => ({
          numero_cuota: cuota.numero_cuota,
          monto_aplicado: aQuetzales(aplicado),
          estado: nuevoEstado,
        })),
        credito: {
          id: credito.id,
          estado: credito.estado,
          saldo_pendiente: aQuetzales(saldoCapitalCentavos(credito, cuotasActualizadas)),
        },
      };
    });
  } catch (err) {
    // Dos peticiones con la misma llave al mismo tiempo: gana una, la otra devuelve ese resultado
    if (err instanceof UniqueConstraintError && idempotencyKey) {
      const anterior = await buscarPorLlave(creditoId, idempotencyKey);
      if (anterior) return anterior;
    }
    throw err;
  }
};

module.exports = { registrarPago, aplicarEnOrden, aplicarCancelacion };
