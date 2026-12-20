const { aCentavos, aQuetzales, sumarCentavos } = require('../utils/dinero');
const { diasEntre } = require('../utils/fechas');

const estaPagada = (cuota) => cuota.estado === 'PAGADA';

const capitalPagado = (cuota) =>
  estaPagada(cuota)
    ? aCentavos(cuota.capital)
    : Math.max(0, aCentavos(cuota.monto_pagado) - aCentavos(cuota.interes));

const interesPagado = (cuota) =>
  estaPagada(cuota)
    ? aCentavos(cuota.monto_pagado) - aCentavos(cuota.capital)
    : Math.min(aCentavos(cuota.monto_pagado), aCentavos(cuota.interes));

// Lo que falta pagar de la cuota (en centavos)
const pendiente = (cuota) =>
  estaPagada(cuota) ? 0 : aCentavos(cuota.monto_cuota) - aCentavos(cuota.monto_pagado);

// Vencida: no pagada y su fecha ya pasó. El mismo día del vencimiento NO es mora.
const estaVencida = (cuota, hoy) => !estaPagada(cuota) && cuota.fecha_vencimiento < hoy;

// Exigible: no pagada y su fecha es hoy o ya pasó
const esExigible = (cuota, hoy) => !estaPagada(cuota) && cuota.fecha_vencimiento <= hoy;

const estadoVisible = (cuota, hoy) => (estaVencida(cuota, hoy) ? 'VENCIDA' : cuota.estado);

const diasDeMora = (cuotas, hoy) => {
  const vencidas = cuotas.filter((c) => estaVencida(c, hoy));
  if (vencidas.length === 0) return 0;
  const masAntigua = vencidas.reduce((a, b) => (a.fecha_vencimiento < b.fecha_vencimiento ? a : b));
  return diasEntre(masAntigua.fecha_vencimiento, hoy);
};

const saldoCapitalCentavos = (credito, cuotas) =>
  aCentavos(credito.monto) - sumarCentavos(cuotas, capitalPagado);

// Para cancelar hoy: todo el capital que falta + el interés de las cuotas
// que ya vencieron o vencen hoy. El interés de meses futuros no se cobra.
const saldoParaCancelarCentavos = (credito, cuotas, hoy) =>
  saldoCapitalCentavos(credito, cuotas) +
  sumarCentavos(
    cuotas.filter((c) => esExigible(c, hoy)),
    (c) => aCentavos(c.interes) - interesPagado(c)
  );

const formatearCuota = (cuota, hoy) => ({
  numero_cuota: cuota.numero_cuota,
  fecha_vencimiento: cuota.fecha_vencimiento,
  monto_cuota: cuota.monto_cuota,
  capital: cuota.capital,
  interes: cuota.interes,
  saldo: cuota.saldo,
  monto_pagado: cuota.monto_pagado,
  pendiente: aQuetzales(pendiente(cuota)),
  estado: estadoVisible(cuota, hoy),
  fecha_pago: cuota.fecha_pago,
});

const calcularEstadoCuenta = (credito, cuotas, hoy) => {
  const vencidas = cuotas.filter((c) => estaVencida(c, hoy));
  const proxima = cuotas.find((c) => !estaPagada(c) && c.fecha_vencimiento >= hoy);
  const interesesPagados = sumarCentavos(cuotas, interesPagado);
  const interesesExigiblesPendientes = sumarCentavos(
    cuotas.filter((c) => esExigible(c, hoy)),
    (c) => aCentavos(c.interes) - interesPagado(c)
  );
  const montoVencido = sumarCentavos(vencidas, pendiente);

  return {
    saldo_capital_pendiente: aQuetzales(saldoCapitalCentavos(credito, cuotas)),
    intereses_acumulados: aQuetzales(interesesPagados + interesesExigiblesPendientes),
    intereses_pagados: aQuetzales(interesesPagados),
    cuotas_pagadas: cuotas.filter(estaPagada).length,
    cuotas_vencidas: vencidas.length,
    cuotas_pendientes: cuotas.filter((c) => !estaPagada(c)).length,
    dias_mora: diasDeMora(cuotas, hoy),
    monto_vencido: aQuetzales(montoVencido),
    proxima_cuota: proxima
      ? {
          numero_cuota: proxima.numero_cuota,
          fecha_vencimiento: proxima.fecha_vencimiento,
          monto_cuota: proxima.monto_cuota,
          pendiente: aQuetzales(pendiente(proxima)),
        }
      : null,
    // Lo mínimo para ponerse al día: todo lo vencido + la próxima cuota
    monto_minimo_a_pagar: aQuetzales(montoVencido + (proxima ? pendiente(proxima) : 0)),
    saldo_para_cancelar: aQuetzales(saldoParaCancelarCentavos(credito, cuotas, hoy)),
  };
};

module.exports = {
  estaPagada,
  capitalPagado,
  interesPagado,
  pendiente,
  estaVencida,
  esExigible,
  diasDeMora,
  saldoCapitalCentavos,
  saldoParaCancelarCentavos,
  formatearCuota,
  calcularEstadoCuenta,
};
