const express = require('express');
const {
  listarClientes,
  crearCliente,
  actualizarCliente,
  eliminarCliente,
} = require('../controllers/clientesController');
const { authenticateToken } = require('../middlewares/auth');

const router = express.Router();

router.use(authenticateToken);

router.get('/', listarClientes);
router.post('/', crearCliente);
router.put('/:id', actualizarCliente);
router.delete('/:id', eliminarCliente);

module.exports = router;
