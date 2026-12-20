# Frontend — Dashboard de cartera

React 18 + Vite + TanStack Query (React Query) + React Router + Recharts. Validación del formulario con Zod.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Arranca el dashboard en `http://localhost:5173` |
| `npm run build` | Genera la versión optimizada en `dist/` |

Necesita el backend corriendo. La dirección de la API va en `.env` (`VITE_API_URL`, ver `.env.example`).

## Vistas

- **`/` Resumen de cartera**: 4 tarjetas (activos, monto colocado, en mora, % de mora), gráfica de créditos por estado, gráfica de colocaciones de 6 meses y tabla paginada y ordenable. Tiene búsqueda por cliente o ID (con debounce) y filtro por estado. Al hacer clic en una fila se abre el detalle.
- **`/credito/:id` Detalle**: estado de cuenta (saldo, próxima cuota, cuotas vencidas, monto mínimo), plan de pagos con colores por estado y formulario de pago.

## Cómo está organizado

```
src/
├── api/            client.js (axios + mensajes de error) y creditos.api.js (una función por endpoint)
├── hooks/          Un hook de React Query por dato, useRegistrarPago y useDebounce
├── components/     MetricCard, StatusBadge, DataTable, ChartCard, PagoForm, Skeleton, ErrorState, EmptyState
│   └── charts/     DistribucionEstadoChart, ColocacionesChart
├── pages/          ResumenPage, CreditoDetallePage, NotFoundPage
└── utils/          formato (moneda y fechas), estados (colores y etiquetas), validacionPago (Zod)
```

El camino de un dato es siempre el mismo: **página → hook → función de `api/` → axios**. Los componentes nunca llaman a axios directo.

## Decisiones

**¿Dónde vive el estado?**

- **Datos del servidor** (créditos, resumen, estado de cuenta): en la caché de React Query. Es el "estado global" de la app. No hace falta Redux ni Context: React Query ya guarda, comparte y refresca los datos.
- **Estado de la tabla** (página, orden, filtro, búsqueda): en la **URL** (`?page=2&sort=dias_mora&order=desc`). Así el botón "atrás" funciona, al volver del detalle la tabla sigue donde estaba, y se puede compartir un enlace.
- **Estado del formulario**: local, con `useState`, porque solo le importa al formulario.

**¿Cómo se actualiza la vista después de un pago?**
`useRegistrarPago` invalida las consultas del crédito, su estado de cuenta, la tabla y el resumen. React Query las vuelve a pedir y la pantalla se redibuja sola, sin recargar.

**¿Cómo se evita el pago doble?**
El botón se deshabilita mientras se envía, y cada pago lleva una `idempotency_key` (un UUID). Si la petición se reintenta, el backend reconoce la llave y no registra el pago otra vez.

**Errores, carga y vacío**
Cada sección muestra un *skeleton* mientras carga, un mensaje con el texto que manda el backend y un botón "Reintentar" si falla, y un mensaje claro si no hay datos. Los errores 4xx (por ejemplo, un crédito que no existe) no se reintentan solos.

**Fechas**
Llegan como texto `YYYY-MM-DD` y se formatean sin pasar por `new Date()`. Así la zona horaria del navegador no cambia el día (el mismo problema del Fragmento A).

**Gráficas**
Las dos son de barras. En la de estados se comparan cantidades, y eso se lee mejor por altura que por ángulo en una dona. Cada estado usa el mismo color en toda la app (badges, tabla y gráfica) y siempre va con su nombre, nunca solo el color.

**Responsive**
A 1280 px: 4 tarjetas por fila y 2 gráficas lado a lado. Desde 1024 px para abajo (tablet a 768 px): 2 tarjetas por fila, gráficas una debajo de otra, y la tabla se puede deslizar de lado.
