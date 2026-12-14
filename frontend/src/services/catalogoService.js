import api from './api';

// Obtener los productos disponibles del catálogo
export const obtenerCatalogo = async () => {
    try {
        const respuesta = await api.get('/catalogo');
        return respuesta.data;

    } catch (error) {
        console.error('Error al consultar el catálogo:', error);
        throw error;
    }
};

// Obtener el detalle de un producto específico
export const obtenerDetalleProducto = async (id) => {
    try {
        const respuesta = await api.get(`/productos/${id}`);
        return respuesta.data;

    } catch (error) {
        console.error('Error al consultar el detalle del producto:', error);
        throw error;
    }
};
// Obtener todos los productos para administración
export const obtenerProductosAdmin = async () => {
    try {
        const respuesta = await api.get('/productos', {
            headers: {
                Authorization: `Bearer ${localStorage.getItem('tokenAdmin')}`
            }
        });

        return respuesta.data;

    } catch (error) {
        console.error('Error al consultar los productos:', error);
        throw error;
    }
};

// Obtener las categorías disponibles
export const obtenerCategoriasAdmin = async () => {
    try {
        const respuesta = await api.get('/categorias');
        return respuesta.data;

    } catch (error) {
        console.error('Error al consultar las categorías:', error);
        throw error;
    }
};

// Registrar un nuevo producto
export const registrarProducto = async (datos) => {
    try {
        const respuesta = await api.post('/productos', datos, {
            headers: {
                Authorization: `Bearer ${localStorage.getItem('tokenAdmin')}`
            }
        });

        return respuesta.data;

    } catch (error) {
        console.error('Error al registrar el producto:', error);
        throw error;
    }
};

 
// Modificar la información de un producto (US-18)
export const actualizarProducto = async (id, datos) => {
    try {
        const respuesta = await api.put(`/productos/${id}`, datos, {
            headers: {
                Authorization: `Bearer ${localStorage.getItem('tokenAdmin')}`
            }
        });

        return respuesta.data;
    } catch (error) {
        console.error('Error al actualizar el producto:', error);
        throw error;
    }
};

// Eliminar un producto del catálogo (US-19)
export const eliminarProducto = async (id) => {
    try {
        const respuesta = await api.delete(`/productos/${id}`, {
            headers: {
                Authorization: `Bearer ${localStorage.getItem('tokenAdmin')}`
            }
        });

        return respuesta.data;
    } catch (error) {
        console.error('Error al eliminar el producto:', error);
        throw error;
    }
};

// Actualizar el precio de un producto (US-20)
export const actualizarPrecioProducto = async (id, precio) => {
    try {
        const respuesta = await api.patch(`/productos/${id}/precio`, { precio }, {
            headers: {
                Authorization: `Bearer ${localStorage.getItem('tokenAdmin')}`
            }
        });

        return respuesta.data;
    } catch (error) {
        console.error('Error al actualizar el precio:', error);
        throw error;
    }
};
