const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ESTADOS_CREDITO = ['ACTIVO', 'MORA', 'CANCELADO', 'ANULADO'];

const Credito = sequelize.define(
  'Credito',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    cliente_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    monto: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    plazo_meses: { type: DataTypes.TINYINT.UNSIGNED, allowNull: false },
    tasa_anual: { type: DataTypes.DECIMAL(5, 2), allowNull: false },
    cuota_mensual: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    estado: { type: DataTypes.ENUM(...ESTADOS_CREDITO), allowNull: false, defaultValue: 'ACTIVO' },
    fecha_desembolso: { type: DataTypes.DATEONLY, allowNull: false },
  },
  {
    tableName: 'creditos',
    underscored: true,
    timestamps: true,
  }
);

module.exports = { Credito, ESTADOS_CREDITO };
