
import api from './api';

// Registrar una cuenta de cliente
export const registrarCliente = async (datos) => {
    const respuesta = await api.post('/clientes/registro', datos);
    return respuesta.data;
};

// Iniciar sesión de cliente
export const iniciarSesionCliente = async (datos) => {
    const respuesta = await api.post('/clientes/login', datos);
    return respuesta.data;
};

// Consultar perfil del cliente
export const obtenerPerfilCliente = async (token) => {
    const respuesta = await api.get('/clientes/perfil', {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    return respuesta.data;
};

// Actualizar perfil del cliente
export const actualizarPerfilCliente = async (token, datos) => {
    const respuesta = await api.put('/clientes/perfil', datos, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    return respuesta.data;
};
