-- ============================================================================
-- DELY VELOZ EXPRESS (DVC) - Base de Datos MariaDB
-- Motor: InnoDB | Charset: utf8mb4 | Collation: utf8mb4_unicode_ci
-- Regla estricta: NO existen proveedores; los clientes corporativos son CONVENIOS.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `DVC`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `DVC`;

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------------------------------------------------------
-- 1. SEDES (Juliaca sede principal sectores 1-4 por Ubigeo, Azángaro, Lampa)
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS `movimientos_caja`;
DROP TABLE IF EXISTS `registro_llamadas`;
DROP TABLE IF EXISTS `historial_estados_encomienda`;
DROP TABLE IF EXISTS `encomiendas`;
DROP TABLE IF EXISTS `pagos_convenios`;
DROP TABLE IF EXISTS `liquidaciones_motorizados`;
DROP TABLE IF EXISTS `liquidaciones_caja`;
DROP TABLE IF EXISTS `tarifas_envio`;
DROP TABLE IF EXISTS `consultas_api_cache`;
DROP TABLE IF EXISTS `clientes`;
DROP TABLE IF EXISTS `motorizados`;
DROP TABLE IF EXISTS `permisos_usuario`;
DROP TABLE IF EXISTS `usuarios`;
DROP TABLE IF EXISTS `convenios`;
DROP TABLE IF EXISTS `roles`;
DROP TABLE IF EXISTS `sedes`;

CREATE TABLE `sedes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo` VARCHAR(20) NOT NULL,
  `nombre` VARCHAR(100) NOT NULL,
  `ciudad` VARCHAR(60) NOT NULL,
  `sector` TINYINT UNSIGNED NULL COMMENT '1-4 para Juliaca por Ubigeo; NULL para sedes provinciales',
  `ubigeo` CHAR(6) NOT NULL,
  `zona_cobertura` VARCHAR(255) NULL,
  `es_sede_principal` BOOLEAN NOT NULL DEFAULT FALSE,
  `direccion` VARCHAR(200) NULL,
  `telefono` VARCHAR(20) NULL,
  `estado` ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sedes_codigo` (`codigo`),
  KEY `idx_sedes_ubigeo` (`ubigeo`),
  KEY `idx_sedes_ciudad_sector` (`ciudad`, `sector`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 2. ROLES (SuperAdmin, Admin/Central, Caja, Motorizado, Convenio)
-- ----------------------------------------------------------------------------
CREATE TABLE `roles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `nombre` VARCHAR(50) NOT NULL,
  `slug` VARCHAR(30) NOT NULL,
  `descripcion` VARCHAR(255) NULL,
  `estado` ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_roles_slug` (`slug`),
  UNIQUE KEY `uk_roles_nombre` (`nombre`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. CONVENIOS (Empresas/tiendas que envían paquetes a sus clientes finales)
-- ----------------------------------------------------------------------------
CREATE TABLE `convenios` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ruc` CHAR(11) NOT NULL,
  `razon_social` VARCHAR(150) NOT NULL,
  `nombre_comercial` VARCHAR(150) NOT NULL,
  `direccion_fiscal` VARCHAR(255) NULL,
  `ubigeo` CHAR(6) NULL,
  `telefono` VARCHAR(20) NULL,
  `email` VARCHAR(120) NULL,
  `contacto_nombre` VARCHAR(120) NULL,
  `contacto_telefono` VARCHAR(20) NULL,
  `sede_origen_id` INT UNSIGNED NOT NULL,
  `categoria` ENUM('A', 'B', 'C') NOT NULL DEFAULT 'C' COMMENT 'Categoría comercial para tarifas preferenciales por sede/ubigeo',
  `tarifa_base_envio` DECIMAL(10,2) NOT NULL DEFAULT 8.00,
  `porcentaje_comision_agencia` DECIMAL(5,2) NOT NULL DEFAULT 0.00 COMMENT 'Comision adicional sobre recaudo COD si aplica',
  `modalidad_pago` ENUM('contraentrega', 'prepago', 'credito_semanal', 'mensual') NOT NULL DEFAULT 'contraentrega',
  `banco` VARCHAR(60) NULL,
  `numero_cuenta` VARCHAR(40) NULL,
  `cci` VARCHAR(30) NULL,
  `estado` ENUM('activo', 'inactivo', 'suspendido') NOT NULL DEFAULT 'activo',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_convenios_ruc` (`ruc`),
  KEY `idx_convenios_sede` (`sede_origen_id`),
  CONSTRAINT `fk_convenios_sede` FOREIGN KEY (`sede_origen_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. USUARIOS
