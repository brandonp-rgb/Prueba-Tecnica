const { aCentavos, aQuetzales } = require('../utils/dinero');
const { sumarMeses } = require('../utils/fechas');

const calcularCuota = (montoCentavos, tasaMensual, plazoMeses) =>
  Math.round((montoCentavos * tasaMensual) / (1 - Math.pow(1 + tasaMensual, -plazoMeses)));

const generarPlan = ({ monto, plazoMeses, tasaAnual, fechaDesembolso }) => {
  const tasaMensual = tasaAnual / 12 / 100;
  const cuota = calcularCuota(aCentavos(monto), tasaMensual, plazoMeses);

  let saldo = aCentavos(monto);
  const cuotas = [];

  for (let numero = 1; numero <= plazoMeses; numero++) {
    const esUltima = numero === plazoMeses;
    const interes = Math.round(saldo * tasaMensual);
    const capital = esUltima ? saldo : cuota - interes;
    saldo -= capital;

    cuotas.push({
      numero_cuota: numero,
      fecha_vencimiento: sumarMeses(fechaDesembolso, numero),
      monto_cuota: aQuetzales(capital + interes),
      capital: aQuetzales(capital),
      interes: aQuetzales(interes),
      saldo: aQuetzales(saldo),
    });
  }

  return { cuotaMensual: aQuetzales(cuota), cuotas };
};

module.exports = { generarPlan, calcularCuota };
