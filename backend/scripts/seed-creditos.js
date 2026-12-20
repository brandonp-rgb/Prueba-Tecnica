// Llena la base con créditos de ejemplo en todos los estados, usando los mismos
// servicios que la API (así el plan de pagos se calcula igual que en producción).
//
//   npm run seed            -> solo si no hay créditos
//   npm run seed -- --force -> borra créditos, cuotas y pagos, y vuelve a crearlos
const { sequelize, Credito, PlanPago, Pago } = require('../src/models');
const creditosService = require('../src/services/creditos.service');
const pagosService = require('../src/services/pagos.service');
const { sincronizarTodos } = require('../src/services/estados.service');
const { hoy, sumarMeses } = require('../src/utils/fechas');

// meses/dias: hace cuánto se desembolsó. En MORA, "sinPagar" = cuotas vencidas sin pagar:
// 1 -> ~dias de atraso, 2 -> ~30 + dias, 3 -> ~60 + dias, 4 -> ~90 + dias
const ESCENARIOS = [
  { cliente: 1, monto: 15000, plazo: 24, tasa: 22, meses: 5, dias: 3, tipo: 'al_dia' },
  { cliente: 2, monto: 8000, plazo: 12, tasa: 28, meses: 4, dias: 10, tipo: 'mora', sinPagar: 1 },
  { cliente: 3, monto: 25000, plazo: 36, tasa: 18, meses: 2, dias: 5, tipo: 'al_dia' },
  { cliente: 4, monto: 5000, plazo: 6, tasa: 30, meses: 5, dias: 8, tipo: 'mora', sinPagar: 2 },
  { cliente: 5, monto: 12000, plazo: 18, tasa: 24, meses: 1, dias: 2, tipo: 'al_dia' },
  { cliente: 6, monto: 3500, plazo: 12, tasa: 35, meses: 5, dias: 12, tipo: 'mora', sinPagar: 3 },
  { cliente: 7, monto: 20000, plazo: 48, tasa: 16, meses: 0, dias: 6, tipo: 'nuevo' },
  { cliente: 8, monto: 7000, plazo: 10, tasa: 26, meses: 5, dias: 20, tipo: 'mora', sinPagar: 4 },
  { cliente: 1, monto: 4000, plazo: 6, tasa: 20, meses: 4, dias: 1, tipo: 'cancelado' },
  { cliente: 2, monto: 9000, plazo: 12, tasa: 21, meses: 3, dias: 15, tipo: 'al_dia' },
  { cliente: 3, monto: 6000, plazo: 9, tasa: 32, meses: 3, dias: 4, tipo: 'anulado' },
  { cliente: 4, monto: 18000, plazo: 24, tasa: 19, meses: 2, dias: 25, tipo: 'mora', sinPagar: 1 },
  { cliente: 5, monto: 2500, plazo: 3, tasa: 15, meses: 5, dias: 0, tipo: 'cancelado' },
  { cliente: 6, monto: 30000, plazo: 60, tasa: 14, meses: 1, dias: 18, tipo: 'al_dia' },
  { cliente: 7, monto: 11000, plazo: 12, tasa: 27, meses: 4, dias: 9, tipo: 'mora', sinPagar: 2 },
  { cliente: 8, monto: 14000, plazo: 24, tasa: 23, meses: 0, dias: 1, tipo: 'nuevo' },
  { cliente: 1, monto: 5500, plazo: 12, tasa: 29, meses: 2, dias: 7, tipo: 'cancelado' },
  { cliente: 3, monto: 9500, plazo: 18, tasa: 25, meses: 3, dias: 11, tipo: 'al_dia' },
];

const sumar = (cuotas) => Math.round(cuotas.reduce((t, c) => t + Math.round(c.monto_cuota * 100), 0)) / 100;

const pagarPrimeras = async (credito, cantidad) => {
  if (cantidad <= 0) return;
  await pagosService.registrarPago(credito.id, { monto: sumar(credito.plan_pagos.slice(0, cantidad)), tipo: 'CUOTA' });
};

const crearEscenario = async (e) => {
  const fechaDesembolso = sumarMeses(hoy(), -e.meses).replace(/-(\d{2})$/, (_, d) => {
    const dia = Math.max(1, Number(d) - e.dias);
    return `-${String(dia).padStart(2, '0')}`;
  });

  const credito = await creditosService.crearCredito({
    cliente_id: e.cliente,
    monto: e.monto,
    plazo_meses: e.plazo,
    tasa_anual: e.tasa,
    fecha_desembolso: fechaDesembolso,
  });
  const exigibles = credito.plan_pagos.filter((c) => c.fecha_vencimiento <= hoy()).length;

  if (e.tipo === 'al_dia') await pagarPrimeras(credito, exigibles);
  if (e.tipo === 'mora') await pagarPrimeras(credito, exigibles - e.sinPagar);
  if (e.tipo === 'cancelado') {
    const { saldo_para_cancelar: monto } = await creditosService.obtenerEstadoCuenta(credito.id);
    await pagosService.registrarPago(credito.id, { monto, tipo: 'CANCELACION' });
  }
  if (e.tipo === 'anulado') await Credito.update({ estado: 'ANULADO' }, { where: { id: credito.id } });
};

const main = async () => {
  const forzar = process.argv.includes('--force');
  const existentes = await Credito.count();

  if (existentes > 0 && !forzar) {
    console.log(`Ya hay ${existentes} créditos. Usa "npm run seed -- --force" para borrarlos y crear los de ejemplo.`);
    return;
  }
  if (existentes > 0) {
    await Pago.destroy({ where: {} });
    await PlanPago.destroy({ where: {} });
    await Credito.destroy({ where: {} });
    console.log(`Se borraron ${existentes} créditos con sus cuotas y pagos.`);
  }

  for (const escenario of ESCENARIOS) await crearEscenario(escenario);
  await sincronizarTodos();

  const porEstado = await Credito.count({ group: ['estado'] });
  console.log(`Se crearon ${ESCENARIOS.length} créditos:`, porEstado.map((e) => `${e.estado}=${e.count}`).join(', '));
};

main()
  .catch((err) => {
    console.error('Error al crear los datos de ejemplo:', err.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
