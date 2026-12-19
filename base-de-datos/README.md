# Base de datos — MySQL 8

| Archivo | Qué hace |
| --- | --- |
| `schema.sql` | Crea la base `somos_credito` y las tablas `clientes`, `creditos`, `plan_pagos` y `pagos` |
| `seed.sql` | Inserta clientes de ejemplo |

## Requisitos

MySQL Community Server 8.0.16 o superior, instalado en la máquina local (las restricciones `CHECK` se aplican desde esa versión).

## Cómo crearla

```bash
mysql -u root -p < schema.sql
mysql -u root -p < seed.sql
```

## Decisiones de diseño

- **Dinero en `DECIMAL(12,2)`**, nunca `FLOAT`: los decimales flotantes pierden centavos.
- **El saldo pendiente no se guarda en `creditos`**: se calcula desde `plan_pagos` (monto − capital pagado). Así no hay dos lugares que puedan contradecirse.
- **Campos extra en `plan_pagos`**: `capital`, `interes` y `saldo` permiten armar el estado de cuenta con sumas simples; `monto_pagado` permite pagos parciales de una cuota.
- **`cuota_mensual` en `creditos`**: la tabla del dashboard muestra la cuota sin tener que leer el plan de pagos.
- **`idempotency_key` en `pagos`**: si el mismo pago llega dos veces (doble clic o reintento), la base de datos rechaza el duplicado.
- **Restricciones `CHECK`**: monto > 0, plazo de 3 a 60 meses y tasa de 5 a 40 %. Son una segunda línea de defensa; la validación principal está en el backend.
- **Índices** pensados para las consultas reales: historial por cliente y estado, métricas por estado, colocaciones por fecha y búsqueda de cuotas vencidas.
