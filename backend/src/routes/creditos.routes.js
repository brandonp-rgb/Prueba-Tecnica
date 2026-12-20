const { Router } = require('express');
const validate = require('../middlewares/validate');
const schemas = require('../validators/creditos.schema');
const controller = require('../controllers/creditos.controller');

const router = Router();

router.get('/', validate({ query: schemas.listarCreditos }), controller.listar);
router.post('/', validate({ body: schemas.crearCredito }), controller.crear);
router.get('/:id', validate({ params: schemas.idParams }), controller.obtener);
router.get('/:id/estado-cuenta', validate({ params: schemas.idParams }), controller.estadoCuenta);
router.post(
  '/:id/pagos',
  validate({ params: schemas.idParams, body: schemas.registrarPago }),
  controller.registrarPago
);

module.exports = router;
