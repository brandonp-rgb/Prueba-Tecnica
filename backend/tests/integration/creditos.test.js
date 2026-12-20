const request = require('supertest');
const app = require('../../src/app');
const { sequelize, Pago } = require('../../src/models');
const { hoy, sumarMeses } = require('../../src/utils/fechas');

const API = '/api/v1';

const crearCredito = (datos = {}) =>
  request(app)
    .post(`${API}/creditos`)
    .send({ cliente_id: 1, monto: 10000, plazo_meses: 12, tasa_anual: 24, ...datos });

const pagar = (id, datos) => request(app).post(`${API}/creditos/${id}/pagos`).send(datos);

afterAll(() => sequelize.close());

describe('POST /creditos', () => {
  test('crea el crédito y genera su plan de pagos', async () => {
    const res = await crearCredito();

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    const credito = res.body.data;
    expect(credito).toMatchObject({ estado: 'ACTIVO', cuota_mensual: 945.6, saldo_pendiente: 10000 });
    expect(credito.plan_pagos).toHaveLength(12);

    const sumaCapital = credito.plan_pagos.reduce((t, c) => t + Math.round(c.capital * 100), 0) / 100;
    expect(sumaCapital).toBe(10000);
    expect(credito.plan_pagos[11].saldo).toBe(0);
  });

  test('rechaza datos fuera de rango con 400 y explica cada campo', async () => {
    const res = await crearCredito({ monto: 0, plazo_meses: 2, tasa_anual: 50 });

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, error: 'VALIDATION_ERROR' });
    expect(res.body.details.map((d) => d.campo).sort()).toEqual(['monto', 'plazo_meses', 'tasa_anual']);
  });

  test('responde 404 si el cliente no existe', async () => {
    const res = await crearCredito({ cliente_id: 9999 });
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('NOT_FOUND');
  });

  test('un crédito con cuotas ya vencidas nace en MORA', async () => {
    const res = await crearCredito({ plazo_meses: 6, fecha_desembolso: sumarMeses(hoy(), -3) });

    expect(res.status).toBe(201);
    expect(res.body.data.estado).toBe('MORA');
    expect(res.body.data.dias_mora).toBeGreaterThan(0);
  });
});

describe('POST /creditos/:id/pagos', () => {
  test('un pago que liquida todo el plan deja el crédito CANCELADO', async () => {
    const { body } = await crearCredito({ monto: 3000, plazo_meses: 3, tasa_anual: 12 });
    const totalPlan = body.data.plan_pagos.reduce((t, c) => t + Math.round(c.monto_cuota * 100), 0) / 100;

    const res = await pagar(body.data.id, { monto: totalPlan, tipo: 'CUOTA' });

    expect(res.status).toBe(201);
    expect(res.body.data.credito).toMatchObject({ estado: 'CANCELADO', saldo_pendiente: 0 });
    expect(res.body.data.cuotas_afectadas.every((c) => c.estado === 'PAGADA')).toBe(true);

    const otroPago = await pagar(body.data.id, { monto: 1 });
    expect(otroPago.status).toBe(422);
  });

  test('no acepta pagar más de lo que se debe', async () => {
    const { body } = await crearCredito({ monto: 1000, plazo_meses: 3, tasa_anual: 12 });
    const res = await pagar(body.data.id, { monto: 5000 });

    expect(res.status).toBe(422);
    expect(res.body.error).toBe('BUSINESS_RULE');
  });

  test('pagos simultáneos al mismo crédito no se pisan', async () => {
    const { body } = await crearCredito({ monto: 3000, plazo_meses: 3, tasa_anual: 12 });
    const id = body.data.id;
    const cuotas = body.data.plan_pagos;

    // Las 3 cuotas se pagan al mismo tiempo
    const respuestas = await Promise.all(cuotas.map((c) => pagar(id, { monto: c.monto_cuota })));

    expect(respuestas.map((r) => r.status)).toEqual([201, 201, 201]);
    const final = await request(app).get(`${API}/creditos/${id}`);
    expect(final.body.data.estado).toBe('CANCELADO');
    expect(final.body.data.plan_pagos.every((c) => c.estado === 'PAGADA' && c.pendiente === 0)).toBe(true);
  });

  test('dos pagos simultáneos que juntos superan la deuda: solo uno pasa', async () => {
    const { body } = await crearCredito({ monto: 3000, plazo_meses: 3, tasa_anual: 12 });
    const total = body.data.plan_pagos.reduce((t, c) => t + Math.round(c.monto_cuota * 100), 0) / 100;

    const respuestas = await Promise.all([pagar(body.data.id, { monto: total }), pagar(body.data.id, { monto: total })]);

    expect(respuestas.map((r) => r.status).sort()).toEqual([201, 422]);
  });

  test('la misma llave de idempotencia no registra el pago dos veces', async () => {
    const { body } = await crearCredito({ monto: 1000, plazo_meses: 3, tasa_anual: 12 });
    const datos = { monto: 100, idempotency_key: `prueba-${body.data.id}` };

    const primero = await pagar(body.data.id, datos);
    const segundo = await pagar(body.data.id, datos);

    expect(primero.status).toBe(201);
    expect(segundo.status).toBe(200);
    expect(segundo.body.data.repetido).toBe(true);
    expect(segundo.body.data.pago.id).toBe(primero.body.data.pago.id);
    expect(await Pago.count({ where: { credito_id: body.data.id } })).toBe(1);
  });

  test('la cancelación exige el saldo exacto y deja el saldo en cero', async () => {
    const { body } = await crearCredito({ monto: 5000, plazo_meses: 6, tasa_anual: 18 });
    const id = body.data.id;

    const mal = await pagar(id, { monto: 100, tipo: 'CANCELACION' });
    expect(mal.status).toBe(422);

    const estado = await request(app).get(`${API}/creditos/${id}/estado-cuenta`);
    const res = await pagar(id, { monto: estado.body.data.saldo_para_cancelar, tipo: 'CANCELACION' });
    expect(res.status).toBe(201);
    expect(res.body.data.credito).toMatchObject({ estado: 'CANCELADO', saldo_pendiente: 0 });
  });
});

