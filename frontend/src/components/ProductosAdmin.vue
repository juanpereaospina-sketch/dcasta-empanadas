
<script setup>
import { ref, onMounted } from 'vue';
import {
    obtenerProductosAdmin,
    obtenerCategoriasAdmin,
    registrarProducto,
    actualizarProducto,
    eliminarProducto,
    actualizarPrecioProducto
} from '../services/catalogoService';

const productos = ref([]);
const categorias = ref([]);

const cargando = ref(false);
const guardando = ref(false);
const mensaje = ref('');
const error = ref('');

const editando = ref(false);
const productoEditando = ref(null);

const formulario = ref({
    nombre: '',
    descripcion: '',
    precio: '',
    imagen_url: '',
    disponible: true,
    id_categoria: ''
});

const cargarDatos = async () => {
    cargando.value = true;
    error.value = '';

    try {
        const [respuestaProductos, respuestaCategorias] = await Promise.all([
            obtenerProductosAdmin(),
            obtenerCategoriasAdmin()
        ]);

        productos.value = respuestaProductos;
        categorias.value = respuestaCategorias;
    } catch (err) {
        error.value = err.response?.data?.mensaje ||
            'No fue posible cargar los productos y categorías.';
    } finally {
        cargando.value = false;
    }
};

const limpiarFormulario = () => {
    formulario.value = {
        nombre: '',
        descripcion: '',
        precio: '',
        imagen_url: '',
        disponible: true,
        id_categoria: ''
    };

    editando.value = false;
    productoEditando.value = null;
};

const guardarProducto = async () => {
    mensaje.value = '';
    error.value = '';

    if (
        !formulario.value.nombre.trim() ||
        formulario.value.precio === '' ||
        !formulario.value.id_categoria
    ) {
        error.value = 'Completa el nombre, precio y categoría.';
        return;
    }

    if (
        !Number.isFinite(Number(formulario.value.precio)) ||
        Number(formulario.value.precio) < 0
    ) {
        error.value = 'El precio debe ser un número válido.';
        return;
    }

    guardando.value = true;

    try {
        const datos = {
            ...formulario.value,
            nombre: formulario.value.nombre.trim(),
            precio: Number(formulario.value.precio),
            id_categoria: Number(formulario.value.id_categoria)
        };

        let respuesta;

        if (editando.value) {
            respuesta = await actualizarProducto(productoEditando.value, datos);
            mensaje.value = respuesta.mensaje || 'Producto actualizado correctamente.';
        } else {
            respuesta = await registrarProducto(datos);
            mensaje.value = respuesta.mensaje || 'Producto registrado correctamente.';
        }

        limpiarFormulario();
        await cargarDatos();

    } catch (err) {
        error.value = err.response?.data?.mensaje ||
            'No fue posible guardar el producto.';
    } finally {
        guardando.value = false;
    }
};

const editarProducto = (producto) => {
    productoEditando.value = producto.id_producto;
    editando.value = true;

    formulario.value = {
        nombre: producto.nombre || '',
        descripcion: producto.descripcion || '',
        precio: producto.precio,
        imagen_url: producto.imagen_url || '',
        disponible: producto.disponible,
        id_categoria: String(producto.id_categoria)
    };

    mensaje.value = '';
    error.value = '';
};

const eliminarProductoCatalogo = async (id) => {
    const confirmar = window.confirm(
        '¿Estás seguro de que deseas eliminar este producto?'
    );

    if (!confirmar) return;

    mensaje.value = '';
    error.value = '';

    try {
        const respuesta = await eliminarProducto(id);
        mensaje.value = respuesta.mensaje || 'Producto eliminado correctamente.';
        await cargarDatos();

    } catch (err) {
        error.value = err.response?.data?.mensaje ||
            'No fue posible eliminar el producto.';
    }
};

