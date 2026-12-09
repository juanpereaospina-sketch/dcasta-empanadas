const express = require('express');

const router = express.Router();

const {
    obtenerProductos,
    obtenerProductosDisponibles,
    obtenerCategorias,
    obtenerProductoPorId,
    registrarProducto,
    actualizarProducto,
    cambiarDisponibilidad
} = require('../controllers/productoController');

// Consultar productos
router.get('/productos', obtenerProductos);

// Consultar categorías
router.get('/categorias', obtenerCategorias);

// Consultar productos disponibles para el catálogo público
router.get('/catalogo', obtenerProductosDisponibles);

// Consultar productos disponibles para el catálogo público
router.get('/catalogo', obtenerProductosDisponibles);

// Consultar el detalle de un producto
router.get('/productos/:id', obtenerProductoPorId);

// Registrar productos
router.post('/productos', registrarProducto);

// Actualizar un producto
router.put('/productos/:id', actualizarProducto);

// Cambiar disponibilidad de un producto
router.patch('/productos/:id/disponibilidad', cambiarDisponibilidad);

module.exports = router;
