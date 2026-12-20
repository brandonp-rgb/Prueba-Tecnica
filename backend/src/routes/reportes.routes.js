const { Router } = require('express');
const controller = require('../controllers/reportes.controller');

const router = Router();

router.get('/resumen', controller.resumen);
router.get('/mora', controller.mora);

module.exports = router;
