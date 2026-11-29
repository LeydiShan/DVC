const express = require('express');
const { consultarDni, consultarRuc } = require('../controllers/consultaController');
const { authenticateToken, requirePermission } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/dni/:dni', requirePermission('puede_consultar_reniec_sunat'), consultarDni);
router.get('/ruc/:ruc', requirePermission('puede_consultar_reniec_sunat'), consultarRuc);

module.exports = router;
