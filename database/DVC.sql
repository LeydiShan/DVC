-- --------------------------------------------------------
-- Host:                         127.0.0.1
-- Versión del servidor:         13.1.2-MariaDB - MariaDB Server
-- SO del servidor:              Win64
-- HeidiSQL Versión:             12.21.0.7344
-- --------------------------------------------------------

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET NAMES utf8 */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;


-- Volcando estructura de base de datos para dvc
CREATE DATABASE IF NOT EXISTS `dvc` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `dvc`;

-- Volcando estructura para tabla dvc.clientes
CREATE TABLE IF NOT EXISTS `clientes` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `tipo_documento` enum('DNI','RUC','CE','PASAPORTE') NOT NULL DEFAULT 'DNI',
  `numero_documento` varchar(15) NOT NULL,
  `nombres_razon_social` varchar(180) NOT NULL,
  `telefono` varchar(20) NOT NULL,
  `telefono_alternativo` varchar(20) DEFAULT NULL,
  `email` varchar(120) DEFAULT NULL,
  `direccion_principal` varchar(255) DEFAULT NULL,
  `referencia` varchar(255) DEFAULT NULL,
  `ubigeo` char(6) DEFAULT NULL,
  `sede_destino_id` int(10) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_clientes_doc` (`tipo_documento`,`numero_documento`),
  KEY `idx_clientes_telefono` (`telefono`),
  KEY `idx_clientes_sede` (`sede_destino_id`),
  CONSTRAINT `fk_clientes_sede` FOREIGN KEY (`sede_destino_id`) REFERENCES `sedes` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.clientes: ~2 rows (aproximadamente)
INSERT INTO `clientes` (`id`, `tipo_documento`, `numero_documento`, `nombres_razon_social`, `telefono`, `telefono_alternativo`, `email`, `direccion_principal`, `referencia`, `ubigeo`, `sede_destino_id`, `created_at`, `updated_at`) VALUES
	(1, 'RUC', '10776734310', 'HUANCA CALLA ISRAEL DENNIS', '954393960', NULL, NULL, 'Jr. Cahuide 1028', 'A una cuadra del mercado vilcapaza', '-', 1, '2026-11-27 19:56:33', '2026-11-27 19:56:33'),
	(2, 'DNI', '75529673', 'ERICK ERNESTO JONATHAN HUANCA CALLA', '935', NULL, NULL, 'jr militar 720', NULL, '211101', 5, '2026-11-27 20:03:50', '2026-11-27 20:03:50');

-- Volcando estructura para tabla dvc.consultas_api_cache
CREATE TABLE IF NOT EXISTS `consultas_api_cache` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `tipo_documento` enum('DNI','RUC') NOT NULL,
  `numero_documento` varchar(11) NOT NULL,
  `fuente_api` varchar(50) NOT NULL DEFAULT 'apis.net.pe',
  `nombre_completo_razon_social` varchar(200) NOT NULL,
  `direccion` varchar(255) DEFAULT NULL,
  `ubigeo` char(6) DEFAULT NULL,
  `departamento` varchar(80) DEFAULT NULL,
  `provincia` varchar(80) DEFAULT NULL,
  `distrito` varchar(80) DEFAULT NULL,
  `estado_contribuyente` varchar(40) DEFAULT NULL,
  `condicion_contribuyente` varchar(40) DEFAULT NULL,
  `payload_json` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`payload_json`)),
  `consultado_en` datetime NOT NULL DEFAULT current_timestamp(),
  `expira_en` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_cache_tipo_num` (`tipo_documento`,`numero_documento`),
  KEY `idx_cache_expira` (`expira_en`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.consultas_api_cache: ~9 rows (aproximadamente)
INSERT INTO `consultas_api_cache` (`id`, `tipo_documento`, `numero_documento`, `fuente_api`, `nombre_completo_razon_social`, `direccion`, `ubigeo`, `departamento`, `provincia`, `distrito`, `estado_contribuyente`, `condicion_contribuyente`, `payload_json`, `consultado_en`, `expira_en`) VALUES
	(1, 'DNI', '60739124', 'apis.net.pe', 'SHAN LEYDI GUTIERREZ LIMA', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '{"nombres":"SHAN LEYDI","apellidoPaterno":"GUTIERREZ","apellidoMaterno":"LIMA","nombreCompleto":"SHAN LEYDI GUTIERREZ LIMA","tipoDocumento":"1","numeroDocumento":"60739124","digitoVerificador":""}', '2026-11-27 19:48:37', '2026-12-27 19:48:37'),
	(2, 'DNI', '42473900', 'apis.net.pe', 'RENE GUTIERREZ ESTOFANERO', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '{"nombres":"RENE","apellidoPaterno":"GUTIERREZ","apellidoMaterno":"ESTOFANERO","nombreCompleto":"RENE GUTIERREZ ESTOFANERO","tipoDocumento":"1","numeroDocumento":"42473900","digitoVerificador":""}', '2026-11-27 19:49:05', '2026-12-27 19:49:05'),
	(3, 'DNI', '77673431', 'apis.net.pe', 'ISRAEL DENNIS HUANCA CALLA', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '{"nombres":"ISRAEL DENNIS","apellidoPaterno":"HUANCA","apellidoMaterno":"CALLA","nombreCompleto":"ISRAEL DENNIS HUANCA CALLA","tipoDocumento":"1","numeroDocumento":"77673431","digitoVerificador":""}', '2026-11-27 19:49:26', '2026-12-27 19:49:26'),
	(4, 'DNI', '46466696', 'apis.net.pe', 'KATHERIN RAQUEL HUANCA CALLA', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '{"nombres":"KATHERIN RAQUEL","apellidoPaterno":"HUANCA","apellidoMaterno":"CALLA","nombreCompleto":"KATHERIN RAQUEL HUANCA CALLA","tipoDocumento":"1","numeroDocumento":"46466696","digitoVerificador":""}', '2026-11-27 19:49:44', '2026-12-27 19:49:44'),
	(5, 'DNI', '75529674', 'apis.net.pe', 'JOE MIGUEL ANGEL HUANCA CALLA', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '{"nombres":"JOE MIGUEL ANGEL","apellidoPaterno":"HUANCA","apellidoMaterno":"CALLA","nombreCompleto":"JOE MIGUEL ANGEL HUANCA CALLA","tipoDocumento":"1","numeroDocumento":"75529674","digitoVerificador":""}', '2026-11-27 19:50:24', '2026-12-27 19:50:24'),
	(6, 'DNI', '75529673', 'apis.net.pe', 'ERICK ERNESTO JONATHAN HUANCA CALLA', NULL, NULL, NULL, NULL, NULL, NULL, NULL, '{"nombres":"ERICK ERNESTO JONATHAN","apellidoPaterno":"HUANCA","apellidoMaterno":"CALLA","nombreCompleto":"ERICK ERNESTO JONATHAN HUANCA CALLA","tipoDocumento":"1","numeroDocumento":"75529673","digitoVerificador":""}', '2026-11-27 19:50:33', '2026-12-27 19:50:33'),
	(7, 'RUC', '20606383291', 'apis.net.pe', 'DISTRIBUIDORA & SERVICIOS DELIVERY DELY VELOZ SOCIEDAD ANÓNIMA CERRADA', 'JR. MEXICO MZA. B23 LOTE 7 ', '211101', 'PUNO', 'SAN ROMAN', 'JULIACA', 'ACTIVO', 'HABIDO', '{"razonSocial":"DISTRIBUIDORA & SERVICIOS DELIVERY DELY VELOZ SOCIEDAD ANÓNIMA CERRADA","tipoDocumento":"6","numeroDocumento":"20606383291","estado":"ACTIVO","condicion":"HABIDO","direccion":"JR. MEXICO MZA. B23 LOTE 7 ","ubigeo":"211101","viaTipo":"JR.","viaNombre":"MEXICO","zonaCodigo":"-","zonaTipo":"-","numero":"-","interior":"-","lote":"7","dpto":"-","manzana":"B23","kilometro":"-","distrito":"JULIACA","provincia":"SAN ROMAN","departamento":"PUNO","EsAgenteRetencion":false,"EsBuenContribuyente":false,"localesAnexos":null}', '2026-11-27 19:51:14', '2026-12-27 19:51:14'),
	(8, 'RUC', '10776734310', 'apis.net.pe', 'HUANCA CALLA ISRAEL DENNIS', '-', '-', NULL, NULL, NULL, 'ACTIVO', 'HABIDO', '{"razonSocial":"HUANCA CALLA ISRAEL DENNIS","tipoDocumento":"6","numeroDocumento":"10776734310","estado":"ACTIVO","condicion":"HABIDO","direccion":"-","ubigeo":"-","viaTipo":"-","viaNombre":"-","zonaCodigo":"-","zonaTipo":"-","numero":"-","interior":"-","lote":"-","dpto":"-","manzana":"-","kilometro":"-","distrito":"","provincia":"","departamento":"","EsAgenteRetencion":false,"EsBuenContribuyente":false,"localesAnexos":null}', '2026-11-27 19:51:34', '2026-12-27 19:51:34'),
	(9, 'RUC', '20613622218', 'apis.net.pe', 'TEXTILES ALPACA FINA FUXION S.A.C.', 'JR. LORETO MZA. N LOTE 04 URB. RESIDENCIAL DON JORGE ', '211105', 'PUNO', 'SAN ROMAN', NULL, 'ACTIVO', 'HABIDO', '{"razonSocial":"TEXTILES ALPACA FINA FUXION S.A.C.","tipoDocumento":"6","numeroDocumento":"20613622218","estado":"ACTIVO","condicion":"HABIDO","direccion":"JR. LORETO MZA. N LOTE 04 URB. RESIDENCIAL DON JORGE ","ubigeo":"211105","viaTipo":"JR.","viaNombre":"LORETO","zonaCodigo":"URB.","zonaTipo":"RESIDENCIAL DON JORGE","numero":"-","interior":"-","lote":"04","dpto":"-","manzana":"N","kilometro":"-","distrito":"","provincia":"SAN ROMAN","departamento":"PUNO","EsAgenteRetencion":false,"EsBuenContribuyente":false,"localesAnexos":null}', '2026-11-27 19:51:57', '2026-12-27 19:51:57');

-- Volcando estructura para tabla dvc.convenios
CREATE TABLE IF NOT EXISTS `convenios` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `ruc` char(11) NOT NULL,
  `razon_social` varchar(150) NOT NULL,
  `nombre_comercial` varchar(150) NOT NULL,
  `direccion_fiscal` varchar(255) DEFAULT NULL,
  `ubigeo` char(6) DEFAULT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `email` varchar(120) DEFAULT NULL,
  `contacto_nombre` varchar(120) DEFAULT NULL,
  `contacto_telefono` varchar(20) DEFAULT NULL,
  `sede_origen_id` int(10) unsigned NOT NULL,
  `categoria` enum('A','B','C') NOT NULL DEFAULT 'C' COMMENT 'Categoría comercial para tarifas preferenciales por sede/ubigeo',
  `tarifa_base_envio` decimal(10,2) NOT NULL DEFAULT 8.00,
  `porcentaje_comision_agencia` decimal(5,2) NOT NULL DEFAULT 0.00 COMMENT 'Comision adicional sobre recaudo COD si aplica',
  `modalidad_pago` enum('contraentrega','prepago','credito_semanal','mensual') NOT NULL DEFAULT 'contraentrega',
  `banco` varchar(60) DEFAULT NULL,
  `numero_cuenta` varchar(40) DEFAULT NULL,
  `cci` varchar(30) DEFAULT NULL,
  `estado` enum('pendiente','activo','inactivo','suspendido') NOT NULL DEFAULT 'activo',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_convenios_ruc` (`ruc`),
  KEY `idx_convenios_sede` (`sede_origen_id`),
  CONSTRAINT `fk_convenios_sede` FOREIGN KEY (`sede_origen_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.convenios: ~1 rows (aproximadamente)
INSERT INTO `convenios` (`id`, `ruc`, `razon_social`, `nombre_comercial`, `direccion_fiscal`, `ubigeo`, `telefono`, `email`, `contacto_nombre`, `contacto_telefono`, `sede_origen_id`, `categoria`, `tarifa_base_envio`, `porcentaje_comision_agencia`, `modalidad_pago`, `banco`, `numero_cuenta`, `cci`, `estado`, `created_at`, `updated_at`) VALUES
	(1, '20613622218', 'TEXTILES ALPACA FINA FUXION S.A.C.', 'TEXTILES ALPACA FINA FUXION S.A.C.', 'JR. LORETO MZA. N LOTE 04 URB. RESIDENCIAL DON JORGE ', '211105', '925181890', '', '955715890', '', 1, 'C', 7.50, 0.00, 'contraentrega', '', '', '', 'activo', '2026-11-27 20:13:15', '2026-11-27 20:13:15');

-- Volcando estructura para tabla dvc.encomiendas
CREATE TABLE IF NOT EXISTS `encomiendas` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `codigo_tracking` varchar(30) NOT NULL,
  `convenio_id` int(10) unsigned DEFAULT NULL COMMENT 'NULL si es envío particular en mostrador',
  `cliente_destinatario_id` int(10) unsigned NOT NULL,
  `sede_origen_id` int(10) unsigned NOT NULL,
  `sede_destino_id` int(10) unsigned NOT NULL,
  `motorizado_id` int(10) unsigned DEFAULT NULL,
  `registrado_por_id` int(10) unsigned NOT NULL,
  `estado_actual` enum('en_origen','en_camino','en_almacen','agendado','en_ruta','en_direccion','entregado','visitado_nc','motivado','devuelto') NOT NULL DEFAULT 'en_origen',
  `descripcion_contenido` varchar(255) NOT NULL,
  `peso_kg` decimal(8,2) NOT NULL DEFAULT 1.00,
  `cantidad_paquetes` int(10) unsigned NOT NULL DEFAULT 1,
  `direccion_entrega` varchar(255) NOT NULL,
  `referencia_entrega` varchar(255) DEFAULT NULL,
  `ubigeo_entrega` char(6) DEFAULT NULL,
  `telefono_contacto` varchar(20) NOT NULL,
  `monto_cobrar_cod` decimal(10,2) NOT NULL DEFAULT 0.00 COMMENT 'Monto del producto a cobrar al cliente final',
  `costo_envio` decimal(10,2) NOT NULL DEFAULT 0.00,
  `quien_paga_envio` enum('convenio','destinatario','remitente') NOT NULL DEFAULT 'convenio',
  `metodo_pago_cobrado` enum('pendiente','efectivo','yape','plin','transferencia','pos') NOT NULL DEFAULT 'pendiente',
  `intentos_visita` tinyint(3) unsigned NOT NULL DEFAULT 0 COMMENT 'Máximo 2 visitas fallidas; 1ra visita reagenda automático al día siguiente',
  `max_visitas` tinyint(3) unsigned NOT NULL DEFAULT 2,
  `fecha_agendada` date DEFAULT NULL,
  `fecha_entrega_real` datetime DEFAULT NULL,
  `observaciones` text DEFAULT NULL,
  `foto_evidencia_url` varchar(255) DEFAULT NULL,
  `firma_receptor_nombre` varchar(150) DEFAULT NULL,
  `firma_receptor_dni` varchar(15) DEFAULT NULL,
  `liquidacion_motorizado_id` int(10) unsigned DEFAULT NULL,
  `pago_convenio_id` int(10) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_encomiendas_tracking` (`codigo_tracking`),
  KEY `idx_encomiendas_estado` (`estado_actual`),
  KEY `idx_encomiendas_convenio` (`convenio_id`),
  KEY `idx_encomiendas_motorizado` (`motorizado_id`),
  KEY `idx_encomiendas_sedes` (`sede_origen_id`,`sede_destino_id`),
  KEY `idx_encomiendas_fecha_agendada` (`fecha_agendada`),
  KEY `fk_enc_cliente` (`cliente_destinatario_id`),
  KEY `fk_enc_sede_destino` (`sede_destino_id`),
  KEY `fk_enc_registrado_por` (`registrado_por_id`),
  KEY `fk_enc_liq_motorizado` (`liquidacion_motorizado_id`),
  KEY `fk_enc_pago_convenio` (`pago_convenio_id`),
  CONSTRAINT `fk_enc_cliente` FOREIGN KEY (`cliente_destinatario_id`) REFERENCES `clientes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_enc_convenio` FOREIGN KEY (`convenio_id`) REFERENCES `convenios` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_enc_liq_motorizado` FOREIGN KEY (`liquidacion_motorizado_id`) REFERENCES `liquidaciones_motorizados` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_enc_motorizado` FOREIGN KEY (`motorizado_id`) REFERENCES `motorizados` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_enc_pago_convenio` FOREIGN KEY (`pago_convenio_id`) REFERENCES `pagos_convenios` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_enc_registrado_por` FOREIGN KEY (`registrado_por_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_enc_sede_destino` FOREIGN KEY (`sede_destino_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_enc_sede_origen` FOREIGN KEY (`sede_origen_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.encomiendas: ~2 rows (aproximadamente)
INSERT INTO `encomiendas` (`id`, `codigo_tracking`, `convenio_id`, `cliente_destinatario_id`, `sede_origen_id`, `sede_destino_id`, `motorizado_id`, `registrado_por_id`, `estado_actual`, `descripcion_contenido`, `peso_kg`, `cantidad_paquetes`, `direccion_entrega`, `referencia_entrega`, `ubigeo_entrega`, `telefono_contacto`, `monto_cobrar_cod`, `costo_envio`, `quien_paga_envio`, `metodo_pago_cobrado`, `intentos_visita`, `max_visitas`, `fecha_agendada`, `fecha_entrega_real`, `observaciones`, `foto_evidencia_url`, `firma_receptor_nombre`, `firma_receptor_dni`, `liquidacion_motorizado_id`, `pago_convenio_id`, `created_at`, `updated_at`) VALUES
	(1, 'DVC-20261128-6A16B2', 1, 1, 1, 1, NULL, 1, 'en_origen', 'chompa', 10.00, 1, 'Jr. Cahuide 1028', 'A una cuadra del mercado vilcapaza', '211101', '954393960', 0.00, 20.00, 'convenio', 'pendiente', 0, 2, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, '2026-11-27 20:14:21', '2026-11-27 20:14:21'),
	(2, 'DVC-20261130-CLI001', NULL, 2, 1, 5, NULL, 3, 'en_camino', 'Paquete personal (Documentos y ropa)', 1.50, 1, 'Jr. Militar 720, Azángaro', 'Frente al parque principal', '210201', '935001122', 0.00, 13.25, 'remitente', 'yape', 0, 2, NULL, NULL, 'Envío registrado por cliente desde portal web', NULL, NULL, NULL, NULL, NULL, '2026-11-30 03:05:00', '2026-11-30 03:05:00');

-- Volcando estructura para tabla dvc.historial_estados_encomienda
CREATE TABLE IF NOT EXISTS `historial_estados_encomienda` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `encomienda_id` int(10) unsigned NOT NULL,
  `estado_anterior` varchar(30) DEFAULT NULL,
  `estado_nuevo` enum('en_origen','en_camino','en_almacen','agendado','en_ruta','en_direccion','entregado','visitado_nc','motivado','devuelto') NOT NULL,
  `usuario_id` int(10) unsigned NOT NULL,
  `sede_id` int(10) unsigned DEFAULT NULL,
  `motorizado_id` int(10) unsigned DEFAULT NULL,
  `comentario` varchar(255) DEFAULT NULL,
  `latitud` decimal(10,7) DEFAULT NULL,
  `longitud` decimal(10,7) DEFAULT NULL,
  `fecha_evento` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_hist_encomienda` (`encomienda_id`),
  KEY `idx_hist_fecha` (`fecha_evento`),
  KEY `fk_hist_usuario` (`usuario_id`),
  KEY `fk_hist_sede` (`sede_id`),
  KEY `fk_hist_motorizado` (`motorizado_id`),
  CONSTRAINT `fk_hist_encomienda` FOREIGN KEY (`encomienda_id`) REFERENCES `encomiendas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_hist_motorizado` FOREIGN KEY (`motorizado_id`) REFERENCES `motorizados` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_hist_sede` FOREIGN KEY (`sede_id`) REFERENCES `sedes` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_hist_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.historial_estados_encomienda: ~2 rows (aproximadamente)
INSERT INTO `historial_estados_encomienda` (`id`, `encomienda_id`, `estado_anterior`, `estado_nuevo`, `usuario_id`, `sede_id`, `motorizado_id`, `comentario`, `latitud`, `longitud`, `fecha_evento`) VALUES
	(1, 1, NULL, 'en_origen', 1, 1, NULL, 'Registro inicial de encomienda en recepción/almacén', NULL, NULL, '2026-11-27 20:14:21'),
	(2, 2, NULL, 'en_camino', 3, 1, NULL, 'Envío registrado por cliente desde portal web', NULL, NULL, '2026-11-30 03:05:00');

-- Volcando estructura para tabla dvc.liquidaciones_caja
CREATE TABLE IF NOT EXISTS `liquidaciones_caja` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `sede_id` int(10) unsigned NOT NULL,
  `usuario_caja_id` int(10) unsigned NOT NULL,
  `fecha_arqueo` date NOT NULL,
  `monto_apertura` decimal(10,2) NOT NULL DEFAULT 0.00,
  `total_ingresos_efectivo` decimal(10,2) NOT NULL DEFAULT 0.00,
  `total_ingresos_digital` decimal(10,2) NOT NULL DEFAULT 0.00 COMMENT 'Yape, Plin, Transferencia, POS',
  `total_egresos` decimal(10,2) NOT NULL DEFAULT 0.00,
  `saldo_esperado_efectivo` decimal(10,2) NOT NULL DEFAULT 0.00,
  `saldo_real_contado` decimal(10,2) DEFAULT NULL,
  `diferencia` decimal(10,2) DEFAULT NULL,
  `estado` enum('abierta','cerrada','observada') NOT NULL DEFAULT 'abierta',
  `observaciones` text DEFAULT NULL,
  `fecha_apertura` datetime NOT NULL DEFAULT current_timestamp(),
  `fecha_cierre` datetime DEFAULT NULL,
  `cerrado_por_id` int(10) unsigned DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_caja_sede_usuario_fecha` (`sede_id`,`usuario_caja_id`,`fecha_arqueo`),
  KEY `fk_caja_usuario` (`usuario_caja_id`),
  KEY `fk_caja_cerrado_por` (`cerrado_por_id`),
  CONSTRAINT `fk_caja_cerrado_por` FOREIGN KEY (`cerrado_por_id`) REFERENCES `usuarios` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_caja_sede` FOREIGN KEY (`sede_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_caja_usuario` FOREIGN KEY (`usuario_caja_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.liquidaciones_caja: ~0 rows (aproximadamente)

-- Volcando estructura para tabla dvc.liquidaciones_motorizados
CREATE TABLE IF NOT EXISTS `liquidaciones_motorizados` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `codigo_liquidacion` varchar(30) NOT NULL,
  `motorizado_id` int(10) unsigned NOT NULL,
  `sede_id` int(10) unsigned NOT NULL,
  `tipo_contrato_aplicado` enum('sueldo_fijo','comision_70_30') NOT NULL,
  `fecha_inicio` date NOT NULL,
  `fecha_fin` date NOT NULL,
  `cantidad_entregas` int(10) unsigned NOT NULL DEFAULT 0,
  `total_costo_envios` decimal(10,2) NOT NULL DEFAULT 0.00,
  `total_cod_recaudado` decimal(10,2) NOT NULL DEFAULT 0.00,
  `monto_motorizado` decimal(10,2) NOT NULL DEFAULT 0.00 COMMENT '0 si es sueldo_fijo; 70% de envios si es comision_70_30',
  `monto_empresa` decimal(10,2) NOT NULL DEFAULT 0.00 COMMENT '100% si es sueldo_fijo; 30% de envios si es comision_70_30',
  `estado` enum('borrador','aprobada','pagada') NOT NULL DEFAULT 'borrador',
  `observaciones` text DEFAULT NULL,
  `liquidado_por_id` int(10) unsigned NOT NULL,
  `fecha_pago` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_liq_mot_codigo` (`codigo_liquidacion`),
  KEY `idx_liq_mot_motorizado` (`motorizado_id`),
  KEY `idx_liq_mot_sede` (`sede_id`),
  KEY `fk_liq_mot_usuario` (`liquidado_por_id`),
  CONSTRAINT `fk_liq_mot_motorizado` FOREIGN KEY (`motorizado_id`) REFERENCES `motorizados` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_liq_mot_sede` FOREIGN KEY (`sede_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_liq_mot_usuario` FOREIGN KEY (`liquidado_por_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.liquidaciones_motorizados: ~0 rows (aproximadamente)

-- Volcando estructura para tabla dvc.motorizados
CREATE TABLE IF NOT EXISTS `motorizados` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `usuario_id` int(10) unsigned NOT NULL,
  `sede_id` int(10) unsigned NOT NULL,
  `tipo_contrato` enum('sueldo_fijo','comision_70_30') NOT NULL DEFAULT 'comision_70_30',
  `sueldo_base` decimal(10,2) NOT NULL DEFAULT 0.00,
  `porcentaje_motorizado` decimal(5,2) NOT NULL DEFAULT 70.00 COMMENT '0.00 si es sueldo_fijo; 70.00 si es comision_70_30',
  `porcentaje_empresa` decimal(5,2) NOT NULL DEFAULT 30.00 COMMENT '100.00 si es sueldo_fijo; 30.00 si es comision_70_30',
  `placa_vehiculo` varchar(15) DEFAULT NULL,
  `tipo_vehiculo` enum('moto','motokar','furgon','auto') NOT NULL DEFAULT 'moto',
  `licencia_conducir` varchar(30) DEFAULT NULL,
  `soat_vencimiento` date DEFAULT NULL,
  `disponible` tinyint(1) NOT NULL DEFAULT 1,
  `estado` enum('activo','inactivo') NOT NULL DEFAULT 'activo',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_motorizados_usuario` (`usuario_id`),
  KEY `idx_motorizados_sede` (`sede_id`),
  CONSTRAINT `fk_motorizados_sede` FOREIGN KEY (`sede_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_motorizados_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.motorizados: ~1 rows (aproximadamente)
INSERT INTO `motorizados` (`id`, `usuario_id`, `sede_id`, `tipo_contrato`, `sueldo_base`, `porcentaje_motorizado`, `porcentaje_empresa`, `placa_vehiculo`, `tipo_vehiculo`, `licencia_conducir`, `soat_vencimiento`, `disponible`, `estado`, `created_at`, `updated_at`) VALUES
	(1, 2, 1, 'comision_70_30', 0.00, 70.00, 30.00, NULL, 'moto', NULL, NULL, 1, 'activo', '2026-11-27 20:10:57', '2026-11-27 20:10:57');

-- Volcando estructura para tabla dvc.movimientos_caja
CREATE TABLE IF NOT EXISTS `movimientos_caja` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `liquidacion_caja_id` int(10) unsigned NOT NULL,
  `sede_id` int(10) unsigned NOT NULL,
  `usuario_id` int(10) unsigned NOT NULL,
  `encomienda_id` int(10) unsigned DEFAULT NULL,
  `pago_convenio_id` int(10) unsigned DEFAULT NULL,
  `liquidacion_motorizado_id` int(10) unsigned DEFAULT NULL,
  `tipo_movimiento` enum('ingreso','egreso') NOT NULL,
  `categoria` enum('cobro_cod','cobro_envio','pago_convenio','pago_motorizado','gasto_operativo','ajuste') NOT NULL,
  `metodo_pago` enum('efectivo','yape','plin','transferencia','pos') NOT NULL DEFAULT 'efectivo',
  `monto` decimal(10,2) NOT NULL,
  `concepto` varchar(255) NOT NULL,
  `referencia_operacion` varchar(80) DEFAULT NULL,
  `fecha_movimiento` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_mov_caja_liq` (`liquidacion_caja_id`),
  KEY `idx_mov_caja_sede` (`sede_id`),
  KEY `fk_mov_usuario` (`usuario_id`),
  KEY `fk_mov_encomienda` (`encomienda_id`),
  KEY `fk_mov_pago_convenio` (`pago_convenio_id`),
  KEY `fk_mov_liq_motorizado` (`liquidacion_motorizado_id`),
  CONSTRAINT `fk_mov_encomienda` FOREIGN KEY (`encomienda_id`) REFERENCES `encomiendas` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_mov_liq_caja` FOREIGN KEY (`liquidacion_caja_id`) REFERENCES `liquidaciones_caja` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_mov_liq_motorizado` FOREIGN KEY (`liquidacion_motorizado_id`) REFERENCES `liquidaciones_motorizados` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_mov_pago_convenio` FOREIGN KEY (`pago_convenio_id`) REFERENCES `pagos_convenios` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_mov_sede` FOREIGN KEY (`sede_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_mov_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.movimientos_caja: ~0 rows (aproximadamente)

-- Volcando estructura para tabla dvc.pagos_convenios
CREATE TABLE IF NOT EXISTS `pagos_convenios` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `numero_recibo` varchar(30) NOT NULL,
  `convenio_id` int(10) unsigned NOT NULL,
  `sede_id` int(10) unsigned NOT NULL,
  `fecha_inicio_periodo` date NOT NULL,
  `fecha_fin_periodo` date NOT NULL,
  `cantidad_encomiendas` int(10) unsigned NOT NULL DEFAULT 0,
  `total_recaudado_cod` decimal(10,2) NOT NULL DEFAULT 0.00,
  `total_descuento_envios` decimal(10,2) NOT NULL DEFAULT 0.00,
  `total_comisiones` decimal(10,2) NOT NULL DEFAULT 0.00,
  `monto_neto_pagar` decimal(10,2) NOT NULL DEFAULT 0.00,
  `metodo_pago` enum('efectivo','transferencia','yape','plin','cheque') NOT NULL DEFAULT 'transferencia',
  `numero_operacion` varchar(60) DEFAULT NULL,
  `comprobante_url` varchar(255) DEFAULT NULL,
  `estado` enum('pendiente','pagado','anulado') NOT NULL DEFAULT 'pendiente',
  `observaciones` text DEFAULT NULL,
  `registrado_por_id` int(10) unsigned NOT NULL,
  `fecha_pago` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_pago_conv_recibo` (`numero_recibo`),
  KEY `idx_pago_conv_convenio` (`convenio_id`),
  KEY `fk_pago_conv_sede` (`sede_id`),
  KEY `fk_pago_conv_usuario` (`registrado_por_id`),
  CONSTRAINT `fk_pago_conv_convenio` FOREIGN KEY (`convenio_id`) REFERENCES `convenios` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_pago_conv_sede` FOREIGN KEY (`sede_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_pago_conv_usuario` FOREIGN KEY (`registrado_por_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.pagos_convenios: ~0 rows (aproximadamente)

-- Volcando estructura para tabla dvc.permisos_usuario
CREATE TABLE IF NOT EXISTS `permisos_usuario` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `usuario_id` int(10) unsigned NOT NULL,
  `puede_ver_dashboard` tinyint(1) NOT NULL DEFAULT 0,
  `puede_crear_encomienda` tinyint(1) NOT NULL DEFAULT 0,
  `puede_editar_encomienda` tinyint(1) NOT NULL DEFAULT 0,
  `puede_anular_encomienda` tinyint(1) NOT NULL DEFAULT 0,
  `puede_asignar_motorizado` tinyint(1) NOT NULL DEFAULT 0,
  `puede_cambiar_estado_entrega` tinyint(1) NOT NULL DEFAULT 0,
  `puede_gestionar_convenios` tinyint(1) NOT NULL DEFAULT 0,
  `puede_gestionar_motorizados` tinyint(1) NOT NULL DEFAULT 0,
  `puede_abrir_cerrar_caja` tinyint(1) NOT NULL DEFAULT 0,
  `puede_registrar_pagos_convenio` tinyint(1) NOT NULL DEFAULT 0,
  `puede_liquidar_motorizados` tinyint(1) NOT NULL DEFAULT 0,
  `puede_consultar_reniec_sunat` tinyint(1) NOT NULL DEFAULT 0,
  `puede_ver_reportes` tinyint(1) NOT NULL DEFAULT 0,
  `puede_gestionar_usuarios` tinyint(1) NOT NULL DEFAULT 0,
  `puede_configurar_sedes` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_permisos_usuario` (`usuario_id`),
  CONSTRAINT `fk_permisos_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.permisos_usuario: ~4 rows (aproximadamente)
INSERT INTO `permisos_usuario` (`id`, `usuario_id`, `puede_ver_dashboard`, `puede_crear_encomienda`, `puede_editar_encomienda`, `puede_anular_encomienda`, `puede_asignar_motorizado`, `puede_cambiar_estado_entrega`, `puede_gestionar_convenios`, `puede_gestionar_motorizados`, `puede_abrir_cerrar_caja`, `puede_registrar_pagos_convenio`, `puede_liquidar_motorizados`, `puede_consultar_reniec_sunat`, `puede_ver_reportes`, `puede_gestionar_usuarios`, `puede_configurar_sedes`, `created_at`, `updated_at`) VALUES
	(1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(2, 2, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-11-27 20:10:57', '2026-11-27 20:10:57'),
	(3, 3, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, '2026-11-30 03:00:00', '2026-11-30 03:00:00'),
	(4, 4, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, '2026-11-30 03:00:00', '2026-11-30 03:00:00');

-- Volcando estructura para tabla dvc.registro_llamadas
CREATE TABLE IF NOT EXISTS `registro_llamadas` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `encomienda_id` int(10) unsigned NOT NULL,
  `usuario_id` int(10) unsigned NOT NULL,
  `numero_marcado` varchar(20) NOT NULL,
  `resultado_llamada` enum('no_contesta','apagado','buzon','numero_equivocado','contesto_reagendo','contesto_rechazo') NOT NULL,
  `duracion_segundos` int(10) unsigned NOT NULL DEFAULT 0,
  `observacion` varchar(255) DEFAULT NULL,
  `evidencia_captura_url` varchar(255) DEFAULT NULL,
  `validado_para_visita_nc` tinyint(1) NOT NULL DEFAULT 1,
  `fecha_llamada` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `idx_llamadas_encomienda` (`encomienda_id`),
  KEY `idx_llamadas_fecha` (`fecha_llamada`),
  KEY `fk_llamadas_usuario` (`usuario_id`),
  CONSTRAINT `fk_llamadas_encomienda` FOREIGN KEY (`encomienda_id`) REFERENCES `encomiendas` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_llamadas_usuario` FOREIGN KEY (`usuario_id`) REFERENCES `usuarios` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.registro_llamadas: ~0 rows (aproximadamente)

-- Volcando estructura para tabla dvc.roles
CREATE TABLE IF NOT EXISTS `roles` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `nombre` varchar(50) NOT NULL,
  `slug` varchar(30) NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL,
  `estado` enum('activo','inactivo') NOT NULL DEFAULT 'activo',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_roles_slug` (`slug`),
  UNIQUE KEY `uk_roles_nombre` (`nombre`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.roles: ~6 rows (aproximadamente)
INSERT INTO `roles` (`id`, `nombre`, `slug`, `descripcion`, `estado`, `created_at`, `updated_at`) VALUES
	(1, 'SuperAdmin', 'superadmin', 'Control total multi-sede, configuración, usuarios y auditoría', 'activo', '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(2, 'Admin/Central', 'admin_central', 'Gestión operativa de sede, encomiendas, convenios y despacho de motorizados', 'activo', '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(3, 'Caja', 'caja', 'Arqueo diario de caja, cobranza COD, pagos a convenios y liquidación de motorizados', 'activo', '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(4, 'Motorizado', 'motorizado', 'Reparto en ruta, registro de llamadas, entrega y evidencia de visitas', 'activo', '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(5, 'Convenio', 'convenio', 'Panel limitado donde cada empresa/tienda solo visualiza y registra sus propios pedidos', 'activo', '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(6, 'Cliente', 'cliente', 'Usuario esporádico o persona natural que registra y rastrea sus propios envíos', 'activo', '2026-11-30 03:00:00', '2026-11-30 03:00:00');

-- Volcando estructura para tabla dvc.sedes
CREATE TABLE IF NOT EXISTS `sedes` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `codigo` varchar(20) NOT NULL,
  `nombre` varchar(100) NOT NULL,
  `ciudad` varchar(60) NOT NULL,
  `sector` tinyint(3) unsigned DEFAULT NULL COMMENT '1-4 para Juliaca por Ubigeo; NULL para sedes provinciales',
  `ubigeo` char(6) NOT NULL,
  `zona_cobertura` varchar(255) DEFAULT NULL,
  `es_sede_principal` tinyint(1) NOT NULL DEFAULT 0,
  `direccion` varchar(200) DEFAULT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `estado` enum('activo','inactivo') NOT NULL DEFAULT 'activo',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sedes_codigo` (`codigo`),
  KEY `idx_sedes_ubigeo` (`ubigeo`),
  KEY `idx_sedes_ciudad_sector` (`ciudad`,`sector`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.sedes: ~6 rows (aproximadamente)
INSERT INTO `sedes` (`id`, `codigo`, `nombre`, `ciudad`, `sector`, `ubigeo`, `zona_cobertura`, `es_sede_principal`, `direccion`, `telefono`, `estado`, `created_at`, `updated_at`) VALUES
	(1, 'JUL-S1', 'Juliaca - Sector 1 (Centro)', 'Juliaca', 1, '211101', 'Cercado, Plaza de Armas, Santa Bárbara, Barrio Zarumilla Centro', 1, 'Jr. Jáuregui 420, Juliaca', '051-321001', 'activo', '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(2, 'JUL-S2', 'Juliaca - Sector 2 (Sur / Puno)', 'Juliaca', 2, '211101', 'Salida a Puno, Taparachi, La Capilla, San Isidro, Rinconada', 1, 'Av. Mártires 4 de Noviembre Km 3, Juliaca', '051-321002', 'activo', '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(3, 'JUL-S3', 'Juliaca - Sector 3 (Norte / Cusco)', 'Juliaca', 3, '211101', 'Salida a Cusco, Distrito San Miguel, Urb. Néstor Cáceres, Aeropuerto', 1, 'Av. Independencia 890, San Miguel - Juliaca', '051-321003', 'activo', '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(4, 'JUL-S4', 'Juliaca - Sector 4 (Oeste / Arequipa-Lampa)', 'Juliaca', 4, '211101', 'Salida a Arequipa, Salida a Lampa, Tambopata, Chingora, Pedro Vilcapaza', 1, 'Av. Circunvalación Oeste 1150, Juliaca', '051-321004', 'activo', '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(5, 'AZA-01', 'Sede Azángaro', 'Azángaro', NULL, '210201', 'Azángaro Cercado y distritos aledaños', 0, 'Jr. Azángaro 245, Azángaro', '051-562001', 'activo', '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(6, 'LAM-01', 'Sede Lampa', 'Lampa', NULL, '210701', 'Lampa Cercado y zonas urbanas', 0, 'Jr. Alfonso Ugarte 180, Lampa', '051-572001', 'activo', '2026-11-27 19:16:31', '2026-11-27 19:16:31');

-- Volcando estructura para tabla dvc.tarifas_envio
CREATE TABLE IF NOT EXISTS `tarifas_envio` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `sede_origen_id` int(10) unsigned NOT NULL,
  `sede_destino_id` int(10) unsigned NOT NULL,
  `ubigeo_destino` char(6) DEFAULT NULL,
  `categoria` enum('GENERAL','A','B','C') NOT NULL DEFAULT 'GENERAL',
  `tipo_servicio` enum('express','normal','programado') NOT NULL DEFAULT 'normal',
  `tarifa_base` decimal(10,2) NOT NULL DEFAULT 8.00,
  `peso_base_kg` decimal(6,2) NOT NULL DEFAULT 1.00,
  `tarifa_kg_adicional` decimal(10,2) NOT NULL DEFAULT 2.00,
  `activo` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_tarifas_ruta_servicio_cat` (`sede_origen_id`,`sede_destino_id`,`tipo_servicio`,`categoria`),
  KEY `fk_tarifas_destino` (`sede_destino_id`),
  CONSTRAINT `fk_tarifas_destino` FOREIGN KEY (`sede_destino_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_tarifas_origen` FOREIGN KEY (`sede_origen_id`) REFERENCES `sedes` (`id`) ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.tarifas_envio: ~24 rows (aproximadamente)
INSERT INTO `tarifas_envio` (`id`, `sede_origen_id`, `sede_destino_id`, `ubigeo_destino`, `categoria`, `tipo_servicio`, `tarifa_base`, `peso_base_kg`, `tarifa_kg_adicional`, `activo`, `created_at`, `updated_at`) VALUES
	(1, 1, 1, '211101', 'GENERAL', 'normal', 7.00, 1.00, 1.50, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(2, 1, 2, '211101', 'GENERAL', 'normal', 8.00, 1.00, 1.50, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(3, 1, 3, '211101', 'GENERAL', 'normal', 8.00, 1.00, 1.50, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(4, 1, 4, '211101', 'GENERAL', 'normal', 8.00, 1.00, 1.50, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(5, 1, 5, '210201', 'GENERAL', 'normal', 12.00, 1.00, 2.50, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(6, 1, 6, '210701', 'GENERAL', 'normal', 10.00, 1.00, 2.00, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(7, 1, 1, '211101', 'A', 'normal', 5.00, 1.00, 1.00, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(8, 1, 2, '211101', 'A', 'normal', 5.50, 1.00, 1.00, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(9, 1, 3, '211101', 'A', 'normal', 5.50, 1.00, 1.00, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(10, 1, 4, '211101', 'A', 'normal', 5.50, 1.00, 1.00, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(11, 1, 5, '210201', 'A', 'normal', 9.00, 1.00, 1.80, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(12, 1, 6, '210701', 'A', 'normal', 7.50, 1.00, 1.50, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(13, 1, 1, '211101', 'B', 'normal', 6.00, 1.00, 1.20, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(14, 1, 2, '211101', 'B', 'normal', 6.50, 1.00, 1.20, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(15, 1, 3, '211101', 'B', 'normal', 6.50, 1.00, 1.20, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(16, 1, 4, '211101', 'B', 'normal', 6.50, 1.00, 1.20, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(17, 1, 5, '210201', 'B', 'normal', 10.50, 1.00, 2.00, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(18, 1, 6, '210701', 'B', 'normal', 8.50, 1.00, 1.80, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(19, 1, 1, '211101', 'C', 'normal', 6.50, 1.00, 1.50, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(20, 1, 2, '211101', 'C', 'normal', 7.50, 1.00, 1.50, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(21, 1, 3, '211101', 'C', 'normal', 7.50, 1.00, 1.50, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(22, 1, 4, '211101', 'C', 'normal', 7.50, 1.00, 1.50, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(23, 1, 5, '210201', 'C', 'normal', 11.50, 1.00, 2.20, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31'),
	(24, 1, 6, '210701', 'C', 'normal', 9.50, 1.00, 2.00, 1, '2026-11-27 19:16:31', '2026-11-27 19:16:31');

-- Volcando estructura para tabla dvc.usuarios
CREATE TABLE IF NOT EXISTS `usuarios` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `rol_id` int(10) unsigned NOT NULL,
  `sede_id` int(10) unsigned DEFAULT NULL COMMENT 'NULL permitido para SuperAdmin multi-sede',
  `convenio_id` int(10) unsigned DEFAULT NULL COMMENT 'Obligatorio cuando rol es Convenio para aislar sus pedidos',
  `dni` char(8) NOT NULL,
  `nombres` varchar(100) NOT NULL,
  `apellidos` varchar(100) NOT NULL,
  `email` varchar(120) NOT NULL,
  `telefono` varchar(20) DEFAULT NULL,
  `password_hash` varchar(255) NOT NULL,
  `ultimo_acceso` datetime DEFAULT NULL,
  `estado` enum('activo','inactivo','suspendido') NOT NULL DEFAULT 'activo',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `updated_at` datetime NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_usuarios_dni` (`dni`),
  UNIQUE KEY `uk_usuarios_email` (`email`),
  KEY `idx_usuarios_rol` (`rol_id`),
  KEY `idx_usuarios_sede` (`sede_id`),
  KEY `idx_usuarios_convenio` (`convenio_id`),
  CONSTRAINT `fk_usuarios_convenio` FOREIGN KEY (`convenio_id`) REFERENCES `convenios` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_usuarios_rol` FOREIGN KEY (`rol_id`) REFERENCES `roles` (`id`) ON UPDATE CASCADE,
  CONSTRAINT `fk_usuarios_sede` FOREIGN KEY (`sede_id`) REFERENCES `sedes` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Volcando datos para la tabla dvc.usuarios: ~4 rows (aproximadamente)
INSERT INTO `usuarios` (`id`, `rol_id`, `sede_id`, `convenio_id`, `dni`, `nombres`, `apellidos`, `email`, `telefono`, `password_hash`, `ultimo_acceso`, `estado`, `created_at`, `updated_at`) VALUES
	(1, 1, 1, NULL, '00000001', 'Super', 'Administrador DVC', 'superadmin@delyveloz.pe', '951000001', '$2a$10$Xti9RC1J7HnfdzwX9P6.t.OVE/Vb/7S8xVGbuQqAp6bLUZx3CtMFy', '2026-11-27 19:22:21', 'activo', '2026-11-27 19:16:31', '2026-11-30 03:00:00'),
	(2, 4, 1, NULL, '77673431', 'ISRAEL DENNIS', 'HUANCA CALLA', 'dennishuanca9@gmail.com', '918068049', '$2a$10$3CsQojBqsKJ5jQ//joPW2eHcXClrhSc.smXa1unRC5xohtR4pFRhK', '2026-11-27 20:11:28', 'activo', '2026-11-27 20:10:57', '2026-11-27 20:11:28'),
	(3, 6, 1, NULL, '70000001', 'Carlos', 'Quispe Mamani', 'cliente@delyveloz.pe', '951112233', '$2a$10$gUCLypsSIbhJJmvNDEagfuWnIMu62hWdcxNUPVeuaqv6xNzt6alCq', NULL, 'activo', '2026-11-30 03:00:00', '2026-11-30 03:00:00'),
	(4, 5, 1, 1, '70000002', 'Fuxion Alpaca', 'Convenio Comercial', 'convenio@fuxion.pe', '925181890', '$2a$10$QNyXxPRwJ1dAytM2eObqyeTxstwgz1y5MMDXGBMQU.LD1toNRDt5S', NULL, 'activo', '2026-11-30 03:00:00', '2026-11-30 03:00:00');

/*!40103 SET TIME_ZONE=IFNULL(@OLD_TIME_ZONE, 'system') */;
/*!40101 SET SQL_MODE=IFNULL(@OLD_SQL_MODE, '') */;
/*!40014 SET FOREIGN_KEY_CHECKS=IFNULL(@OLD_FOREIGN_KEY_CHECKS, 1) */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40111 SET SQL_NOTES=IFNULL(@OLD_SQL_NOTES, 1) */;
