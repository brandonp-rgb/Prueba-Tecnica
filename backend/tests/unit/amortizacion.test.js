const { generarPlan } = require('../../src/services/amortizacion.service');
const { aCentavos } = require('../../src/utils/dinero');

const sumaCapital = (cuotas) => cuotas.reduce((t, c) => t + aCentavos(c.capital), 0) / 100;

describe('generarPlan (sistema francés)', () => {
  const plan = generarPlan({ monto: 10000, plazoMeses: 12, tasaAnual: 24, fechaDesembolso: '2026-01-15' });

  test('calcula la cuota fija con la fórmula francesa', () => {
    expect(plan.cuotaMensual).toBe(945.6);
    expect(plan.cuotas).toHaveLength(12);
  });

  test('la primera cuota separa interés y capital', () => {
    expect(plan.cuotas[0]).toMatchObject({ interes: 200, capital: 745.6, saldo: 9254.4 });
  });

  test('la última cuota absorbe el redondeo: la suma del capital es exactamente el monto', () => {
    const ultima = plan.cuotas[11];
    expect(ultima.saldo).toBe(0);
    expect(ultima.monto_cuota).toBe(945.55);
    expect(sumaCapital(plan.cuotas)).toBe(10000);
  });

  test.each([
    [1000, 3, 5],
    [12345.67, 60, 40],
    [999.99, 7, 13.5],
  ])('cuadra para monto %p, plazo %p, tasa %p', (monto, plazoMeses, tasaAnual) => {
    const { cuotas } = generarPlan({ monto, plazoMeses, tasaAnual, fechaDesembolso: '2026-01-01' });
    expect(cuotas).toHaveLength(plazoMeses);
    expect(sumaCapital(cuotas)).toBe(monto);
    expect(cuotas.every((c) => c.capital > 0 && c.interes >= 0)).toBe(true);
  });

  test('las fechas respetan el fin de mes', () => {
    const { cuotas } = generarPlan({ monto: 1000, plazoMeses: 3, tasaAnual: 12, fechaDesembolso: '2026-01-31' });
    expect(cuotas.map((c) => c.fecha_vencimiento)).toEqual(['2026-02-28', '2026-03-31', '2026-04-30']);
  });
});
