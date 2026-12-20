
const { Router } = require('express');
const { sequelize } = require('../models');
const creditosRoutes = require('./creditos.routes');
const clientesRoutes = require('./clientes.routes');
const reportesRoutes = require('./reportes.routes');

const router = Router();


router.get('/health', async (req, res) => {
  await sequelize.authenticate();
  res.json({ success: true, data: { api: 'ok', baseDeDatos: 'ok' } });
});

router.use('/creditos', creditosRoutes);
router.use('/clientes', clientesRoutes);
router.use('/reportes', reportesRoutes);

module.exports = router;