describe('GET /creditos/:id/estado-cuenta', () => {
  test('muestra cuotas vencidas, mora y el monto mínimo', async () => {
    const { body } = await crearCredito({ monto: 5000, plazo_meses: 6, tasa_anual: 18, fecha_desembolso: sumarMeses(hoy(), -3) });
    await pagar(body.data.id, { monto: 500 });

    const res = await request(app).get(`${API}/creditos/${body.data.id}/estado-cuenta`);
    const ec = res.body.data;

    expect(res.status).toBe(200);
    expect(ec.cuotas_vencidas).toBeGreaterThanOrEqual(2);
    expect(ec.dias_mora).toBeGreaterThan(0);
    expect(ec.saldo_capital_pendiente).toBeLessThan(5000); // el pago bajó capital después del interés
    expect(ec.monto_minimo_a_pagar).toBeGreaterThanOrEqual(ec.monto_vencido);
  });

  test('responde 404 si el crédito no existe', async () => {
    const res = await request(app).get(`${API}/creditos/999999/estado-cuenta`);
    expect(res.status).toBe(404);
  });
});

describe('Listados y reportes', () => {
  test('historial del cliente con filtro y paginación', async () => {
    const res = await request(app).get(`${API}/clientes/1/creditos?estado=CANCELADO&page=1&limit=2`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(2);
    expect(res.body.data.every((c) => c.cliente_id === 1 && c.estado === 'CANCELADO')).toBe(true);
    expect(res.body.paginacion).toMatchObject({ page: 1, limit: 2 });
  });

  test('historial de un cliente inexistente responde 404', async () => {
    const res = await request(app).get(`${API}/clientes/9999/creditos`);
    expect(res.status).toBe(404);
  });

  test('el listado general ordena por días de mora', async () => {
    const res = await request(app).get(`${API}/creditos?sort=dias_mora&order=desc&limit=100`);
    const dias = res.body.data.map((c) => c.dias_mora);

    expect(res.status).toBe(200);
    expect(dias).toEqual([...dias].sort((a, b) => b - a));
  });

  test('el resumen trae métricas, 4 estados y 6 meses', async () => {
    const res = await request(app).get(`${API}/reportes/resumen`);

    expect(res.status).toBe(200);
    expect(res.body.data.distribucion_estado).toHaveLength(4);
    expect(res.body.data.colocaciones_mensuales).toHaveLength(6);
    expect(res.body.data.metricas.creditos_en_mora).toBeGreaterThan(0);
  });

  test('el reporte de mora agrupa en 4 buckets', async () => {
    const res = await request(app).get(`${API}/reportes/mora`);

    expect(res.status).toBe(200);
    expect(res.body.data.buckets.map((b) => b.bucket)).toEqual(['1-30', '31-60', '61-90', '90+']);
    expect(res.body.data.total.creditos).toBeGreaterThan(0);
  });
});

describe('Filtros vacíos', () => {
  test('un filtro vacío (?estado=&q=) se trata como "sin filtro"', async () => {
    const lista = await request(app).get(`${API}/creditos?estado=&q=`);
    const historial = await request(app).get(`${API}/clientes/1/creditos?estado=`);

    expect(lista.status).toBe(200);
    expect(historial.status).toBe(200);
  });
});
