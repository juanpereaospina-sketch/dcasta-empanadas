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

// Eliminar un producto (US-19)
router.delete('/productos/:id', eliminarProducto);

// Actualizar el precio de un producto (US-20)
router.patch('/productos/:id/precio', actualizarPrecioProducto);

module.exports = router;
