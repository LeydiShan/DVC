const express = require('express');
const { obtenerResumenDashboard } = require('../controllers/dashboardController');
const { authenticateToken } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticateToken);
router.get('/resumen', obtenerResumenDashboard);

module.exports = router;
