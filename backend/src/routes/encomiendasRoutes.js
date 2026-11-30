const express = require('express');
const {
  listarEncomiendas,
  listarMisEnvios,
  obtenerPorTracking,
  crearEncomienda,
  registrarLlamada,
  asignarMotorizado,
  cambiarEstado,
} = require('../controllers/encomiendasController');
const { authenticateToken, requirePermission } = require('../middlewares/auth');
const { ROLES } = require('../utils/constants');

const router = express.Router();

function allowCreateEncomienda(req, res, next) {
  const roleSlug = req.user?.rol?.slug;
  if (roleSlug === ROLES.CLIENTE || roleSlug === ROLES.CONVENIO) {
    return next();
  }
  return requirePermission('puede_crear_encomienda')(req, res, next);
}

router.use(authenticateToken);

router.get('/', listarEncomiendas);
router.get('/mis-envios', listarMisEnvios);
router.get('/tracking/:codigo', obtenerPorTracking);
router.post('/', allowCreateEncomienda, crearEncomienda);
router.post('/:id/llamadas', requirePermission('puede_cambiar_estado_entrega'), registrarLlamada);
router.patch('/:id/asignar-motorizado', requirePermission('puede_asignar_motorizado'), asignarMotorizado);
router.patch('/:id/estado', requirePermission('puede_cambiar_estado_entrega'), cambiarEstado);

module.exports = router;
