const pool = require('../config/database');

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
    try {
        const {
            nombre,
            descripcion,
            precio,
            imagen_url,
            disponible,
            id_categoria
        } = req.body;

        // Validar campos obligatorios
        if (!nombre || precio === undefined || !id_categoria) {
            return res.status(400).json({
                mensaje: 'El nombre, precio y categoría son obligatorios'
            });
        }

        if (!Number.isFinite(Number(precio)) || Number(precio) < 0) {
            return res.status(400).json({
                mensaje: 'El precio debe ser un número válido mayor o igual a cero'
            });
        }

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
            imagen_url || null,
            disponible ?? true,
            id_categoria
        ]);

        res.status(201).json({
            mensaje: 'Producto registrado correctamente',
            producto: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al registrar producto:', error.message);

        res.status(500).json({
            mensaje: 'Error al registrar el producto'
        });
    }
};


// Editar un producto existente
const actualizarProducto = async (req, res) => {
    try {
        const { id } = req.params;
        const {
            nombre,
            descripcion,
            precio,
            imagen_url,
            disponible,
            id_categoria
        } = req.body;

        if (
            !nombre?.trim() ||
            precio === undefined ||
            !Number.isFinite(Number(precio)) ||
            Number(precio) < 0 ||
            !Number.isInteger(Number(id_categoria))
        ) {
            return res.status(400).json({
                mensaje: 'Verifica el nombre, precio y categoría'
            });
        }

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
            imagen_url || null,
            disponible ?? true,
            id_categoria,
            id
        ]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Producto no encontrado'
            });
        }

        res.json({
            mensaje: 'Producto actualizado correctamente',
            producto: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al actualizar producto:', error.message);

        res.status(500).json({
            mensaje: 'Error al actualizar el producto'
        });
    }
};


const cambiarDisponibilidad = async (req, res) => {
    try {
        const { id } = req.params;
        const { disponible } = req.body;

        if (typeof disponible !== 'boolean') {
            return res.status(400).json({
                mensaje: 'La disponibilidad debe ser true o false'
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