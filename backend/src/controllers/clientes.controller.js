const creditosService = require('../services/creditos.service');

const historialCreditos = async (req, res) => {
  const { cliente, data, paginacion } = await creditosService.listarCreditosDeCliente(
    req.params.clienteId,
    req.validatedQuery
  );
  res.json({ success: true, cliente, data, paginacion });
};

module.exports = { historialCreditos };
