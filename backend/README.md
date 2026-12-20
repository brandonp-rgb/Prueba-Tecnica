# Backend — API de gestión de créditos

Node.js + Express 5 + Sequelize + MySQL. Validación con Joi. Pruebas con Jest y Supertest.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Arranca la API y la reinicia sola cuando guardas un archivo |
| `npm start` | Arranca la API |
| `npm test` | Corre las pruebas (usa su propia base `somos_credito_test`) |
| `npm run seed` | Crea 18 créditos de ejemplo (solo si no hay créditos; `-- --force` para rehacerlos) |

## Cómo está organizado

Cada petición pasa por las capas en este orden:

1. **routes/** — la ruta y qué validación aplica
2. **middlewares/validate.js** — revisa los datos con el esquema de Joi
3. **controllers/** — recibe la petición, llama al service y responde. Sin reglas de negocio
4. **services/** — las reglas del negocio
5. **models/** — las tablas, con Sequelize

Si algo falla en cualquier capa, el error llega a **middlewares/errorHandler.js** y sale con el formato `{ success, error, message }`.

```
src/
├── app.js                  Arma Express (las pruebas lo usan sin abrir puerto)
├── server.js               Conecta a MySQL, arranca el servidor y el job de mora
├── config/                 Variables de entorno y conexión a MySQL
├── models/                 Cliente, Credito, PlanPago, Pago y sus relaciones
├── validators/             Esquemas de Joi y mensajes en español
├── middlewares/            Validación y manejo central de errores
├── controllers/            creditos, clientes, reportes
├── routes/                 Rutas bajo /api/v1
├── services/
│   ├── amortizacion.service.js   Plan de pagos (sistema francés + ajuste de la última cuota)
│   ├── saldos.service.js         Saldo, intereses, mora y estado de cuenta desde el plan de pagos
│   ├── creditos.service.js       Crear, consultar, estado de cuenta y listados
│   ├── pagos.service.js          Pagos con transacción, bloqueo e idempotencia
│   ├── estados.service.js        Marca cuotas VENCIDAS y créditos en MORA
│   └── reportes.service.js       Resumen del dashboard y reporte de mora (en SQL)
├── jobs/estados.job.js     Actualiza la mora de toda la cartera al arrancar y cada hora
└── utils/                  AppError, dinero (centavos) y fechas (hora de Guatemala)
scripts/seed-creditos.js    Datos de ejemplo
tests/
├── unit/                   Amortización y fechas
└── integration/            Endpoints contra MySQL
```

## Ejemplos

Crear un crédito:

```bash
curl -X POST http://localhost:3000/api/v1/creditos \
  -H "Content-Type: application/json" \
  -d '{ "cliente_id": 1, "monto": 10000, "plazo_meses": 12, "tasa_anual": 24 }'
```

`fecha_desembolso` es opcional (por defecto, hoy). Sirve para registrar créditos que se desembolsaron antes.

Registrar un pago:

```bash
curl -X POST http://localhost:3000/api/v1/creditos/1/pagos \
  -H "Content-Type: application/json" \
  -d '{ "monto": 945.60, "tipo": "CUOTA", "idempotency_key": "pago-abc-123" }'
```

Listado para el dashboard (todos los parámetros son opcionales):

```
GET /api/v1/creditos?page=1&limit=10&sort=dias_mora&order=desc&estado=MORA&q=Carlos
```

`sort` acepta: `id`, `cliente`, `monto`, `cuota`, `estado`, `saldo`, `dias_mora`, `fecha_desembolso`. `q` busca por nombre del cliente o por ID del crédito.

## Por qué el dinero se calcula en centavos

Todas las cuentas se hacen con números enteros de centavos (`utils/dinero.js`) y se convierten a quetzales solo al guardar o responder. Con decimales, JavaScript se equivoca (`0.1 + 0.2 = 0.30000000000000004`) y un crédito podría quedar con saldo `0.0000001` y no cancelarse nunca (ver Fragmento B).
