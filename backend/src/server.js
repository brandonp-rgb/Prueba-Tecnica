const app = require('./app');
const env = require('./config/env');
const { sequelize } = require('./models');
const { iniciarJobEstados } = require('./jobs/estados.job');

const iniciar = async () => {
  try {
    await sequelize.authenticate();
    console.log(`Conectado a MySQL (${env.db.host}:${env.db.port}/${env.db.name})`);
  } catch (err) {
    console.error('No se pudo conectar a MySQL. Revisa tu archivo .env y que el servicio esté corriendo.');
    console.error(`Detalle: ${err.message}`);
    process.exit(1);
  }

  app.listen(env.port, () => {
    console.log(`API escuchando en http://localhost:${env.port}/api/v1`);
    iniciarJobEstados();
  });
};

iniciar();
