
const express = require('express');
const router = express.Router();

const {
    iniciarSesionAdmin
} = require('../controllers/adminController');

const {
    verificarToken,
    soloAdmin
} = require('../middlewares/verificarToken');
const {
    obtenerCategoriasAdmin,
    crearCategoria,
    actualizarCategoria,
    cambiarEstadoCategoria
} = require('../controllers/categoriaController');

// Inicio de sesión del administrador
router.post('/admin/login', iniciarSesionAdmin);

// Verificar acceso al panel administrativo
router.get('/admin/panel', verificarToken, soloAdmin, (req, res) => {
    res.json({
        mensaje: 'Acceso autorizado al panel administrativo'
    });
});

// Administración de categorías
router.get('/admin/categorias', verificarToken, soloAdmin, obtenerCategoriasAdmin);
router.post('/admin/categorias', verificarToken, soloAdmin, crearCategoria);
router.put('/admin/categorias/:id', verificarToken, soloAdmin, actualizarCategoria);
router.patch('/admin/categorias/:id/estado', verificarToken, soloAdmin, cambiarEstadoCategoria);

module.exports = router;
