const express = require('express');
const authRoutes = require('./authRoutes');
const sedesRoutes = require('./sedesRoutes');
const usuariosRoutes = require('./usuariosRoutes');
const conveniosRoutes = require('./conveniosRoutes');
const consultaRoutes = require('./consultaRoutes');
const encomiendasRoutes = require('./encomiendasRoutes');
const liquidacionesRoutes = require('./liquidacionesRoutes');
const dashboardRoutes = require('./dashboardRoutes');
const clientesRoutes = require('./clientesRoutes');
const tarifasRoutes = require('./tarifasRoutes');
const publicRoutes = require('./publicRoutes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'Dely Veloz Express (DVC) API',
    timestamp: new Date().toISOString(),
  });
});

router.use('/public', publicRoutes);
router.use('/auth', authRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/sedes', sedesRoutes);
router.use('/usuarios', usuariosRoutes);
router.use('/convenios', conveniosRoutes);
router.use('/clientes', clientesRoutes);
router.use('/tarifas', tarifasRoutes);
router.use('/consulta', consultaRoutes);
router.use('/encomiendas', encomiendasRoutes);
router.use('/liquidaciones', liquidacionesRoutes);

module.exports = router;
