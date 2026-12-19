const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const TIPOS_PAGO = ['CUOTA', 'ABONO', 'CANCELACION'];

const Pago = sequelize.define(
  'Pago',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    credito_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    monto: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    fecha_pago: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    tipo: { type: DataTypes.ENUM(...TIPOS_PAGO), allowNull: false },
    idempotency_key: { type: DataTypes.STRING(64), allowNull: true, unique: true },
  },
  {
    tableName: 'pagos',
    underscored: true,
    timestamps: false,
  }
);

module.exports = { Pago, TIPOS_PAGO };
