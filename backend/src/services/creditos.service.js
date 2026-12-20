const { QueryTypes } = require('sequelize');
const { sequelize, Cliente, Credito, PlanPago } = require('../models');
const AppError = require('../utils/AppError');
const { hoy } = require('../utils/fechas');
const { aQuetzales } = require('../utils/dinero');
const { generarPlan } = require('./amortizacion.service');
const { sincronizarCredito } = require('./estados.service');
const {
  saldoCapitalCentavos,
  diasDeMora,
  formatearCuota,
  calcularEstadoCuenta,
} = require('./saldos.service');

const ESTADOS_SIN_SALDO = ['CANCELADO', 'ANULADO'];

const crearCredito = async ({ cliente_id, monto, plazo_meses, tasa_anual, fecha_desembolso }) => {
  const fechaDesembolso = fecha_desembolso ? fecha_desembolso.slice(0, 10) : hoy();

  const creditoId = await sequelize.transaction(async (transaction) => {
    const cliente = await Cliente.findByPk(cliente_id, { transaction });
    if (!cliente) throw AppError.notFound(`El cliente ${cliente_id} no existe`);

    const { cuotaMensual, cuotas } = generarPlan({
      monto,
      plazoMeses: plazo_meses,
      tasaAnual: tasa_anual,
      fechaDesembolso,
    });

    const credito = await Credito.create(
      { cliente_id, monto, plazo_meses, tasa_anual, cuota_mensual: cuotaMensual, fecha_desembolso: fechaDesembolso },
      { transaction }
    );
    await PlanPago.bulkCreate(
      cuotas.map((cuota) => ({ ...cuota, credito_id: credito.id })),
      { transaction }
    );

    // Un crédito con fecha de desembolso pasada puede nacer ya en mora
    await sincronizarCredito(credito.id, transaction);
    return credito.id;
  });

  return obtenerCredito(creditoId);
};

const cargarCredito = async (id) => {
  await sincronizarCredito(id);

  const credito = await Credito.findByPk(id, {
    include: [
      { model: Cliente, as: 'cliente', attributes: ['id', 'nombre', 'dpi', 'telefono'] },
      { model: PlanPago, as: 'plan_pagos' },
    ],
    order: [[{ model: PlanPago, as: 'plan_pagos' }, 'numero_cuota', 'ASC']],
  });
  if (!credito) throw AppError.notFound(`El crédito ${id} no existe`);
  return credito;
};

const datosBase = (credito) => ({
  id: credito.id,
  cliente: credito.cliente,
  monto: credito.monto,
  plazo_meses: credito.plazo_meses,
  tasa_anual: credito.tasa_anual,
  cuota_mensual: credito.cuota_mensual,
  estado: credito.estado,
  fecha_desembolso: credito.fecha_desembolso,
});

const obtenerCredito = async (id) => {
  const credito = await cargarCredito(id);
  const fechaHoy = hoy();
  const cuotas = credito.plan_pagos;
  const sinSaldo = ESTADOS_SIN_SALDO.includes(credito.estado);

  return {
    ...datosBase(credito),
    saldo_pendiente: sinSaldo ? 0 : aQuetzales(saldoCapitalCentavos(credito, cuotas)),
    dias_mora: sinSaldo ? 0 : diasDeMora(cuotas, fechaHoy),
    plan_pagos: cuotas.map((cuota) => formatearCuota(cuota, fechaHoy)),
  };
};

const obtenerEstadoCuenta = async (id) => {
  const credito = await cargarCredito(id);
  const fechaHoy = hoy();

  return {
    credito: datosBase(credito),
    fecha_corte: fechaHoy,
    ...calcularEstadoCuenta(credito, credito.plan_pagos, fechaHoy),
  };
};

const COLUMNAS_ORDEN = {
  id: 'c.id',
  cliente: 'cl.nombre',
  monto: 'c.monto',
  cuota: 'c.cuota_mensual',
  estado: 'c.estado',
  saldo: 'saldo_pendiente',
  dias_mora: 'dias_mora',
  fecha_desembolso: 'c.fecha_desembolso',
};

