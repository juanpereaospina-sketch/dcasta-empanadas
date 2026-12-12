const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Registrar un nuevo cliente
const registrarCliente = async (req, res) => {
    try {
        const {
            nombre_completo,
            telefono,
            password,
            direccion
        } = req.body;

        // Validar campos obligatorios
        if (
            !nombre_completo?.trim() ||
            !telefono ||
            !password
        ) {
            return res.status(400).json({
                mensaje: 'El nombre, teléfono y contraseña son obligatorios'
            });
        }

        // Validar formato del teléfono colombiano
        if (!/^3\d{9}$/.test(telefono)) {
            return res.status(400).json({
                mensaje: 'El teléfono debe tener 10 dígitos y comenzar por 3'
            });
        }

        // Validar longitud mínima de contraseña
        if (password.length < 8) {
            return res.status(400).json({
                mensaje: 'La contraseña debe tener mínimo 8 caracteres'
            });
        }

        // Verificar si el teléfono ya está registrado
        const clienteExistente = await pool.query(
            'SELECT id_cliente FROM clientes WHERE telefono = $1',
            [telefono]
        );

        if (clienteExistente.rows.length > 0) {
            return res.status(409).json({
                mensaje: 'Este número de teléfono ya está registrado'
            });
        }

        // Proteger la contraseña
        const passwordHash = await bcrypt.hash(password, 10);

        // Registrar cliente en la base de datos
        const resultado = await pool.query(`
            INSERT INTO clientes (
                nombre_completo,
                telefono,
                password_hash,
                direccion
            )
            VALUES ($1, $2, $3, $4)
            RETURNING
                id_cliente,
                nombre_completo,
                telefono,
                direccion,
                fecha_creacion
        `, [
            nombre_completo.trim(),
            telefono,
            passwordHash,
            direccion?.trim() || null
        ]);

        const cliente = resultado.rows[0];

        // Generar token de sesión
        const token = jwt.sign(
            {
                id_cliente: cliente.id_cliente,
                rol: 'cliente'
            },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.status(201).json({
            mensaje: 'Cuenta creada correctamente',
            cliente,
            token
        });

    } catch (error) {
        console.error('Error al registrar cliente:', error.message);

        res.status(500).json({
            mensaje: 'Error al registrar la cuenta'
        });
    }
};


// Iniciar sesión de un cliente
const iniciarSesionCliente = async (req, res) => {
    try {
        const { telefono, password } = req.body;

        // Validar campos obligatorios
        if (!telefono || !password) {
            return res.status(400).json({
                mensaje: 'El teléfono y la contraseña son obligatorios'
            });
        }

        // Buscar cliente por teléfono
        const resultado = await pool.query(`
            SELECT
                id_cliente,
                nombre_completo,
                telefono,
                password_hash,
                direccion
            FROM clientes
            WHERE telefono = $1
        `, [telefono]);

        if (resultado.rows.length === 0) {
            return res.status(401).json({
                mensaje: 'Teléfono o contraseña incorrectos'
            });
        }

        const cliente = resultado.rows[0];

        // Comparar contraseña ingresada con el hash
        const passwordValida = await bcrypt.compare(
            password,
            cliente.password_hash
        );

        if (!passwordValida) {
            return res.status(401).json({
                mensaje: 'Teléfono o contraseña incorrectos'
            });
        }

        // Generar token de sesión
        const token = jwt.sign(
            {
                id_cliente: cliente.id_cliente,
                rol: 'cliente'
            },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        // No devolver el hash de la contraseña
        delete cliente.password_hash;

        res.json({
            mensaje: 'Inicio de sesión exitoso',
            cliente,
            token
        });

    } catch (error) {
        console.error('Error al iniciar sesión:', error.message);

        res.status(500).json({
            mensaje: 'Error al iniciar sesión'
        });
    }
};


// Consultar el perfil del cliente autenticado
const obtenerPerfilCliente = async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                id_cliente,
                nombre_completo,
                telefono,
                direccion,
                fecha_creacion
            FROM clientes
            WHERE id_cliente = $1
        `, [req.usuario.id_cliente]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Cliente no encontrado'
            });
        }

        res.json({
            cliente: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al consultar el perfil:', error.message);

        res.status(500).json({
            mensaje: 'Error al consultar el perfil'
        });
    }
};


// Actualizar el perfil del cliente autenticado
const actualizarPerfilCliente = async (req, res) => {
    try {
        const {
            nombre_completo,
            telefono,
            direccion
        } = req.body;

        if (!nombre_completo?.trim() || !telefono) {
            return res.status(400).json({
                mensaje: 'El nombre y el teléfono son obligatorios'
            });
        }

        if (!/^3\d{9}$/.test(telefono)) {
            return res.status(400).json({
                mensaje: 'El teléfono debe tener 10 dígitos y comenzar por 3'
            });
        }

        const resultado = await pool.query(`
            UPDATE clientes
            SET
                nombre_completo = $1,
                telefono = $2,
                direccion = $3,
                fecha_actualizacion = CURRENT_TIMESTAMP
            WHERE id_cliente = $4
            RETURNING
                id_cliente,
                nombre_completo,
                telefono,
                direccion,
                fecha_creacion,
                fecha_actualizacion
        `, [
            nombre_completo.trim(),
            telefono,
            direccion?.trim() || null,
            req.usuario.id_cliente
        ]);

        if (resultado.rows.length === 0) {
            return res.status(404).json({
                mensaje: 'Cliente no encontrado'
            });
        }

        res.json({
            mensaje: 'Perfil actualizado correctamente',
            cliente: resultado.rows[0]
        });

    } catch (error) {
        console.error('Error al actualizar el perfil:', error.message);

        if (error.code === '23505') {
            return res.status(409).json({
                mensaje: 'Este número de teléfono ya está registrado'
            });
        }

        res.status(500).json({
            mensaje: 'Error al actualizar el perfil'
        });
    }
};


module.exports = {
    registrarCliente,
    iniciarSesionCliente,
    obtenerPerfilCliente,
    actualizarPerfilCliente
};
