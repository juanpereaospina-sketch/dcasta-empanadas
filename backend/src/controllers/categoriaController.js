const pool = require('../config/database');

const obtenerCategoriasAdmin = async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT id_categoria, nombre, estado
            FROM categorias
            ORDER BY id_categoria ASC
        `);

        res.json(resultado.rows);
    } catch (error) {
        console.error('Error al consultar categorías administrativas:', error.message);
        res.status(500).json({
            mensaje: 'Error al consultar las categorías'
        });
    }
};

const crearCategoria = async (req, res) => {
    const nombre = req.body?.nombre?.trim();

    if (!nombre || nombre.length > 100) {
        return res.status(400).json({
            mensaje: 'El nombre de la categoría debe tener entre 1 y 100 caracteres'
        });
    }

    try {
        const existente = await pool.query(`
            SELECT id_categoria
            FROM categorias
            WHERE lower(trim(nombre)) = lower($1)
        `, [nombre]);

        if (existente.rows.length > 0) {
            return res.status(409).json({
                mensaje: 'Ya existe una categoría con ese nombre'
            });
        }

        const resultado = await pool.query(`
            INSERT INTO categorias (nombre, estado)
            VALUES ($1, TRUE)
            RETURNING id_categoria, nombre, estado
        `, [nombre]);

        res.status(201).json({
            mensaje: 'Categoría creada correctamente',
            categoria: resultado.rows[0]
        });
    } catch (error) {
        console.error('Error al crear categoría:', error.message);
        res.status(500).json({
            mensaje: 'Error al crear la categoría'
        });
    }
};

const actualizarCategoria = async (req, res) => {
    const { id } = req.params;
    const nombre = req.body?.nombre?.trim();

    if (
        !Number.isInteger(Number(id)) ||
        Number(id) <= 0 ||
        !nombre ||
        nombre.length > 100
    ) {
        return res.status(400).json({
            mensaje: 'Verifica el identificador y el nombre de la categoría'
        });
    }

    try {
        const existente = await pool.query(`
            SELECT id_categoria
            FROM categorias
            WHERE lower(trim(nombre)) = lower($1)
                AND id_categoria <> $2
        `, [nombre, id]);

        if (existente.rows.length > 0) {
            return res.status(409).json({
                mensaje: 'Ya existe una categoría con ese nombre'
            });
        }

        const resultado = await pool.query(`
            UPDATE categorias
            SET nombre = $1
            WHERE id_categoria = $2
            RETURNING id_categoria, nombre, estado
        `, [nombre, id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Categoría no encontrada'
            });
        }

        res.json({
            mensaje: 'Categoría actualizada correctamente',
            categoria: resultado.rows[0]
        });
    } catch (error) {
        console.error('Error al actualizar categoría:', error.message);
        res.status(500).json({
            mensaje: 'Error al actualizar la categoría'
        });
    }
};

const cambiarEstadoCategoria = async (req, res) => {
    const { id } = req.params;
    const { estado } = req.body || {};

    if (
        !Number.isInteger(Number(id)) ||
        Number(id) <= 0 ||
        typeof estado !== 'boolean'
    ) {
        return res.status(400).json({
            mensaje: 'El identificador y el estado de la categoría no son válidos'
        });
    }

    try {
        const resultado = await pool.query(`
            UPDATE categorias
            SET estado = $1
            WHERE id_categoria = $2
            RETURNING id_categoria, nombre, estado
        `, [estado, id]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Categoría no encontrada'
            });
        }

        res.json({
            mensaje: estado
                ? 'Categoría activada correctamente'
                : 'Categoría desactivada correctamente',
            categoria: resultado.rows[0]
        });
    } catch (error) {
        console.error('Error al cambiar estado de categoría:', error.message);
        res.status(500).json({
            mensaje: 'Error al cambiar el estado de la categoría'
        });
    }
};

module.exports = {
    obtenerCategoriasAdmin,
    crearCategoria,
    actualizarCategoria,
    cambiarEstadoCategoria
};
