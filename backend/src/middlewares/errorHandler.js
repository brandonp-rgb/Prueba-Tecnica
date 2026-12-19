const { ValidationError, UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');
const AppError = require('../utils/AppError');

// Ruta que no existe -> 404
const notFound = (req, res, next) => {
  next(AppError.notFound(`La ruta ${req.method} ${req.originalUrl} no existe`));
};

const traducirError = (err) => {
  if (err instanceof AppError) return err;
  if (err instanceof UniqueConstraintError) return AppError.conflict('El registro ya existe');
  if (err instanceof ForeignKeyConstraintError) return AppError.badRequest('El registro relacionado no existe');
  if (err instanceof ValidationError) return AppError.badRequest(err.errors.map((e) => e.message).join(', '));
  if (err.type === 'entity.parse.failed') return AppError.badRequest('El cuerpo de la petición no es un JSON válido');
  return null;
};


const errorHandler = (err, req, res, next) => {
  const conocido = traducirError(err);

  if (!conocido) {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
    return res.status(500).json({
      success: false,
      error: 'INTERNAL_ERROR',
      message: 'Ocurrió un error inesperado. Intenta de nuevo más tarde.',
    });
  }

  const body = { success: false, error: conocido.code, message: conocido.message };
  if (conocido.details) body.details = conocido.details;
  return res.status(conocido.statusCode).json(body);
};

module.exports = { notFound, errorHandler };