-- ----------------------------------------------------------------------------
CREATE TABLE `usuarios` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `rol_id` INT UNSIGNED NOT NULL,
  `sede_id` INT UNSIGNED NULL COMMENT 'NULL permitido para SuperAdmin multi-sede',
  `convenio_id` INT UNSIGNED NULL COMMENT 'Obligatorio cuando rol es Convenio para aislar sus pedidos',
  `dni` CHAR(8) NOT NULL,
  `nombres` VARCHAR(100) NOT NULL,
  `apellidos` VARCHAR(100) NOT NULL,
  `email` VARCHAR(120) NOT NULL,
  `telefono` VARCHAR(20) NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `ultimo_acceso` DATETIME NULL,
  `estado` ENUM('activo', 'inactivo', 'suspendido') NOT NULL DEFAULT 'activo',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_usuarios_dni` (`dni`),
  UNIQUE KEY `uk_usuarios_email` (`email`),
  KEY `idx_usuarios_rol` (`rol_id`),
  KEY `idx_usuarios_sede` (`sede_id`),
  KEY `idx_usuarios_convenio` (`convenio_id`),
  CONSTRAINT `fk_usuarios_rol` FOREIGN KEY (`rol_id`) REFERENCES `roles` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_usuarios_sede` FOREIGN KEY (`sede_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `fk_usuarios_convenio` FOREIGN KEY (`convenio_id`) REFERENCES `convenios` (`id`) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. PERMISOS_USUARIO (Casillas booleanas granulares por usuario)
-- ----------------------------------------------------------------------------
CREATE TABLE `permisos_usuario` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` INT UNSIGNED NOT NULL,
  `puede_ver_dashboard` BOOLEAN NOT NULL DEFAULT FALSE,
  `puede_crear_encomienda` BOOLEAN NOT NULL DEFAULT FALSE,
  `puede_editar_encomienda` BOOLEAN NOT NULL DEFAULT FALSE,
  `puede_anular_encomienda` BOOLEAN NOT NULL DEFAULT FALSE,
  `puede_asignar_motorizado` BOOLEAN NOT NULL DEFAULT FALSE,
  `puede_cambiar_estado_entrega` BOOLEAN NOT NULL DEFAULT FALSE,
  `puede_gestionar_convenios` BOOLEAN NOT NULL DEFAULT FALSE,
  `puede_gestionar_motorizados` BOOLEAN NOT NULL DEFAULT FALSE,
  `puede_abrir_cerrar_caja` BOOLEAN NOT NULL DEFAULT FALSE,
  `puede_registrar_pagos_convenio` BOOLEAN NOT NULL DEFAULT FALSE,
  `puede_liquidar_motorizados` BOOLEAN NOT NULL DEFAULT FALSE,
  `puede_consultar_reniec_sunat` BOOLEAN NOT NULL DEFAULT FALSE,
  `puede_ver_reportes` BOOLEAN NOT NULL DEFAULT FALSE,
  `puede_gestionar_usuarios` BOOLEAN NOT NULL DEFAULT FALSE,
  `puede_configurar_sedes` BOOLEAN NOT NULL DEFAULT FALSE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_permisos_usuario` (`usuario_id`),
  CONSTRAINT `fk_permisos_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. MOTORIZADOS (Contratados sueldo_fijo 100% empresa vs comision_70_30)
-- ----------------------------------------------------------------------------
CREATE TABLE `motorizados` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `usuario_id` INT UNSIGNED NOT NULL,
  `sede_id` INT UNSIGNED NOT NULL,
  `tipo_contrato` ENUM('sueldo_fijo', 'comision_70_30') NOT NULL DEFAULT 'comision_70_30',
  `sueldo_base` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `porcentaje_motorizado` DECIMAL(5,2) NOT NULL DEFAULT 70.00 COMMENT '0.00 si es sueldo_fijo; 70.00 si es comision_70_30',
  `porcentaje_empresa` DECIMAL(5,2) NOT NULL DEFAULT 30.00 COMMENT '100.00 si es sueldo_fijo; 30.00 si es comision_70_30',
  `placa_vehiculo` VARCHAR(15) NULL,
  `tipo_vehiculo` ENUM('moto', 'motokar', 'furgon', 'auto') NOT NULL DEFAULT 'moto',
  `licencia_conducir` VARCHAR(30) NULL,
  `soat_vencimiento` DATE NULL,
  `disponible` BOOLEAN NOT NULL DEFAULT TRUE,
  `estado` ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_motorizados_usuario` (`usuario_id`),
  KEY `idx_motorizados_sede` (`sede_id`),
  CONSTRAINT `fk_motorizados_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_motorizados_sede` FOREIGN KEY (`sede_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 7. CLIENTES (Destinatarios finales y remitentes particulares)
-- ----------------------------------------------------------------------------
CREATE TABLE `clientes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `tipo_documento` ENUM('DNI', 'RUC', 'CE', 'PASAPORTE') NOT NULL DEFAULT 'DNI',
  `numero_documento` VARCHAR(15) NOT NULL,
  `nombres_razon_social` VARCHAR(180) NOT NULL,
  `telefono` VARCHAR(20) NOT NULL,
  `telefono_alternativo` VARCHAR(20) NULL,
  `email` VARCHAR(120) NULL,
  `direccion_principal` VARCHAR(255) NULL,
  `referencia` VARCHAR(255) NULL,
  `ubigeo` CHAR(6) NULL,
  `sede_destino_id` INT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_clientes_doc` (`tipo_documento`, `numero_documento`),
  KEY `idx_clientes_telefono` (`telefono`),
  KEY `idx_clientes_sede` (`sede_destino_id`),
  CONSTRAINT `fk_clientes_sede` FOREIGN KEY (`sede_destino_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 8. CONSULTAS_API_CACHE (Caché de consultas RENIEC y SUNAT)
-- ----------------------------------------------------------------------------
CREATE TABLE `consultas_api_cache` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `tipo_documento` ENUM('DNI', 'RUC') NOT NULL,
  `numero_documento` VARCHAR(11) NOT NULL,
  `fuente_api` VARCHAR(50) NOT NULL DEFAULT 'apis.net.pe',
  `nombre_completo_razon_social` VARCHAR(200) NOT NULL,
  `direccion` VARCHAR(255) NULL,
  `ubigeo` CHAR(6) NULL,
  `departamento` VARCHAR(80) NULL,
  `provincia` VARCHAR(80) NULL,
  `distrito` VARCHAR(80) NULL,
  `estado_contribuyente` VARCHAR(40) NULL,
  `condicion_contribuyente` VARCHAR(40) NULL,
  `payload_json` JSON NULL,
  `consultado_en` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expira_en` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_cache_tipo_num` (`tipo_documento`, `numero_documento`),
  KEY `idx_cache_expira` (`expira_en`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 9. TARIFAS_ENVIO
-- ----------------------------------------------------------------------------
CREATE TABLE `tarifas_envio` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sede_origen_id` INT UNSIGNED NOT NULL,
  `sede_destino_id` INT UNSIGNED NOT NULL,
  `ubigeo_destino` CHAR(6) NULL,
  `categoria` ENUM('GENERAL', 'A', 'B', 'C') NOT NULL DEFAULT 'GENERAL',
  `tipo_servicio` ENUM('express', 'normal', 'programado') NOT NULL DEFAULT 'normal',
  `tarifa_base` DECIMAL(10,2) NOT NULL DEFAULT 8.00,
  `peso_base_kg` DECIMAL(6,2) NOT NULL DEFAULT 1.00,
  `tarifa_kg_adicional` DECIMAL(10,2) NOT NULL DEFAULT 2.00,
  `activo` BOOLEAN NOT NULL DEFAULT TRUE,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tarifas_ruta_servicio_cat` (`sede_origen_id`, `sede_destino_id`, `tipo_servicio`, `categoria`),
  CONSTRAINT `fk_tarifas_origen` FOREIGN KEY (`sede_origen_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_tarifas_destino` FOREIGN KEY (`sede_destino_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 10. LIQUIDACIONES_CAJA (Arqueo diario de caja por sede y cajero)
-- ----------------------------------------------------------------------------
CREATE TABLE `liquidaciones_caja` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sede_id` INT UNSIGNED NOT NULL,
  `usuario_caja_id` INT UNSIGNED NOT NULL,
  `fecha_arqueo` DATE NOT NULL,
  `monto_apertura` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total_ingresos_efectivo` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total_ingresos_digital` DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT 'Yape, Plin, Transferencia, POS',
  `total_egresos` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `saldo_esperado_efectivo` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `saldo_real_contado` DECIMAL(10,2) NULL,
  `diferencia` DECIMAL(10,2) NULL,
  `estado` ENUM('abierta', 'cerrada', 'observada') NOT NULL DEFAULT 'abierta',
  `observaciones` TEXT NULL,
  `fecha_apertura` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `fecha_cierre` DATETIME NULL,
  `cerrado_por_id` INT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_caja_sede_usuario_fecha` (`sede_id`, `usuario_caja_id`, `fecha_arqueo`),
  CONSTRAINT `fk_caja_sede` FOREIGN KEY (`sede_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_caja_usuario` FOREIGN KEY (`usuario_caja_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_caja_cerrado_por` FOREIGN KEY (`cerrado_por_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 11. LIQUIDACIONES_MOTORIZADOS (Mixta: sueldo_fijo 100% empresa vs comision_70_30)
-- ----------------------------------------------------------------------------
CREATE TABLE `liquidaciones_motorizados` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo_liquidacion` VARCHAR(30) NOT NULL,
  `motorizado_id` INT UNSIGNED NOT NULL,
  `sede_id` INT UNSIGNED NOT NULL,
  `tipo_contrato_aplicado` ENUM('sueldo_fijo', 'comision_70_30') NOT NULL,
  `fecha_inicio` DATE NOT NULL,
  `fecha_fin` DATE NOT NULL,
  `cantidad_entregas` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_costo_envios` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total_cod_recaudado` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `monto_motorizado` DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '0 si es sueldo_fijo; 70% de envios si es comision_70_30',
  `monto_empresa` DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '100% si es sueldo_fijo; 30% de envios si es comision_70_30',
  `estado` ENUM('borrador', 'aprobada', 'pagada') NOT NULL DEFAULT 'borrador',
  `observaciones` TEXT NULL,
  `liquidado_por_id` INT UNSIGNED NOT NULL,
  `fecha_pago` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_liq_mot_codigo` (`codigo_liquidacion`),
  KEY `idx_liq_mot_motorizado` (`motorizado_id`),
  KEY `idx_liq_mot_sede` (`sede_id`),
  CONSTRAINT `fk_liq_mot_motorizado` FOREIGN KEY (`motorizado_id`) REFERENCES `motorizados` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_liq_mot_sede` FOREIGN KEY (`sede_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_liq_mot_usuario` FOREIGN KEY (`liquidado_por_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 12. PAGOS_CONVENIOS (Recibos y liquidaciones de cobranzas COD a convenios)
-- ----------------------------------------------------------------------------
CREATE TABLE `pagos_convenios` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `numero_recibo` VARCHAR(30) NOT NULL,
  `convenio_id` INT UNSIGNED NOT NULL,
  `sede_id` INT UNSIGNED NOT NULL,
  `fecha_inicio_periodo` DATE NOT NULL,
  `fecha_fin_periodo` DATE NOT NULL,
  `cantidad_encomiendas` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_recaudado_cod` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total_descuento_envios` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total_comisiones` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `monto_neto_pagar` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `metodo_pago` ENUM('efectivo', 'transferencia', 'yape', 'plin', 'cheque') NOT NULL DEFAULT 'transferencia',
  `numero_operacion` VARCHAR(60) NULL,
  `comprobante_url` VARCHAR(255) NULL,
  `estado` ENUM('pendiente', 'pagado', 'anulado') NOT NULL DEFAULT 'pendiente',
  `observaciones` TEXT NULL,
  `registrado_por_id` INT UNSIGNED NOT NULL,
  `fecha_pago` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_pago_conv_recibo` (`numero_recibo`),
  KEY `idx_pago_conv_convenio` (`convenio_id`),
  CONSTRAINT `fk_pago_conv_convenio` FOREIGN KEY (`convenio_id`) REFERENCES `convenios` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_pago_conv_sede` FOREIGN KEY (`sede_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_pago_conv_usuario` FOREIGN KEY (`registrado_por_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 13. ENCOMIENDAS (Tracking único, 10 estados operativos, máx 2 visitas fallidas)
-- ----------------------------------------------------------------------------
CREATE TABLE `encomiendas` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `codigo_tracking` VARCHAR(30) NOT NULL,
  `convenio_id` INT UNSIGNED NULL COMMENT 'NULL si es envío particular en mostrador',
  `cliente_destinatario_id` INT UNSIGNED NOT NULL,
  `sede_origen_id` INT UNSIGNED NOT NULL,
  `sede_destino_id` INT UNSIGNED NOT NULL,
  `motorizado_id` INT UNSIGNED NULL,
  `registrado_por_id` INT UNSIGNED NOT NULL,
  `estado_actual` ENUM(
    'en_origen',
    'en_camino',
    'en_almacen',
    'agendado',
    'en_ruta',
    'en_direccion',
    'entregado',
    'visitado_nc',
    'motivado',
    'devuelto'
  ) NOT NULL DEFAULT 'en_origen',
  `descripcion_contenido` VARCHAR(255) NOT NULL,
  `peso_kg` DECIMAL(8,2) NOT NULL DEFAULT 1.00,
  `cantidad_paquetes` INT UNSIGNED NOT NULL DEFAULT 1,
  `direccion_entrega` VARCHAR(255) NOT NULL,
  `referencia_entrega` VARCHAR(255) NULL,
  `ubigeo_entrega` CHAR(6) NULL,
  `telefono_contacto` VARCHAR(20) NOT NULL,
  `monto_cobrar_cod` DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT 'Monto del producto a cobrar al cliente final',
  `costo_envio` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `quien_paga_envio` ENUM('convenio', 'destinatario', 'remitente') NOT NULL DEFAULT 'convenio',
  `metodo_pago_cobrado` ENUM('pendiente', 'efectivo', 'yape', 'plin', 'transferencia', 'pos') NOT NULL DEFAULT 'pendiente',
  `intentos_visita` TINYINT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'Máximo 2 visitas fallidas; 1ra visita reagenda automático al día siguiente',
  `max_visitas` TINYINT UNSIGNED NOT NULL DEFAULT 2,
  `fecha_agendada` DATE NULL,
  `fecha_entrega_real` DATETIME NULL,
  `observaciones` TEXT NULL,
  `foto_evidencia_url` VARCHAR(255) NULL,
  `firma_receptor_nombre` VARCHAR(150) NULL,
  `firma_receptor_dni` VARCHAR(15) NULL,
  `liquidacion_motorizado_id` INT UNSIGNED NULL,
  `pago_convenio_id` INT UNSIGNED NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_encomiendas_tracking` (`codigo_tracking`),
  KEY `idx_encomiendas_estado` (`estado_actual`),
  KEY `idx_encomiendas_convenio` (`convenio_id`),
  KEY `idx_encomiendas_motorizado` (`motorizado_id`),
  KEY `idx_encomiendas_sedes` (`sede_origen_id`, `sede_destino_id`),
  KEY `idx_encomiendas_fecha_agendada` (`fecha_agendada`),
  CONSTRAINT `fk_enc_convenio` FOREIGN KEY (`convenio_id`) REFERENCES `convenios` (`id`) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `fk_enc_cliente` FOREIGN KEY (`cliente_destinatario_id`) REFERENCES `clientes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_enc_sede_origen` FOREIGN KEY (`sede_origen_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_enc_sede_destino` FOREIGN KEY (`sede_destino_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_enc_motorizado` FOREIGN KEY (`motorizado_id`) REFERENCES `motorizados` (`id`) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `fk_enc_registrado_por` FOREIGN KEY (`registrado_por_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_enc_liq_motorizado` FOREIGN KEY (`liquidacion_motorizado_id`) REFERENCES `liquidaciones_motorizados` (`id`) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `fk_enc_pago_convenio` FOREIGN KEY (`pago_convenio_id`) REFERENCES `pagos_convenios` (`id`) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 14. HISTORIAL_ESTADOS_ENCOMIENDA (Auditoría de transiciones de estado)
-- ----------------------------------------------------------------------------
CREATE TABLE `historial_estados_encomienda` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `encomienda_id` INT UNSIGNED NOT NULL,
  `estado_anterior` VARCHAR(30) NULL,
  `estado_nuevo` ENUM(
    'en_origen',
    'en_camino',
    'en_almacen',
    'agendado',
    'en_ruta',
    'en_direccion',
    'entregado',
    'visitado_nc',
    'motivado',
    'devuelto'
  ) NOT NULL,
  `usuario_id` INT UNSIGNED NOT NULL,
  `sede_id` INT UNSIGNED NULL,
  `motorizado_id` INT UNSIGNED NULL,
  `comentario` VARCHAR(255) NULL,
  `latitud` DECIMAL(10,7) NULL,
  `longitud` DECIMAL(10,7) NULL,
  `fecha_evento` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_hist_encomienda` (`encomienda_id`),
  KEY `idx_hist_fecha` (`fecha_evento`),
  CONSTRAINT `fk_hist_encomienda` FOREIGN KEY (`encomienda_id`) REFERENCES `encomiendas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_hist_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_hist_sede` FOREIGN KEY (`sede_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `fk_hist_motorizado` FOREIGN KEY (`motorizado_id`) REFERENCES `motorizados` (`id`) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 15. REGISTRO_LLAMADAS (Validación obligatoria antes de marcar visitado_nc)
-- ----------------------------------------------------------------------------
CREATE TABLE `registro_llamadas` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `encomienda_id` INT UNSIGNED NOT NULL,
  `usuario_id` INT UNSIGNED NOT NULL,
  `numero_marcado` VARCHAR(20) NOT NULL,
  `resultado_llamada` ENUM(
    'no_contesta',
    'apagado',
    'buzon',
    'numero_equivocado',
    'contesto_reagendo',
    'contesto_rechazo'
  ) NOT NULL,
  `duracion_segundos` INT UNSIGNED NOT NULL DEFAULT 0,
  `observacion` VARCHAR(255) NULL,
  `evidencia_captura_url` VARCHAR(255) NULL,
  `validado_para_visita_nc` BOOLEAN NOT NULL DEFAULT TRUE,
  `fecha_llamada` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_llamadas_encomienda` (`encomienda_id`),
  KEY `idx_llamadas_fecha` (`fecha_llamada`),
  CONSTRAINT `fk_llamadas_encomienda` FOREIGN KEY (`encomienda_id`) REFERENCES `encomiendas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_llamadas_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 16. MOVIMIENTOS_CAJA (Detalle de ingresos y egresos del arqueo diario)
-- ----------------------------------------------------------------------------
CREATE TABLE `movimientos_caja` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `liquidacion_caja_id` INT UNSIGNED NOT NULL,
  `sede_id` INT UNSIGNED NOT NULL,
  `usuario_id` INT UNSIGNED NOT NULL,
  `encomienda_id` INT UNSIGNED NULL,
  `pago_convenio_id` INT UNSIGNED NULL,
  `liquidacion_motorizado_id` INT UNSIGNED NULL,
  `tipo_movimiento` ENUM('ingreso', 'egreso') NOT NULL,
  `categoria` ENUM(
    'cobro_cod',
    'cobro_envio',
    'pago_convenio',
    'pago_motorizado',
    'gasto_operativo',
    'ajuste'
  ) NOT NULL,
  `metodo_pago` ENUM('efectivo', 'yape', 'plin', 'transferencia', 'pos') NOT NULL DEFAULT 'efectivo',
  `monto` DECIMAL(10,2) NOT NULL,
  `concepto` VARCHAR(255) NOT NULL,
  `referencia_operacion` VARCHAR(80) NULL,
  `fecha_movimiento` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_mov_caja_liq` (`liquidacion_caja_id`),
  KEY `idx_mov_caja_sede` (`sede_id`),
  CONSTRAINT `fk_mov_liq_caja` FOREIGN KEY (`liquidacion_caja_id`) REFERENCES `liquidaciones_caja` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_mov_sede` FOREIGN KEY (`sede_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_mov_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_mov_encomienda` FOREIGN KEY (`encomienda_id`) REFERENCES `encomiendas` (`id`) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `fk_mov_pago_convenio` FOREIGN KEY (`pago_convenio_id`) REFERENCES `pagos_convenios` (`id`) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT `fk_mov_liq_motorizado` FOREIGN KEY (`liquidacion_motorizado_id`) REFERENCES `liquidaciones_motorizados` (`id`) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- DATOS SEMILLA (SEEDS)
-- ============================================================================

-- 1. Roles del sistema
INSERT INTO `roles` (`id`, `nombre`, `slug`, `descripcion`, `estado`) VALUES
(1, 'SuperAdmin', 'superadmin', 'Control total multi-sede, configuración, usuarios y auditoría', 'activo'),
(2, 'Admin/Central', 'admin_central', 'Gestión operativa de sede, encomiendas, convenios y despacho de motorizados', 'activo'),
(3, 'Caja', 'caja', 'Arqueo diario de caja, cobranza COD, pagos a convenios y liquidación de motorizados', 'activo'),
(4, 'Motorizado', 'motorizado', 'Reparto en ruta, registro de llamadas, entrega y evidencia de visitas', 'activo'),
(5, 'Convenio', 'convenio', 'Panel limitado donde cada empresa/tienda solo visualiza y registra sus propios pedidos', 'activo');

-- 2. Sedes operativas: Juliaca (sede principal sectores 1-4 por Ubigeo), Azángaro y Lampa
INSERT INTO `sedes` (`id`, `codigo`, `nombre`, `ciudad`, `sector`, `ubigeo`, `zona_cobertura`, `es_sede_principal`, `direccion`, `telefono`, `estado`) VALUES
(1, 'JUL-S1', 'Juliaca - Sector 1 (Centro)', 'Juliaca', 1, '211101', 'Cercado, Plaza de Armas, Santa Bárbara, Barrio Zarumilla Centro', TRUE, 'Jr. Jáuregui 420, Juliaca', '051-321001', 'activo'),
(2, 'JUL-S2', 'Juliaca - Sector 2 (Sur / Puno)', 'Juliaca', 2, '211101', 'Salida a Puno, Taparachi, La Capilla, San Isidro, Rinconada', TRUE, 'Av. Mártires 4 de Noviembre Km 3, Juliaca', '051-321002', 'activo'),
(3, 'JUL-S3', 'Juliaca - Sector 3 (Norte / Cusco)', 'Juliaca', 3, '211101', 'Salida a Cusco, Distrito San Miguel, Urb. Néstor Cáceres, Aeropuerto', TRUE, 'Av. Independencia 890, San Miguel - Juliaca', '051-321003', 'activo'),
(4, 'JUL-S4', 'Juliaca - Sector 4 (Oeste / Arequipa-Lampa)', 'Juliaca', 4, '211101', 'Salida a Arequipa, Salida a Lampa, Tambopata, Chingora, Pedro Vilcapaza', TRUE, 'Av. Circunvalación Oeste 1150, Juliaca', '051-321004', 'activo'),
(5, 'AZA-01', 'Sede Azángaro', 'Azángaro', NULL, '210201', 'Azángaro Cercado y distritos aledaños', FALSE, 'Jr. Azángaro 245, Azángaro', '051-562001', 'activo'),
(6, 'LAM-01', 'Sede Lampa', 'Lampa', NULL, '210701', 'Lampa Cercado y zonas urbanas', FALSE, 'Jr. Alfonso Ugarte 180, Lampa', '051-572001', 'activo');

-- 3. Usuario SuperAdmin inicial (Credencial por defecto: superadmin@delyveloz.pe / AdminDVC2026!)
INSERT INTO `usuarios` (`id`, `rol_id`, `sede_id`, `convenio_id`, `dni`, `nombres`, `apellidos`, `email`, `telefono`, `password_hash`, `estado`) VALUES
(1, 1, 1, NULL, '00000001', 'Super', 'Administrador DVC', 'superadmin@delyveloz.pe', '951000001', '$2a$10$5MoXB6K/AmniXSE9Ss39V.31qF6pERx1c6h1q8BipLXC6E3J4QVXO', 'activo');

-- 4. Permisos completos para SuperAdmin
INSERT INTO `permisos_usuario` (
  `usuario_id`,
  `puede_ver_dashboard`,
  `puede_crear_encomienda`,
  `puede_editar_encomienda`,
  `puede_anular_encomienda`,
  `puede_asignar_motorizado`,
  `puede_cambiar_estado_entrega`,
  `puede_gestionar_convenios`,
  `puede_gestionar_motorizados`,
  `puede_abrir_cerrar_caja`,
  `puede_registrar_pagos_convenio`,
  `puede_liquidar_motorizados`,
  `puede_consultar_reniec_sunat`,
  `puede_ver_reportes`,
  `puede_gestionar_usuarios`,
  `puede_configurar_sedes`
) VALUES (
  1, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE, TRUE
);

-- 5. Tarifas base y preferenciales por Categoría (A, B, C) y Sede/Ubigeo
INSERT INTO `tarifas_envio` (`sede_origen_id`, `sede_destino_id`, `ubigeo_destino`, `categoria`, `tipo_servicio`, `tarifa_base`, `peso_base_kg`, `tarifa_kg_adicional`, `activo`) VALUES
(1, 1, '211101', 'GENERAL', 'normal', 7.00, 1.00, 1.50, TRUE),
(1, 2, '211101', 'GENERAL', 'normal', 8.00, 1.00, 1.50, TRUE),
(1, 3, '211101', 'GENERAL', 'normal', 8.00, 1.00, 1.50, TRUE),
(1, 4, '211101', 'GENERAL', 'normal', 8.00, 1.00, 1.50, TRUE),
(1, 5, '210201', 'GENERAL', 'normal', 12.00, 1.00, 2.50, TRUE),
(1, 6, '210701', 'GENERAL', 'normal', 10.00, 1.00, 2.00, TRUE),
-- Categoría A (Preferencial Alto Volumen)
(1, 1, '211101', 'A', 'normal', 5.00, 1.00, 1.00, TRUE),
(1, 2, '211101', 'A', 'normal', 5.50, 1.00, 1.00, TRUE),
(1, 3, '211101', 'A', 'normal', 5.50, 1.00, 1.00, TRUE),
(1, 4, '211101', 'A', 'normal', 5.50, 1.00, 1.00, TRUE),
(1, 5, '210201', 'A', 'normal', 9.00, 1.00, 1.80, TRUE),
(1, 6, '210701', 'A', 'normal', 7.50, 1.00, 1.50, TRUE),
-- Categoría B (Preferencial Intermedio)
(1, 1, '211101', 'B', 'normal', 6.00, 1.00, 1.20, TRUE),
(1, 2, '211101', 'B', 'normal', 6.50, 1.00, 1.20, TRUE),
(1, 3, '211101', 'B', 'normal', 6.50, 1.00, 1.20, TRUE),
(1, 4, '211101', 'B', 'normal', 6.50, 1.00, 1.20, TRUE),
(1, 5, '210201', 'B', 'normal', 10.50, 1.00, 2.00, TRUE),
(1, 6, '210701', 'B', 'normal', 8.50, 1.00, 1.80, TRUE),
-- Categoría C (Estándar Convenio)
(1, 1, '211101', 'C', 'normal', 6.50, 1.00, 1.50, TRUE),
(1, 2, '211101', 'C', 'normal', 7.50, 1.00, 1.50, TRUE),
(1, 3, '211101', 'C', 'normal', 7.50, 1.00, 1.50, TRUE),
(1, 4, '211101', 'C', 'normal', 7.50, 1.00, 1.50, TRUE),
(1, 5, '210201', 'C', 'normal', 11.50, 1.00, 2.20, TRUE),
(1, 6, '210701', 'C', 'normal', 9.50, 1.00, 2.00, TRUE);
