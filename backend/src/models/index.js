// Junta todos los modelos y define cómo se relacionan.
// El resto del código importa los modelos desde aquí.
const sequelize = require('../config/database');
const Cliente = require('./cliente.model');
const { Credito, ESTADOS_CREDITO } = require('./credito.model');
const { PlanPago, ESTADOS_CUOTA } = require('./planPago.model');
const { Pago, TIPOS_PAGO } = require('./pago.model');

// Un cliente tiene muchos créditos
Cliente.hasMany(Credito, { foreignKey: 'cliente_id', as: 'creditos' });
Credito.belongsTo(Cliente, { foreignKey: 'cliente_id', as: 'cliente' });

// Un crédito tiene muchas cuotas en su plan de pagos
Credito.hasMany(PlanPago, { foreignKey: 'credito_id', as: 'plan_pagos' });
PlanPago.belongsTo(Credito, { foreignKey: 'credito_id', as: 'credito' });

// Un crédito tiene muchos pagos
Credito.hasMany(Pago, { foreignKey: 'credito_id', as: 'pagos' });
Pago.belongsTo(Credito, { foreignKey: 'credito_id', as: 'credito' });

module.exports = {
  sequelize,
  Cliente,
  Credito,
  PlanPago,
  Pago,
  ESTADOS_CREDITO,
  ESTADOS_CUOTA,
  TIPOS_PAGO,
};
