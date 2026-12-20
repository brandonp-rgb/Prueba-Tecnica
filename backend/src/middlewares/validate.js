// Valida body, params o query con un esquema de Joi antes de llegar al controller.
const AppError = require('../utils/AppError');
const mensajes = require('../validators/mensajes');

const validate = (schemas) => (req, res, next) => {
  const errores = [];

  for (const parte of ['params', 'query', 'body']) {
    if (!schemas[parte]) continue;

    const { error, value } = schemas[parte].validate(req[parte] ?? {}, {
      abortEarly: false, // juntar todos los errores, no solo el primero
      stripUnknown: true, // ignorar campos que no están en el esquema
      convert: true,
      messages: mensajes,
      errors: { wrap: { label: false } }, // "monto es obligatorio" en vez de '"monto" es obligatorio'
    });

    if (error) {
      errores.push(...error.details.map((d) => ({ campo: d.path.join('.'), mensaje: d.message })));
    } else if (parte === 'query') {
  
      req.validatedQuery = value;
    } else {
      req[parte] = value;
    }
  }

  if (errores.length > 0) {
    return next(AppError.badRequest('Los datos enviados no son válidos', errores));
  }
  return next();
};

module.exports = validate;
