const express = require('express');
const {
  listarConvenios,
  obtenerConvenio,
  crearConvenio,
  actualizarConvenio,
  eliminarConvenio,
} = require('../controllers/conveniosController');
const { authenticateToken, requirePermission } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', listarConvenios);
router.get('/:id', obtenerConvenio);
router.post('/', requirePermission('puede_gestionar_convenios'), crearConvenio);
router.put('/:id', requirePermission('puede_gestionar_convenios'), actualizarConvenio);
router.delete('/:id', requirePermission('puede_gestionar_convenios'), eliminarConvenio);

module.exports = router;
