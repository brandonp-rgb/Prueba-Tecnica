// Antes de cargar la app, apunta a la base de pruebas.
// dotenv no sobreescribe variables que ya existen, así que esta gana.
process.env.DB_NAME = process.env.DB_NAME_TEST || 'somos_credito_test';
