
const { Sequelize } = require('sequelize');
const env = require('./env');

const sequelize = new Sequelize(env.db.name, env.db.user, env.db.password, {
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  timezone: env.tzOffset, // las fechas se guardan en hora de Guatemala
  logging: false, 
  dialectOptions: {
    decimalNumbers: true, 
  },
  pool: { max: 10, min: 0, idle: 10000 },
});

module.exports = sequelize;
