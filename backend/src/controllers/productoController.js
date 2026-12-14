const pool = require('../config/database');
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const extensionesImagenes = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp'
};

const guardarImagenProducto = async (imagen) => {
    if (!imagen) return null;

    const nombreArchivo = `${crypto.randomBytes(16).toString('hex')}${extensionesImagenes[imagen.mimetype]}`;
    const directorioImagenes = path.join(__dirname, '..', '..', 'uploads');
    const rutaArchivo = path.join(directorioImagenes, nombreArchivo);

    await fs.mkdir(directorioImagenes, { recursive: true });
    await fs.writeFile(rutaArchivo, imagen.buffer, { flag: 'wx' });

    return {
        url: `/uploads/${nombreArchivo}`,
        ruta: rutaArchivo
    };
};

const eliminarImagen = async (imagen) => {
    if (!imagen) return;

    try {
        await fs.unlink(imagen.ruta);
    } catch (error) {
        console.error('Error al limpiar una imagen de producto:', error.message);
    }
};

const eliminarImagenAnterior = async (url) => {
    const prefijo = '/uploads/';
    if (!url?.startsWith(prefijo)) return;

    const nombreArchivo = url.slice(prefijo.length);
    if (!nombreArchivo || path.basename(nombreArchivo) !== nombreArchivo) return;

    try {
        await fs.unlink(path.join(__dirname, '..', '..', 'uploads', nombreArchivo));
    } catch (error) {
        if (error.code !== 'ENOENT') {
            console.error('Error al limpiar la fotografía anterior:', error.message);
        }
    }
};

const normalizarDisponibilidad = (valor) => {
    if (valor === undefined) return true;
    if (valor === true || valor === 'true') return true;
    if (valor === false || valor === 'false') return false;
    return null;
};

// Obtener todos los productos con su categoría
const obtenerProductos = async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                p.id_producto,
                p.nombre,
                p.descripcion,
                p.precio,
                p.imagen_url,
                p.disponible,
                c.id_categoria,
                c.nombre AS categoria
            FROM productos p
            INNER JOIN categorias c
                ON p.id_categoria = c.id_categoria
            ORDER BY p.id_producto ASC
        `);

        res.json(resultado.rows);

   } catch (error) {
    console.error('ERROR COMPLETO AL CONSULTAR EL CATÁLOGO:', error);

    res.status(500).json({
        mensaje: 'Error al consultar los productos disponibles'
    });
}
};

// Obtener únicamente los productos disponibles para el catálogo público
const obtenerProductosDisponibles = async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                p.id_producto,
                p.nombre,
                p.descripcion,
                p.precio,
                p.imagen_url,
                p.disponible,
                c.id_categoria,
                c.nombre AS categoria
            FROM productos p
            INNER JOIN categorias c
                ON p.id_categoria = c.id_categoria
            WHERE p.disponible = TRUE
                AND c.estado = TRUE
            ORDER BY p.id_producto ASC
        `);

        res.json(resultado.rows);

    } catch (error) {
        console.error('Error al obtener productos disponibles:', error.message);

        res.status(500).json({
            mensaje: 'Error al consultar los productos disponibles'
        });
    }
};


// Obtener el detalle de un producto específico
const obtenerProductoPorId = async (req, res) => {
    try {
        const { id } = req.params;

        // Validar que el identificador sea válido
        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                mensaje: 'El identificador del producto no es válido'
            });
        }

        const resultado = await pool.query(`
            SELECT
                p.id_producto,
                p.nombre,
                p.descripcion,
                p.precio,
                p.imagen_url,
                p.presentacion,
                p.ingredientes,
                p.disponible,
                c.id_categoria,
                c.nombre AS categoria
            FROM productos p
            INNER JOIN categorias c
                ON p.id_categoria = c.id_categoria
            WHERE p.id_producto = $1
        `, [id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Producto no encontrado'
            });
        }

        res.json(resultado.rows[0]);

    } catch (error) {
        console.error('Error al obtener el detalle del producto:', error.message);

        res.status(500).json({
            mensaje: 'Error al consultar el detalle del producto'
        });
    }
};


// Obtener todas las categorías
const obtenerCategorias = async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT *
            FROM categorias
            WHERE estado = TRUE
            ORDER BY id_categoria ASC
        `);

        res.json(resultado.rows);

    } catch (error) {
        console.error('Error al obtener categorías:', error.message);
        res.status(500).json({
            mensaje: 'Error al consultar las categorías'
        });
    }
};


// Registrar un nuevo producto
const registrarProducto = async (req, res) => {
    let imagenGuardada;

    try {
        const {
            nombre,
            descripcion,
            precio,
            imagen_url,
            disponible,
            id_categoria
        } = req.body || {};
        const categoriaId = Number(id_categoria);
        const disponibilidad = normalizarDisponibilidad(disponible);

        // Validar campos obligatorios
        if (!nombre?.trim() || precio === undefined || !Number.isInteger(categoriaId) || categoriaId <= 0) {
            return res.status(400).json({
                mensaje: 'El nombre, precio y categoría son obligatorios'
            });
        }

        if (!Number.isFinite(Number(precio)) || Number(precio) < 0 || disponibilidad === null) {
            return res.status(400).json({
                mensaje: 'Verifica el precio y la disponibilidad del producto'
            });
        }

        imagenGuardada = await guardarImagenProducto(req.file);

        const resultado = await pool.query(`
            INSERT INTO productos (
                nombre,
                descripcion,
                precio,
                imagen_url,
                disponible,
                id_categoria
            )
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [
            nombre.trim(),
            descripcion || null,
            precio,
            imagenGuardada?.url || imagen_url || null,
            disponibilidad,
            categoriaId
        ]);

        res.status(201).json({
            mensaje: 'Producto registrado correctamente',
            producto: resultado.rows[0]
        });

    } catch (error) {
        await eliminarImagen(imagenGuardada);
        console.error('Error al registrar producto:', error.message);

        res.status(500).json({
            mensaje: 'Error al registrar el producto'
        });
    }
};


