const express = require('express');
const {
  solicitarConvenioPublico,
  rastreoPublico,
  listarSedesPublicas,
} = require('../controllers/publicController');
const { calcularTarifa } = require('../controllers/tarifasController');

const router = express.Router();

router.post('/solicitud-convenio', solicitarConvenioPublico);
router.get('/rastreo/:codigo', rastreoPublico);
router.get('/sedes', listarSedesPublicas);
router.get('/tarifa', calcularTarifa);

module.exports = router;
