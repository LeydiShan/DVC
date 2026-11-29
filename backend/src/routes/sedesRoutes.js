const express = require('express');
const { listarSedes, crearSede, actualizarSede } = require('../controllers/sedesController');
const { authenticateToken, requirePermission } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', listarSedes);
router.post('/', requirePermission('puede_configurar_sedes'), crearSede);
router.put('/:id', requirePermission('puede_configurar_sedes'), actualizarSede);

module.exports = router;
