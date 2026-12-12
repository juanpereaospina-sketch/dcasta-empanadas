
const express = require('express');
const router = express.Router();

const {
    registrarCliente,
    iniciarSesionCliente,
    obtenerPerfilCliente,
    actualizarPerfilCliente
} = require('../controllers/clienteController');

const {
    verificarToken,
    soloCliente
} = require('../middlewares/verificarToken');

// Registro de clientes
router.post('/clientes/registro', registrarCliente);

// Inicio de sesión
router.post('/clientes/login', iniciarSesionCliente);

// Consultar perfil (requiere sesión)
router.get(
    '/clientes/perfil',
    verificarToken,
    soloCliente,
    obtenerPerfilCliente
);

// Actualizar perfil (requiere sesión)
router.put(
    '/clientes/perfil',
    verificarToken,
    soloCliente,
    actualizarPerfilCliente
);

module.exports = router;
