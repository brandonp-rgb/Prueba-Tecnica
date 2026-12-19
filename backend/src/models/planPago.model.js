const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ESTADOS_CUOTA = ['PENDIENTE', 'PAGADA', 'VENCIDA'];

// Una fila por cuota del crédito. Se genera al desembolsar.
const PlanPago = sequelize.define(
  'PlanPago',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    credito_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    numero_cuota: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
    fecha_vencimiento: { type: DataTypes.DATEONLY, allowNull: false },
    monto_cuota: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    capital: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    interes: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    saldo: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    monto_pagado: { type: DataTypes.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    estado: { type: DataTypes.ENUM(...ESTADOS_CUOTA), allowNull: false, defaultValue: 'PENDIENTE' },
    fecha_pago: { type: DataTypes.DATEONLY, allowNull: true },
  },
  {
    tableName: 'plan_pagos',
    underscored: true,
    timestamps: false,
  }
);

module.exports = { PlanPago, ESTADOS_CUOTA };
