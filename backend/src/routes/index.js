
const { Router } = require('express');
const { sequelize } = require('../models');

const router = Router();


router.get('/health', async (req, res) => {
  await sequelize.authenticate();
  res.json({ success: true, data: { api: 'ok', baseDeDatos: 'ok' } });
});


module.exports = router;
