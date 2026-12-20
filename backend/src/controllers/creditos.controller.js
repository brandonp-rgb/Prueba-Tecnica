
const creditosService = require('../services/creditos.service');
const pagosService = require('../services/pagos.service');

const crear = async (req, res) => {
  const credito = await creditosService.crearCredito(req.body);
  res.status(201).json({ success: true, data: credito });
};

const listar = async (req, res) => {
  const { data, paginacion } = await creditosService.listarCreditos(req.validatedQuery);
  res.json({ success: true, data, paginacion });
};

const obtener = async (req, res) => {
  const credito = await creditosService.obtenerCredito(req.params.id);
  res.json({ success: true, data: credito });
};

const estadoCuenta = async (req, res) => {
  const estado = await creditosService.obtenerEstadoCuenta(req.params.id);
  res.json({ success: true, data: estado });
};

const registrarPago = async (req, res) => {
  const resultado = await pagosService.registrarPago(req.params.id, req.body);
  // Un pago repetido (misma llave de idempotencia) responde 200 con el pago original
  res.status(resultado.repetido ? 200 : 201).json({ success: true, data: resultado });
};

module.exports = { crear, listar, obtener, estadoCuenta, registrarPago };
