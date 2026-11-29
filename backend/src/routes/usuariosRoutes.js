const express = require('express');
const {
  listarUsuarios,
  listarRoles,
  crearUsuario,
  actualizarUsuario,
  actualizarPermisosUsuario,
  listarMotorizados,
} = require('../controllers/usuariosController');
const { authenticateToken, requirePermission } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/roles', listarRoles);
router.get('/motorizados', listarMotorizados);
router.get('/', requirePermission('puede_gestionar_usuarios'), listarUsuarios);
router.post('/', requirePermission('puede_gestionar_usuarios'), crearUsuario);
router.put('/:id', requirePermission('puede_gestionar_usuarios'), actualizarUsuario);
router.put('/:id/permisos', requirePermission('puede_gestionar_usuarios'), actualizarPermisosUsuario);

module.exports = router;
