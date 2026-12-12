
const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Iniciar sesión de un administrador
const iniciarSesionAdmin = async (req, res) => {
    try {
        const { correo, password } = req.body;

        // Validar campos obligatorios
        if (!correo?.trim() || !password) {
            return res.status(400).json({
                mensaje: 'El correo y la contraseña son obligatorios'
            });
        }

        // Buscar administrador por correo
        const resultado = await pool.query(`
            SELECT
                id_admin,
                correo,
                password_hash,
                estado
            FROM administradores
            WHERE correo = $1
        `, [correo.trim().toLowerCase()]);

        if (resultado.rows.length === 0) {
            return res.status(401).json({
                mensaje: 'Correo o contraseña incorrectos'
            });
        }

        const admin = resultado.rows[0];

        // Verificar que la cuenta esté activa
        if (!admin.estado) {
            return res.status(403).json({
                mensaje: 'Esta cuenta de administrador está desactivada'
            });
        }

        // Comparar contraseña
        const passwordValida = await bcrypt.compare(
            password,
            admin.password_hash
        );

        if (!passwordValida) {
            return res.status(401).json({
                mensaje: 'Correo o contraseña incorrectos'
            });
        }

        // Generar token de administrador
        const token = jwt.sign(
            {
                id_admin: admin.id_admin,
                rol: 'admin'
            },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.json({
            mensaje: 'Inicio de sesión exitoso',
            administrador: {
                id_admin: admin.id_admin,
                correo: admin.correo
            },
            token
        });

    } catch (error) {
        console.error('Error al iniciar sesión de administrador:', error.message);

        res.status(500).json({
            mensaje: 'Error al iniciar sesión'
        });
    }
};

module.exports = {
    iniciarSesionAdmin
};
