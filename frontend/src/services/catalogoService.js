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