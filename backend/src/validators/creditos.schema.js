const Joi = require('joi');
const { ESTADOS_CREDITO, TIPOS_PAGO } = require('../models');

const MONTO_MAXIMO = 9999999999.99; // DECIMAL(12,2)

const idPositivo = Joi.number().integer().positive();

// El dinero no se redondea en silencio: 10.555 es un error, no 10.56
const dinero = Joi.number().positive().max(MONTO_MAXIMO).precision(2).prefs({ convert: false });

const idParams = Joi.object({ id: idPositivo.required() });
const clienteParams = Joi.object({ clienteId: idPositivo.required() });

const crearCredito = Joi.object({
  cliente_id: idPositivo.required(),
  monto: dinero.required(),
  plazo_meses: Joi.number().integer().min(3).max(60).required(),
  tasa_anual: Joi.number().min(5).max(40).precision(2).prefs({ convert: false }).required(),
  fecha_desembolso: Joi.date().iso().max('now').raw(),
});

const registrarPago = Joi.object({
  monto: dinero.required(),
  tipo: Joi.string().valid(...TIPOS_PAGO).default('CUOTA'),
  idempotency_key: Joi.string().trim().max(64),
});

const paginacion = {
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  estado: Joi.string().valid(...ESTADOS_CREDITO).empty(''), // ?estado= vacío = sin filtro
};

const historial = Joi.object({
  ...paginacion,
  sort: Joi.string().valid('id', 'monto', 'estado', 'fecha_desembolso', 'saldo', 'dias_mora').default('id'),
  order: Joi.string().valid('asc', 'desc').default('desc'),
});

const listarCreditos = Joi.object({
  ...paginacion,
  sort: Joi.string()
    .valid('id', 'cliente', 'monto', 'cuota', 'estado', 'saldo', 'dias_mora', 'fecha_desembolso')
    .default('id'),
  order: Joi.string().valid('asc', 'desc').default('desc'),
  q: Joi.string().trim().max(100).allow(''),
});

module.exports = { idParams, clienteParams, crearCredito, registrarPago, historial, listarCreditos };
