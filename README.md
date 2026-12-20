# Prueba Técnica — Somos Crédito

Este repo tiene mi solución a la prueba técnica para la plaza Senior. Son 4 partes:

1. **Backend**: una API para manejar créditos, pagos y estados de cuenta.
2. **Frontend**: un dashboard para ver la cartera de créditos.
3. **Code review**: revisión de 4 pedazos de código con errores.
4. **Preguntas de análisis**: respuestas sobre diseño y arquitectura.

---

## ¿Qué hay en cada carpeta?

```
Prueba-Tecnica/
├── base-de-datos/   Scripts para crear la base de datos en MySQL
├── backend/         La API (Node.js + Express + Sequelize)
├── frontend/        El dashboard (React)
├── code-review/     El análisis de los 4 fragmentos de código (sección 3)
└── respuestas/      Las respuestas a las preguntas de diseño (sección 4)
```

Cada carpeta tiene su propio README con más detalle.

---

## Lo que necesitas tener instalado

| Programa | Versión | Para qué |
| --- | --- | --- |
| [Node.js](https://nodejs.org) | 18 o más nueva (yo usé la 24) | Correr el backend y el frontend |
| [MySQL](https://dev.mysql.com/downloads/installer/) | 8.0.16 o más nueva | La base de datos |
| [Git](https://git-scm.com) | La que sea | Bajar el proyecto |

---



### 2. Crear la base de datos


- `schema.sql` crea la base `somos_credito` con sus 4 tablas.
- `seed.sql` mete 8 clientes de prueba.


### 3. Levantar el backend

```bash
cd backend
npm install
cp .env.example .env     # luego abre .env y pon tu contraseña de MySQL
npm run seed             # opcional: crea 18 créditos de ejemplo en todos los estados
npm run dev
```

La API queda en `http://localhost:3000/api/v1`. Para revisar que todo responde: `http://localhost:3000/api/v1/health`.

Para correr las pruebas:

```bash
npm test
```

Las pruebas crean su propia base (`somos_credito_test`) con los mismos scripts de `base-de-datos/`, así que no tocan tus datos. Son 28: cálculo de cuotas, fechas, y los endpoints contra MySQL de verdad (incluidos pagos al mismo tiempo).

> `npm run seed` no hace nada si ya hay créditos. Para borrarlos y volver a crearlos: `npm run seed -- --force`.

### 4. Levantar el frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Abre `http://localhost:5173` en el navegador. El backend tiene que estar corriendo (paso 3).

Qué vas a ver:

- **Resumen de cartera** (`/`): tarjetas con los totales, una gráfica por estado, otra de colocaciones de los últimos 6 meses y la tabla de créditos (con búsqueda, filtro, orden y páginas).
- **Detalle de crédito** (`/credito/:id`, al hacer clic en una fila): estado de cuenta, plan de pagos con colores y formulario para registrar pagos. Al confirmar un pago, todo se actualiza solo.

Las decisiones del frontend (dónde vive el estado, cómo se actualiza tras un pago, etc.) están en [`frontend/README.md`](frontend/README.md).

---

## Variables de entorno


**Backend** (`backend/.env`):

| Variable | Ejemplo | Qué es |
| --- | --- | --- |
| `PORT` | `3000` | Puerto de la API |
| `DB_HOST` | `localhost` | Dónde está MySQL |
| `DB_PORT` | `3306` | Puerto de MySQL |
| `DB_NAME` | `somos_credito` | Nombre de la base |
| `DB_USER` | `root` | Usuario de MySQL |
| `DB_PASSWORD` | `tu_password_aqui` | Contraseña de MySQL |

**Frontend** (`frontend/.env`):

| Variable | Ejemplo | Qué es |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:3000/api/v1` | Dónde está la API |

---

## Endpoints de la API

| Método | Ruta | Qué hace |
| --- | --- | --- |
| `POST` | `/api/v1/creditos` | Crea un crédito y arma su plan de pagos |
| `GET` | `/api/v1/creditos/:id` | Trae un crédito con su saldo y su plan de pagos |
| `GET` | `/api/v1/clientes/:clienteId/creditos` | Historial de créditos de un cliente (con filtro y páginas) |
| `POST` | `/api/v1/creditos/:id/pagos` | Registra un pago |
| `GET` | `/api/v1/creditos/:id/estado-cuenta` | Saldo, intereses, cuotas pagadas y vencidas, próxima cuota |
| `GET` | `/api/v1/creditos` | **Extra mío:** lista de todos los créditos para la tabla del dashboard |
| `GET` | `/api/v1/reportes/resumen` | **Extra mío:** números para las tarjetas y gráficas del dashboard |
| `GET` | `/api/v1/reportes/mora` | **Punto extra:** créditos en mora agrupados por días de atraso |

¿Por qué dos endpoint extas? Porque el dashboard necesita ver **todos** los créditos y sus totales, y los endpoints del enunciado solo traen un crédito o los de un cliente. Sumar todo en el servidor es mucho más rápido que bajar miles de créditos al navegador para sumarlos ahí.

Todos los errores salen con la misma forma:

```json
{ "success": false, "error": "NOT_FOUND", "message": "Crédito no encontrado" }
```

---

## Decisiones importantes (y por qué)

**¿Cómo calculo el saldo pendiente?**
Con la tabla `plan_pagos`, no con la fórmula. Saldo = lo que se prestó − el capital que ya se pagó. Así refleja lo que de verdad pasó (pagos parciales, abonos, redondeos) y se puede comprobar a mano.

**¿Qué pasa con los centavos del redondeo?**
Cada cuota se redondea a 2 decimales, y eso deja unos centavos sueltos al final. La **última cuota** se ajusta para cubrir exactamente lo que queda, así la suma del capital da justo el monto prestado.

**¿Por qué el dinero se guarda como `DECIMAL` y no `FLOAT`?**
Porque `FLOAT` guarda los decimales de forma aproximada y se pierden centavos (en JavaScript, `0.1 + 0.2` da `0.30000000000000004`).

**¿Por qué los pagos usan transacciones?**
Registrar un pago son varios pasos (guardar el pago, marcar cuotas, cerrar el crédito). La transacción hace que pasen todos o ninguno. Además bloquea el crédito mientras tanto, así dos pagos al mismo tiempo no se pisan.

**¿Cómo se aplica un pago?**

- Dentro de cada cuota, el dinero cubre **primero el interés y después el capital**.
- `CUOTA` y `ABONO` se reparten entre las cuotas pendientes, **de la más vieja a la más nueva**. Se aceptan pagos parciales. `ABONO` es un pago parcial o adelantado.
- `CANCELACION` liquida el crédito. Tiene que ser **exacto**: el capital que falta más el interés de las cuotas que ya vencieron o vencen hoy. El interés de meses que aún no llegan no se cobra. El monto exacto sale en `saldo_para_cancelar` del estado de cuenta.
- No se puede pagar más de lo que se debe, ni pagar un crédito `CANCELADO` o `ANULADO` (responde 422).

**¿Cómo evito que un pago se registre dos veces?**
Si el frontend manda `idempotency_key` en el pago y esa llave ya existe, la API devuelve el pago original (200) en vez de crear otro. Sirve para el doble clic y para los reintentos de red.

**¿Cuándo un crédito está en mora?**
Cuando tiene al menos una cuota sin pagar cuya fecha **ya pasó**. El mismo día del vencimiento todavía no es mora. Los días de atraso se cuentan en días de calendario (hora de Guatemala) desde la cuota vencida más antigua. Los estados guardados (`VENCIDA`, `MORA`) se actualizan al consultar o pagar un crédito, y para toda la cartera con un proceso que corre al arrancar y cada hora.

**¿Qué es el "monto mínimo a pagar"?**
Todo lo vencido más la próxima cuota. Es lo que el cliente necesita pagar para quedar al día.

**¿Qué agregué a las tablas?**

- `plan_pagos`: `capital`, `interes`, `saldo` y `monto_pagado`, para armar el estado de cuenta fácil y aceptar pagos parciales.
- `creditos`: `cuota_mensual`, para mostrarla en la tabla del dashboard sin tener que leer el plan de pagos.
- `pagos`: `idempotency_key`, para que un doble clic no registre el mismo pago dos veces.

---


## Lo que mejoraría con más tiempo

- **Login y permisos**: ahora cualquiera puede ver cualquier crédito. En producción haría falta saber quién es el usuario y qué puede ver.
- **Sacar a un cron aparte** el proceso que marca cuotas vencidas y créditos en mora (hoy corre dentro de la API cada hora).
- **Abono a capital con recálculo del plan**: hoy un abono adelanta cuotas; en un sistema real el cliente podría elegir bajar la cuota o el plazo.
- **Pruebas en el frontend** (componentes y el flujo de pago con Testing Library).
- **Dividir el bundle** del frontend: Recharts pesa bastante; se podría cargar aparte.
