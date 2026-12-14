const express = require('express');

const router = express.Router();

const {
    obtenerProductos,
    obtenerProductosDisponibles,
    obtenerCategorias,
    obtenerProductoPorId,
    registrarProducto,
    actualizarProducto,
    cambiarDisponibilidad,
    eliminarProducto,
    actualizarPrecioProducto
} = require('../controllers/productoController');
const {
    verificarToken,
    soloAdmin
} = require('../middlewares/verificarToken');
const subirImagenProducto = require('../middlewares/subirImagenProducto');

// Consultar productos para administración
router.get('/productos', verificarToken, soloAdmin, obtenerProductos);

// Consultar categorías
router.get('/categorias', obtenerCategorias);

// Consultar productos disponibles para el catálogo público
router.get('/catalogo', obtenerProductosDisponibles);

// Consultar el detalle de un producto
router.get('/productos/:id', obtenerProductoPorId);

// Registrar productos
router.post(
    '/productos',
    verificarToken,
    soloAdmin,
    subirImagenProducto,
    registrarProducto
);

// Actualizar un producto
router.put(
    '/productos/:id',
    verificarToken,
    soloAdmin,
    subirImagenProducto,
    actualizarProducto
);

// Cambiar disponibilidad de un producto
router.patch('/productos/:id/disponibilidad', verificarToken, soloAdmin, cambiarDisponibilidad);

// Eliminar un producto (US-19)
router.delete('/productos/:id', verificarToken, soloAdmin, eliminarProducto);

// Actualizar el precio de un producto (US-20)
router.patch('/productos/:id/precio', verificarToken, soloAdmin, actualizarPrecioProducto);

module.exports = router;
