// Crea desde cero la base de datos de pruebas usando los mismos scripts
// de base-de-datos/ (schema.sql y seed.sql). Las pruebas nunca tocan la base real.
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const NOMBRE_BASE_PRUEBA = process.env.DB_NAME_TEST || 'somos_credito_test';
const CARPETA_SQL = path.join(__dirname, '..', '..', '..', 'base-de-datos');

const leerScript = (archivo) =>
  fs.readFileSync(path.join(CARPETA_SQL, archivo), 'utf8').replace(/somos_credito\b/g, NOMBRE_BASE_PRUEBA);

module.exports = async () => {
  const conexion = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true,
  });
  try {
    await conexion.query(leerScript('schema.sql'));
    await conexion.query(leerScript('seed.sql'));
  } finally {
    await conexion.end();
  }
};
