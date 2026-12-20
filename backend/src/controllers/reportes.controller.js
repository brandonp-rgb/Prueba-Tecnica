const reportesService = require('../services/reportes.service');

const resumen = async (req, res) => {
  res.json({ success: true, data: await reportesService.resumen() });
};

const mora = async (req, res) => {
  res.json({ success: true, data: await reportesService.reporteMora() });
};

module.exports = { resumen, mora };
