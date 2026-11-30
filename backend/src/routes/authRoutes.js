const express = require('express');
const { login, registerCliente, me, cambiarPassword } = require('../controllers/authController');
const { authenticateToken } = require('../middlewares/auth');

const router = express.Router();

router.post('/login', login);
router.post('/register-cliente', registerCliente);
router.get('/me', authenticateToken, me);
router.put('/cambiar-password', authenticateToken, cambiarPassword);

module.exports = router;
