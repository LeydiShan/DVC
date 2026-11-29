const express = require('express');
const {
  listarEncomiendas,
  obtenerPorTracking,
  crearEncomienda,
  registrarLlamada,
  asignarMotorizado,
  cambiarEstado,
} = require('../controllers/encomiendasController');
const { authenticateToken, requirePermission } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', listarEncomiendas);
router.get('/tracking/:codigo', obtenerPorTracking);
router.post('/', requirePermission('puede_crear_encomienda'), crearEncomienda);
router.post('/:id/llamadas', requirePermission('puede_cambiar_estado_entrega'), registrarLlamada);
router.patch('/:id/asignar-motorizado', requirePermission('puede_asignar_motorizado'), asignarMotorizado);
router.patch('/:id/estado', requirePermission('puede_cambiar_estado_entrega'), cambiarEstado);

module.exports = router;
