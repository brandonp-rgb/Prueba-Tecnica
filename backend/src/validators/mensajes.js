// Mensajes de error de Joi en español
module.exports = {
  'any.required': '{{#label}} es obligatorio',
  'any.only': '{{#label}} debe ser uno de: {{#valids}}',
  'number.base': '{{#label}} debe ser un número',
  'number.integer': '{{#label}} debe ser un número entero',
  'number.positive': '{{#label}} debe ser mayor a 0',
  'number.min': '{{#label}} debe ser mayor o igual a {{#limit}}',
  'number.max': '{{#label}} debe ser menor o igual a {{#limit}}',
  'number.precision': '{{#label}} puede tener máximo {{#limit}} decimales',
  'string.base': '{{#label}} debe ser texto',
  'string.max': '{{#label}} puede tener máximo {{#limit}} caracteres',
  'string.empty': '{{#label}} no puede estar vacío',
  'date.base': '{{#label}} debe ser una fecha válida',
  'date.format': '{{#label}} debe tener el formato YYYY-MM-DD',
  'date.max': '{{#label}} no puede ser una fecha futura',
};
