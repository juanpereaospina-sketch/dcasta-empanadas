import api from './api';

const encabezadosAdmin = () => ({
    Authorization: `Bearer ${localStorage.getItem('tokenAdmin')}`
});

const prepararProducto = (datos) => {
    if (!datos.imagen) return datos;

    const formulario = new FormData();

    Object.entries(datos).forEach(([campo, valor]) => {
        if (campo !== 'imagen' && valor !== undefined && valor !== null) {
            formulario.append(campo, valor);
        }
    });

    formulario.append('imagen', datos.imagen);
    return formulario;
};

const opcionesProducto = (datos) => ({
    headers: {
        ...encabezadosAdmin(),
        ...(typeof FormData !== 'undefined' && datos instanceof FormData
            ? { 'Content-Type': 'multipart/form-data' }
            : {})
    }
});

export const resolverImagenProducto = (imagenUrl) => {
    if (!imagenUrl?.startsWith('/uploads/')) return imagenUrl;

    const apiUrl = import.meta.env.VITE_API_URL || `${window.location.origin}/api`;
    const apiOrigin = new URL(apiUrl, window.location.origin).origin;
    return new URL(imagenUrl, apiOrigin).toString();
};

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

export const obtenerCategoriasCatalogo = async () => {
    const respuesta = await api.get('/categorias');
    return respuesta.data;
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
            headers: encabezadosAdmin()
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
        const respuesta = await api.get('/admin/categorias', {
            headers: encabezadosAdmin()
        });
        return respuesta.data;

    } catch (error) {
        console.error('Error al consultar las categorías:', error);
        throw error;
    }
};

// Registrar un nuevo producto
export const registrarProducto = async (datos) => {
    try {
        const producto = prepararProducto(datos);
        const respuesta = await api.post(
            '/productos',
            producto,
            opcionesProducto(producto)
        );

        return respuesta.data;

    } catch (error) {
        console.error('Error al registrar el producto:', error);
        throw error;
    }
};

 
// Modificar la información de un producto (US-18)
export const actualizarProducto = async (id, datos) => {
    try {
        const producto = prepararProducto(datos);
        const respuesta = await api.put(
            `/productos/${id}`,
            producto,
            opcionesProducto(producto)
        );

        return respuesta.data;
    } catch (error) {
        console.error('Error al actualizar el producto:', error);
        throw error;
    }
};

export const cambiarDisponibilidadProducto = async (id, disponible) => {
    const respuesta = await api.patch(
        `/productos/${id}/disponibilidad`,
        { disponible },
        { headers: encabezadosAdmin() }
    );

    return respuesta.data;
};

export const crearCategoria = async (nombre) => {
    const respuesta = await api.post(
        '/admin/categorias',
        { nombre },
        { headers: encabezadosAdmin() }
    );

    return respuesta.data;
};

export const actualizarCategoria = async (id, nombre) => {
    const respuesta = await api.put(
        `/admin/categorias/${id}`,
        { nombre },
        { headers: encabezadosAdmin() }
    );

    return respuesta.data;
};

export const cambiarEstadoCategoria = async (id, estado) => {
    const respuesta = await api.patch(
        `/admin/categorias/${id}/estado`,
        { estado },
        { headers: encabezadosAdmin() }
    );

    return respuesta.data;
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
