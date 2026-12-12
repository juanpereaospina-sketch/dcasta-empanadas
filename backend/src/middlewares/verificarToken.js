const jwt = require('jsonwebtoken');

// Verificar que el usuario tenga una sesión válida
const verificarToken = (req, res, next) => {
    try {
        const authorization = req.headers.authorization;

        if (!authorization || !authorization.startsWith('Bearer ')) {
            return res.status(401).json({
                mensaje: 'Debes iniciar sesión para continuar'
            });
        }

        const token = authorization.split(' ')[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.usuario = decoded;

        next();

    } catch (error) {
        return res.status(401).json({
            mensaje: 'La sesión no es válida o ha expirado'
        });
    }
};

// Permitir únicamente clientes
const soloCliente = (req, res, next) => {
    if (req.usuario.rol !== 'cliente') {
        return res.status(403).json({
            mensaje: 'No tienes permisos para realizar esta acción'
        });
    }

    next();
};

// Permitir únicamente administradores
const soloAdmin = (req, res, next) => {
    if (req.usuario.rol !== 'admin') {
        return res.status(403).json({
            mensaje: 'No tienes permisos de administrador'
        });
    }

    next();
};

module.exports = {
    verificarToken,
    soloCliente,
    soloAdmin
};
