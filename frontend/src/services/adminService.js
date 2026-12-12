
import api from './api';

// Iniciar sesión del administrador
export const iniciarSesionAdmin = async (datos) => {
    const respuesta = await api.post('/admin/login', datos);
    return respuesta.data;
};

// Verificar acceso al panel administrativo
export const verificarAccesoAdmin = async (token) => {
    const respuesta = await api.get('/admin/panel', {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    return respuesta.data;
};
