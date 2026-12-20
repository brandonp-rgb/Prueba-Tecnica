// Proceso periódico: marca cuotas vencidas y créditos en mora en toda la cartera.
// Corre al arrancar el servidor y luego cada hora.
// (En producción esto sería un cron o una tarea programada aparte.)
const { sincronizarTodos } = require('../services/estados.service');

const UNA_HORA = 60 * 60 * 1000;

const correr = async () => {
  try {
    await sincronizarTodos();
  } catch (err) {
    console.error('No se pudieron actualizar los estados de mora:', err.message);
  }
};

const iniciarJobEstados = () => {
  correr();
  setInterval(correr, UNA_HORA).unref(); // unref: no impide que el proceso termine
};

module.exports = { iniciarJobEstados };