const cambiarPrecio = async (producto) => {
    const nuevoPrecio = window.prompt(
        `Ingresa el nuevo precio de ${producto.nombre}:`,
        producto.precio
    );

    if (nuevoPrecio === null) return;

    if (
        nuevoPrecio.trim() === '' ||
        !Number.isFinite(Number(nuevoPrecio)) ||
        Number(nuevoPrecio) < 0
    ) {
        error.value = 'Ingresa un precio válido.';
        return;
    }

    mensaje.value = '';
    error.value = '';

    try {
        const respuesta = await actualizarPrecioProducto(
            producto.id_producto,
            Number(nuevoPrecio)
        );

        mensaje.value = respuesta.mensaje || 'Precio actualizado correctamente.';
        await cargarDatos();

    } catch (err) {
        error.value = err.response?.data?.mensaje ||
            'No fue posible actualizar el precio.';
    }
};

onMounted(cargarDatos);
</script>

<template>
    <section class="productos-admin">
        <h2>Gestión de productos</h2>
        <p>Registra y consulta los productos de D'Casta Empanadas.</p>

        <div class="formulario-producto">
            <h3>
                {{ editando ? 'Modificar producto' : 'Registrar nuevo producto' }}
            </h3>

            <form @submit.prevent="guardarProducto">
                <div>
                    <label for="nombre-producto">Nombre del producto</label>
                    <input
                        id="nombre-producto"
                        v-model="formulario.nombre"
                        type="text"
                        placeholder="Nombre del producto"
                        required
                    >
                </div>

                <div>
                    <label for="descripcion-producto">Descripción</label>
                    <textarea
                        id="descripcion-producto"
                        v-model="formulario.descripcion"
                        placeholder="Descripción del producto"
                    ></textarea>
                </div>

                <div>
                    <label for="precio-producto">Precio</label>
                    <input
                        id="precio-producto"
                        v-model="formulario.precio"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Precio"
                        required
                    >
                </div>

                <div>
                    <label for="imagen-producto">URL de imagen</label>
                    <input
                        id="imagen-producto"
                        v-model="formulario.imagen_url"
                        type="url"
                        placeholder="URL de la imagen"
                    >
                </div>

                <div>
                    <label for="categoria-producto">Categoría</label>
                    <select
                        id="categoria-producto"
                        v-model="formulario.id_categoria"
                        required
                    >
                        <option value="" disabled>Selecciona una categoría</option>

                        <option
                            v-for="categoria in categorias"
                            :key="categoria.id_categoria"
                            :value="String(categoria.id_categoria)"
                        >
                            {{ categoria.nombre }}
                        </option>
                    </select>
                </div>

                <div>
                    <label>
                        <input
                            v-model="formulario.disponible"
                            type="checkbox"
                        >
                        Producto disponible
                    </label>
                </div>

                <button type="submit" :disabled="guardando">
                    {{
                        guardando
                            ? 'Guardando...'
                            : editando
                                ? 'Guardar cambios'
                                : 'Registrar producto'
                    }}
                </button>

                <button
                    v-if="editando"
                    type="button"
                    @click="limpiarFormulario"
                >
                    Cancelar edición
                </button>
            </form>

            <p v-if="mensaje">{{ mensaje }}</p>
            <p v-if="error">{{ error }}</p>
        </div>

        <div class="lista-productos">
            <h3>Productos registrados</h3>

            <p v-if="cargando">Cargando productos...</p>

            <p v-else-if="productos.length === 0">
                No hay productos registrados.
            </p>

            <div v-else>
                <div
                    v-for="producto in productos"
                    :key="producto.id_producto"
                >
                    <h4>{{ producto.nombre }}</h4>
                    <p>{{ producto.descripcion }}</p>
                    <p>Precio: ${{ producto.precio }}</p>
                    <p>Categoría: {{ producto.categoria }}</p>
                    <p>
                        Disponibilidad:
                        {{ producto.disponible ? 'Disponible' : 'No disponible' }}
                    </p>

                    <button @click="editarProducto(producto)">
                        Editar producto
                    </button>

                    <button @click="cambiarPrecio(producto)">
                        Actualizar precio
                    </button>

                    <button @click="eliminarProductoCatalogo(producto.id_producto)">
                        Eliminar producto
                    </button>
                </div>
            </div>
        </div>
    </section>
</template>
