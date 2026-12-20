-- =============================================================
-- Datos de ejemplo: solo clientes.
-- Los créditos NO se insertan aquí a mano: su plan de pagos lo calcula
-- el backend. Se crearán con un script de Node que usa el mismo servicio
-- de amortización que el endpoint POST /api/v1/creditos.
-- Ejecutar:  mysql -u root -p < seed.sql
-- =============================================================

USE somos_credito;

INSERT INTO clientes (nombre, dpi, telefono, fecha_nacimiento) VALUES
  ('Ana Lucía Pérez',       '2547896320101', '5512-3344', '1990-03-14'),
  ('Carlos Méndez',         '1987456320108', '4421-9087', '1985-07-02'),
  ('María José López',      '3021456987012', '5698-1122', '1993-11-25'),
  ('José Antonio García',   '2654789123015', '3345-7788', '1978-01-30'),
  ('Lucía Hernández',       '1478523690101', '5023-4567', '1999-05-18'),
  ('Pedro Ramírez',         '2369874510109', '4789-3210', '1982-09-09'),
  ('Sofía Castillo',        '3698521470117', '5567-8901', '1995-12-03'),
  ('Diego Morales',         '1593574860104', '4012-6655', '1988-04-21');
