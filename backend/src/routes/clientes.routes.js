const { Router } = require('express');
const validate = require('../middlewares/validate');
const schemas = require('../validators/creditos.schema');
const controller = require('../controllers/clientes.controller');

const router = Router();

router.get(
  '/:clienteId/creditos',
  validate({ params: schemas.clienteParams, query: schemas.historial }),
  controller.historialCreditos
);

module.exports = router;