// Editar un producto existente
const actualizarProducto = async (req, res) => {
    let imagenGuardada;

    try {
        const { id } = req.params;
        const {
            nombre,
            descripcion,
            precio,
            imagen_url,
            disponible,
            id_categoria
        } = req.body || {};
        const imagenAnterior = imagen_url;
        const categoriaId = Number(id_categoria);
        const disponibilidad = normalizarDisponibilidad(disponible);

        if (
            !Number.isInteger(Number(id)) ||
            Number(id) <= 0 ||
            !nombre?.trim() ||
            precio === undefined ||
            !Number.isFinite(Number(precio)) ||
            Number(precio) < 0 ||
            !Number.isInteger(categoriaId) ||
            categoriaId <= 0 ||
            disponibilidad === null
        ) {
            return res.status(400).json({
                mensaje: 'Verifica el nombre, precio y categoría'
            });
        }

        imagenGuardada = await guardarImagenProducto(req.file);

        const resultado = await pool.query(`
            UPDATE productos
            SET
                nombre = $1,
                descripcion = $2,
                precio = $3,
                imagen_url = $4,
                disponible = $5,
                id_categoria = $6
            WHERE id_producto = $7
            RETURNING *
        `, [
            nombre.trim(),
            descripcion || null,
            precio,
            imagenGuardada?.url || imagen_url || null,
            disponibilidad,
            categoriaId,
            id
        ]);

        if (resultado.rows.length === 0) {
            await eliminarImagen(imagenGuardada);
            return res.status(404).json({
                mensaje: 'Producto no encontrado'
            });
        }

        if (req.file) await eliminarImagenAnterior(imagenAnterior);

        res.json({
            mensaje: 'Producto actualizado correctamente',
            producto: resultado.rows[0]
        });

    } catch (error) {
        await eliminarImagen(imagenGuardada);
        console.error('Error al actualizar producto:', error.message);

        res.status(500).json({
            mensaje: 'Error al actualizar el producto'
        });
    }
};


const cambiarDisponibilidad = async (req, res) => {
    try {
        const { id } = req.params;
        const { disponible } = req.body || {};

        if (
            !Number.isInteger(Number(id)) ||
            Number(id) <= 0 ||
            typeof disponible !== 'boolean'
        ) {
            return res.status(400).json({
                mensaje: 'El identificador o la disponibilidad no son válidos'
            });
        }

        const resultado = await pool.query(`
            UPDATE productos
            SET disponible = $1
            WHERE id_producto = $2
            RETURNING *
        `, [disponible, id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Producto no encontrado'
            });
        }

        res.json({
            mensaje: disponible
                ? 'Producto activado correctamente'
                : 'Producto desactivado correctamente',
            producto: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al cambiar disponibilidad:', error.message);

        res.status(500).json({
            mensaje: 'Error al cambiar la disponibilidad'
        });
    }
};

// Eliminar un producto del catálogo
const eliminarProducto = async (req, res) => {
    try {
        const { id } = req.params;

        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({
                mensaje: 'El identificador del producto no es válido'
            });
        }

        const resultado = await pool.query(`
            DELETE FROM productos
            WHERE id_producto = $1
            RETURNING *
        `, [id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Producto no encontrado'
            });
        }

        res.json({
            mensaje: 'Producto eliminado correctamente',
            producto: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al eliminar producto:', error.message);

        res.status(500).json({
            mensaje: 'Error al eliminar el producto'
        });
    }
};
// Actualizar el precio de un producto
const actualizarPrecioProducto = async (req, res) => {
    try {
        const { id } = req.params;
        const { precio } = req.body;

        if (
            !Number.isInteger(Number(id)) ||
            Number(id) <= 0 ||
            precio === undefined ||
            !Number.isFinite(Number(precio)) ||
            Number(precio) < 0
        ) {
            return res.status(400).json({
                mensaje: 'El identificador o el precio no son válidos'
            });
        }

        const resultado = await pool.query(`
            UPDATE productos
            SET precio = $1
            WHERE id_producto = $2
            RETURNING *
        `, [precio, id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Producto no encontrado'
            });
        }

        res.json({
            mensaje: 'Precio actualizado correctamente',
            producto: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al actualizar precio:', error.message);

        res.status(500).json({
            mensaje: 'Error al actualizar el precio'
        });
    }
};

module.exports = {
    obtenerProductos,
    obtenerCategorias,
    obtenerProductosDisponibles,
    obtenerProductoPorId,
    registrarProducto,
    actualizarProducto,
    cambiarDisponibilidad,
    eliminarProducto,
    actualizarPrecioProducto
};