const express = require('express');
const { listarTarifas, guardarTarifa, calcularTarifa } = require('../controllers/tarifasController');
const { authenticateToken, requirePermission } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', listarTarifas);
router.get('/calcular', calcularTarifa);
router.post('/', requirePermission('puede_gestionar_convenios'), guardarTarifa);

module.exports = router;
