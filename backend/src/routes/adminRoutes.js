
const express = require('express');
const router = express.Router();

const {
    iniciarSesionAdmin
} = require('../controllers/adminController');

const {
    verificarToken,
    soloAdmin
} = require('../middlewares/verificarToken');

// Inicio de sesión del administrador
router.post('/admin/login', iniciarSesionAdmin);

// Verificar acceso al panel administrativo
router.get('/admin/panel', verificarToken, soloAdmin, (req, res) => {
    res.json({
        mensaje: 'Acceso autorizado al panel administrativo'
    });
});

module.exports = router;
