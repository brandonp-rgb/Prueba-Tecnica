# Backend — API de gestión de créditos

API REST en Node.js + Express + Sequelize (MySQL).

Estructura prevista (en capas):

- `src/routes/` — define las rutas y qué controller las atiende
- `src/controllers/` — recibe la petición y devuelve la respuesta, sin lógica de negocio
- `src/services/` — reglas del negocio (amortización, pagos, mora)
- `src/models/` — modelos de Sequelize (tablas)
- `src/validators/` — esquemas de validación
- `src/middlewares/` — manejo centralizado de errores y validación
- `tests/` — pruebas de integración
