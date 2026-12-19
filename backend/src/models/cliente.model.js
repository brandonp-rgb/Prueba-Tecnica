const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Cliente = sequelize.define(
  'Cliente',
  {
    id: { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
    nombre: { type: DataTypes.STRING(150), allowNull: false },
    dpi: { type: DataTypes.CHAR(13), allowNull: false, unique: true },
    telefono: { type: DataTypes.STRING(20), allowNull: true },
    fecha_nacimiento: { type: DataTypes.DATEONLY, allowNull: false },
  },
  {
    tableName: 'clientes',
    underscored: true, // createdAt -> created_at
    timestamps: true,
  }
);

module.exports = Cliente;