const RESUMEN_PLAN = `
  SELECT credito_id,
         SUM(CASE WHEN estado = 'PAGADA' THEN capital
                  ELSE GREATEST(monto_pagado - interes, 0) END) AS capital_pagado,
         MIN(CASE WHEN estado <> 'PAGADA' AND fecha_vencimiento < :hoy
                  THEN fecha_vencimiento END) AS primera_vencida
    FROM plan_pagos
   GROUP BY credito_id`;

const escaparLike = (texto) => texto.replace(/[\\%_]/g, (c) => `\\${c}`);

const armarFiltros = ({ clienteId, estado, q }) => {
  const condiciones = [];
  const valores = {};

  if (clienteId) {
    condiciones.push('c.cliente_id = :clienteId');
    valores.clienteId = clienteId;
  }
  if (estado) {
    condiciones.push('c.estado = :estado');
    valores.estado = estado;
  }
  if (q) {
    valores.qLike = `%${escaparLike(q)}%`;
    if (/^\d+$/.test(q)) {
      condiciones.push('(c.id = :qId OR cl.nombre LIKE :qLike)');
      valores.qId = Number(q);
    } else {
      condiciones.push('cl.nombre LIKE :qLike');
    }
  }

  return {
    where: condiciones.length ? `WHERE ${condiciones.join(' AND ')}` : '',
    valores,
  };
};

const listarCreditos = async ({ page, limit, estado, sort, order, q, clienteId }) => {
  const { where, valores } = armarFiltros({ clienteId, estado, q });
  const replacements = { ...valores, hoy: hoy(), limit, offset: (page - 1) * limit };
  const columna = COLUMNAS_ORDEN[sort];
  const direccion = order === 'asc' ? 'ASC' : 'DESC';

  const filas = await sequelize.query(
    `SELECT c.id,
            c.cliente_id,
            cl.nombre AS cliente_nombre,
            c.monto,
            c.cuota_mensual,
            c.plazo_meses,
            c.tasa_anual,
            c.estado,
            DATE_FORMAT(c.fecha_desembolso, '%Y-%m-%d') AS fecha_desembolso,
            CASE WHEN c.estado IN ('CANCELADO', 'ANULADO') THEN 0
                 ELSE ROUND(c.monto - COALESCE(pp.capital_pagado, 0), 2) END AS saldo_pendiente,
            CASE WHEN c.estado IN ('ACTIVO', 'MORA') AND pp.primera_vencida IS NOT NULL
                 THEN DATEDIFF(:hoy, pp.primera_vencida) ELSE 0 END AS dias_mora
       FROM creditos c
       JOIN clientes cl ON cl.id = c.cliente_id
       LEFT JOIN (${RESUMEN_PLAN}) pp ON pp.credito_id = c.id
       ${where}
      ORDER BY ${columna} ${direccion}, c.id ASC
      LIMIT :limit OFFSET :offset`,
    { replacements, type: QueryTypes.SELECT }
  );

  const [{ total }] = await sequelize.query(
    `SELECT COUNT(*) AS total
       FROM creditos c
       JOIN clientes cl ON cl.id = c.cliente_id
       ${where}`,
    { replacements, type: QueryTypes.SELECT }
  );

  return {
    data: filas,
    paginacion: { page, limit, total, total_paginas: Math.ceil(total / limit) },
  };
};

const listarCreditosDeCliente = async (clienteId, filtros) => {
  const cliente = await Cliente.findByPk(clienteId, { attributes: ['id', 'nombre'] });
  if (!cliente) throw AppError.notFound(`El cliente ${clienteId} no existe`);

  const resultado = await listarCreditos({ ...filtros, clienteId });
  return { cliente, ...resultado };
};

module.exports = {
  crearCredito,
  obtenerCredito,
  obtenerEstadoCuenta,
  listarCreditos,
  listarCreditosDeCliente,
};
