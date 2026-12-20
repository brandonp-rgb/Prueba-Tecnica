const { hoy, sumarMeses, diasEntre } = require('../../src/utils/fechas');

describe('fechas', () => {
  test('hoy usa la hora de Guatemala, no la UTC', () => {
    // 15 de enero 03:00 UTC = 14 de enero 21:00 en Guatemala
    expect(hoy(new Date('2026-01-15T03:00:00Z'))).toBe('2026-01-14');
    expect(hoy(new Date('2026-01-15T07:00:00Z'))).toBe('2026-01-15');
  });

  test('el mismo día del vencimiento no hay días de atraso', () => {
    expect(diasEntre('2026-01-15', '2026-01-15')).toBe(0);
    expect(diasEntre('2026-01-15', '2026-01-16')).toBe(1);
  });

  test('cuenta días de calendario cruzando meses y años', () => {
    expect(diasEntre('2025-12-31', '2026-03-01')).toBe(60);
  });

  test('sumarMeses respeta años bisiestos y fin de mes', () => {
    expect(sumarMeses('2024-01-31', 1)).toBe('2024-02-29');
    expect(sumarMeses('2026-11-15', 3)).toBe('2027-02-15');
    expect(sumarMeses('2026-03-31', -1)).toBe('2026-02-28');
  });
});
