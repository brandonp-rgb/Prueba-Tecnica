
DROP DATABASE IF EXISTS somos_credito;
CREATE DATABASE somos_credito
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE somos_credito;

-- -------------------------------------------------------------
-- clientes: datos básicos de cada persona
-- -------------------------------------------------------------
CREATE TABLE clientes (
  id               INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  nombre           VARCHAR(150)  NOT NULL,
  dpi              CHAR(13)      NOT NULL,          
  telefono         VARCHAR(20)   NULL,
  fecha_nacimiento DATE          NOT NULL,
  created_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_clientes_dpi (dpi),
  KEY idx_clientes_nombre (nombre)                  -- búsqueda por nombre en el dashboard
);

-- -------------------------------------------------------------
-- creditos: un préstamo de un cliente
-- -------------------------------------------------------------
CREATE TABLE creditos (
  id               INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  cliente_id       INT UNSIGNED  NOT NULL,
  monto            DECIMAL(12,2) NOT NULL,
  plazo_meses      TINYINT UNSIGNED NOT NULL,
  tasa_anual       DECIMAL(5,2)  NOT NULL,
  cuota_mensual    DECIMAL(12,2) NOT NULL,          -- campo extra: la tabla del dashboard muestra la cuota
  estado           ENUM('ACTIVO','MORA','CANCELADO','ANULADO') NOT NULL DEFAULT 'ACTIVO',
  fecha_desembolso DATE          NOT NULL,
  created_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_creditos_cliente_estado (cliente_id, estado),   -- historial por cliente con filtro
  KEY idx_creditos_estado (estado),                       -- métricas por estado
  KEY idx_creditos_desembolso (fecha_desembolso),         -- colocaciones por mes
  CONSTRAINT fk_creditos_cliente FOREIGN KEY (cliente_id) REFERENCES clientes (id),
  CONSTRAINT chk_creditos_monto CHECK (monto > 0),
  CONSTRAINT chk_creditos_plazo CHECK (plazo_meses BETWEEN 3 AND 60),
  CONSTRAINT chk_creditos_tasa  CHECK (tasa_anual BETWEEN 5 AND 40)
);

-- -------------------------------------------------------------
-- plan_pagos: una fila por cuota, generada al desembolsar
-- Campos extra:
--   capital, interes  -> cuánto de la cuota baja la deuda y cuánto es ganancia
--   saldo             -> saldo de capital que queda después de esta cuota
--   monto_pagado      -> permite pagos parciales de una cuota
--   fecha_pago        -> cuándo se completó la cuota
-- -------------------------------------------------------------
CREATE TABLE plan_pagos (
  id                INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  credito_id        INT UNSIGNED  NOT NULL,
  numero_cuota      TINYINT UNSIGNED NOT NULL,
  fecha_vencimiento DATE          NOT NULL,
  monto_cuota       DECIMAL(12,2) NOT NULL,
  capital           DECIMAL(12,2) NOT NULL,
  interes           DECIMAL(12,2) NOT NULL,
  saldo             DECIMAL(12,2) NOT NULL,
  monto_pagado      DECIMAL(12,2) NOT NULL DEFAULT 0,
  estado            ENUM('PENDIENTE','PAGADA','VENCIDA') NOT NULL DEFAULT 'PENDIENTE',
  fecha_pago        DATE          NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_plan_credito_cuota (credito_id, numero_cuota),  -- no puede repetirse cuota
  KEY idx_plan_estado_vencimiento (estado, fecha_vencimiento),  -- buscar cuotas vencidas
  CONSTRAINT fk_plan_credito FOREIGN KEY (credito_id) REFERENCES creditos (id) ON DELETE CASCADE,
  CONSTRAINT chk_plan_pagado CHECK (monto_pagado >= 0 AND monto_pagado <= monto_cuota)
);

-- -------------------------------------------------------------
-- pagos: cada pago recibido
-- Campo extra: idempotency_key -> evita registrar dos veces el mismo pago
-- -------------------------------------------------------------
CREATE TABLE pagos (
  id               INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  credito_id       INT UNSIGNED  NOT NULL,
  monto            DECIMAL(12,2) NOT NULL,
  fecha_pago       DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  tipo             ENUM('CUOTA','ABONO','CANCELACION') NOT NULL,
  idempotency_key  VARCHAR(64)   NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pagos_idempotency (idempotency_key),
  KEY idx_pagos_credito (credito_id),
  CONSTRAINT fk_pagos_credito FOREIGN KEY (credito_id) REFERENCES creditos (id),
  CONSTRAINT chk_pagos_monto CHECK (monto > 0)
);
