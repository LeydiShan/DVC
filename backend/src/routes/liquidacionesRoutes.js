const express = require('express');
const {
  abrirCaja,
  registrarMovimientoCaja,
  cerrarCaja,
  listarCajas,
  calcularLiquidacionMotorizado,
  listarLiquidacionesMotorizados,
  generarReciboPagoConvenio,
  listarPagosConvenios,
} = require('../controllers/liquidacionesController');
const { authenticateToken, requirePermission } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/caja', requirePermission('puede_abrir_cerrar_caja'), listarCajas);
router.post('/caja/abrir', requirePermission('puede_abrir_cerrar_caja'), abrirCaja);
router.post('/caja/:id/movimiento', requirePermission('puede_abrir_cerrar_caja'), registrarMovimientoCaja);
router.post('/caja/:id/cerrar', requirePermission('puede_abrir_cerrar_caja'), cerrarCaja);

router.get('/motorizados', listarLiquidacionesMotorizados);
router.post('/motorizados/calcular', requirePermission('puede_liquidar_motorizados'), calcularLiquidacionMotorizado);

router.get('/convenios', listarPagosConvenios);
router.post('/convenios/generar-recibo', requirePermission('puede_registrar_pagos_convenio'), generarReciboPagoConvenio);

module.exports = router;
