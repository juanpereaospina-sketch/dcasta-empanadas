<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import {
    obtenerProductosAdmin,
    obtenerCategoriasAdmin,
    registrarProducto,
    actualizarProducto,
    eliminarProducto,
    resolverImagenProducto
} from '../services/catalogoService';

const productos = ref([]);
const categorias = ref([]);
const cargando = ref(false);
const guardando = ref(false);

const mensaje = ref('');
const error = ref('');

const modalProducto = ref(false);
const modalEliminar = ref(false);

const editando = ref(false);
const productoEditando = ref(null);
const vistaPreviaImagen = ref('');
const imagenTemporal = ref('');
const imagenInputKey = ref(0);

const productoSeleccionado = ref(null);

const busqueda = ref('');
const filtroCategoria = ref('');

const formulario = ref({
    nombre: '',
    descripcion: '',
    precio: '',
    imagen_url: '',
    imagen: null,
    disponible: true,
    id_categoria: ''
});

const errores = ref({});
const formularioEnviado = ref(false);

const productosFiltrados = computed(() => {
    return productos.value.filter(producto => {
        const coincideNombre = producto.nombre
            .toLowerCase()
            .includes(busqueda.value.toLowerCase());

        const coincideCategoria = !filtroCategoria.value ||
            String(producto.id_categoria) === filtroCategoria.value;

        return coincideNombre && coincideCategoria;
    });
});

const formatearPrecio = (precio) => {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0
    }).format(Number(precio) || 0);
};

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
        imagen: null,
        disponible: true,
        id_categoria: ''
    };

    if (imagenTemporal.value) {
        URL.revokeObjectURL(imagenTemporal.value);
        imagenTemporal.value = '';
    }

    vistaPreviaImagen.value = '';
    imagenInputKey.value += 1;

    errores.value = {};
    formularioEnviado.value = false;

    editando.value = false;
    productoEditando.value = null;
};


const seleccionarImagen = (evento) => {
    const imagen = evento.target.files?.[0];
    if (!imagen) return;

    mensaje.value = '';
    error.value = '';

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(imagen.type)) {
        descartarImagenTemporal();
        error.value = 'La imagen debe ser JPG, PNG o WebP.';
        evento.target.value = '';
        return;
    }

    if (imagen.size > 5 * 1024 * 1024) {
        descartarImagenTemporal();
        error.value = 'La imagen no puede superar los 5 MB.';
        evento.target.value = '';
        return;
    }

    descartarImagenTemporal();

    formulario.value.imagen = imagen;
    imagenTemporal.value = URL.createObjectURL(imagen);
    vistaPreviaImagen.value = imagenTemporal.value;
};

const descartarImagenTemporal = () => {
    if (imagenTemporal.value) URL.revokeObjectURL(imagenTemporal.value);

    imagenTemporal.value = '';
    formulario.value.imagen = null;
    vistaPreviaImagen.value = resolverImagenProducto(formulario.value.imagen_url) || '';
};

const abrirRegistro = () => {
    limpiarFormulario();
    mensaje.value = '';
    error.value = '';
    modalProducto.value = true;
};

const cerrarModalProducto = () => {
    modalProducto.value = false;
    limpiarFormulario();
};

const validarCampo = (campo) => {
    const valor = formulario.value[campo];

    if (campo === 'nombre') {
        if (!valor.trim()) {
            errores.value.nombre = 'El nombre del producto es obligatorio.';
        } else if (valor.trim().length < 3) {
            errores.value.nombre = 'El nombre debe tener al menos 3 caracteres.';
        } else {
            delete errores.value.nombre;
        }
    }

    if (campo === 'precio') {
        if (valor === '' || valor === null) {
            errores.value.precio = 'El precio es obligatorio.';
        } else if (!Number.isFinite(Number(valor)) || Number(valor) < 0) {
            errores.value.precio = 'Ingresa un precio válido.';
        } else {
            delete errores.value.precio;
        }
    }

    if (campo === 'id_categoria') {
        if (!valor) {
            errores.value.id_categoria = 'Selecciona una categoría.';
        } else {
            delete errores.value.id_categoria;
        }
    }
};

const validarFormulario = () => {
    formularioEnviado.value = true;

    ['nombre', 'precio', 'id_categoria'].forEach(validarCampo);

    return Object.keys(errores.value).length === 0;
};

const guardarProducto = async () => {
    mensaje.value = '';
    error.value = '';

    if (!validarFormulario()) return;

    guardando.value = true;

    try {
        const datos = {
            ...formulario.value,
            nombre: formulario.value.nombre.trim(),
            descripcion: formulario.value.descripcion.trim(),
            precio: Number(formulario.value.precio),
            id_categoria: Number(formulario.value.id_categoria),
            imagen_url: formulario.value.imagen_url.trim()
        };

        let respuesta;

        if (editando.value) {
            respuesta = await actualizarProducto(productoEditando.value, datos);
            mensaje.value = respuesta.mensaje || 'Producto actualizado correctamente.';
        } else {
            respuesta = await registrarProducto(datos);
            mensaje.value = respuesta.mensaje || 'Producto registrado correctamente.';
        }

        modalProducto.value = false;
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
    if (imagenTemporal.value) URL.revokeObjectURL(imagenTemporal.value);

    imagenInputKey.value += 1;
    productoEditando.value = producto.id_producto;
    editando.value = true;
    vistaPreviaImagen.value = resolverImagenProducto(producto.imagen_url) || '';
    imagenTemporal.value = '';

    formulario.value = {
        nombre: producto.nombre || '',
        descripcion: producto.descripcion || '',
        precio: producto.precio,
        imagen_url: producto.imagen_url || '',
        imagen: null,
        disponible: producto.disponible ?? true,
        id_categoria: String(producto.id_categoria ?? '')
    };

    errores.value = {};
    formularioEnviado.value = false;
    mensaje.value = '';
    error.value = '';
    modalProducto.value = true;
};

const abrirModalEliminar = (producto) => {
    productoSeleccionado.value = producto;
    modalEliminar.value = true;
};

const confirmarEliminar = async () => {
    mensaje.value = '';
    error.value = '';

    try {
        const respuesta = await eliminarProducto(
            productoSeleccionado.value.id_producto
        );

        mensaje.value = respuesta.mensaje || 'Producto eliminado correctamente.';
        modalEliminar.value = false;
        await cargarDatos();
    } catch (err) {
        modalEliminar.value = false;
        error.value = err.response?.data?.mensaje ||
            'No fue posible eliminar el producto.';
    }
};

onMounted(cargarDatos);
onBeforeUnmount(() => {
    if (imagenTemporal.value) URL.revokeObjectURL(imagenTemporal.value);
});
</script>

<template>
    <section class="productos-admin">

        <div class="productos-admin-encabezado">
            <div>
                <span class="productos-admin-etiqueta">ADMINISTRACIÓN</span>
                <h2>Gestión de productos</h2>
                <p>Administra el catálogo de D'Casta Empanadas.</p>
            </div>


            <button class="btn-producto-principal" @click="abrirRegistro">
                <span>+</span> Nuevo producto
            </button>
        </div>

        <!-- Modal de registro y edición -->
        <div
            v-if="modalProducto"
            class="productos-modal-fondo"
            @click.self="cerrarModalProducto"
        >
            <section class="productos-modal productos-modal-formulario">
                <div class="productos-modal-encabezado">
                    <div>
                        <span class="productos-admin-etiqueta">
                            {{ editando ? 'ACTUALIZACIÓN' : 'NUEVO REGISTRO' }}
                        </span>
                        <h3>{{ editando ? 'Editar producto' : 'Registrar producto' }}</h3>
                        <p>Completa la información del producto.</p>
                    </div>

                    <button
                        type="button"
                        class="productos-modal-cerrar"
                        @click="cerrarModalProducto"
                    >
                        ×
                    </button>
                </div>

                <form @submit.prevent="guardarProducto" novalidate>
                    <div class="productos-form-grid">

                        <div class="productos-campo">
                            <label for="nombre-producto">Nombre del producto *</label>
                            <input
                                id="nombre-producto"
                                v-model="formulario.nombre"
                                type="text"
                                placeholder="Nombre del producto"
                                :class="{ 'campo-invalido': errores.nombre }"
                                @blur="validarCampo('nombre')"
                                @input="formularioEnviado && validarCampo('nombre')"
                            >
                            <small v-if="errores.nombre" class="productos-error-campo">
                                {{ errores.nombre }}
                            </small>
                        </div>

                        <div class="productos-campo">
                            <label for="precio-producto">Precio (COP) *</label>
                            <input
                                id="precio-producto"
                                v-model="formulario.precio"
                                type="number"
                                min="0"
                                step="1"
                                placeholder="Precio"
                                :class="{ 'campo-invalido': errores.precio }"
                                @blur="validarCampo('precio')"
                                @input="formularioEnviado && validarCampo('precio')"
                            >
                            <small v-if="errores.precio" class="productos-error-campo">
                                {{ errores.precio }}
                            </small>
                        </div>

                        <div class="productos-campo productos-campo-completo">
                            <label for="descripcion-producto">Descripción</label>
                            <textarea
                                id="descripcion-producto"
                                v-model="formulario.descripcion"
                                rows="3"
                                placeholder="Descripción del producto"
                            ></textarea>
                        </div>

                        <div class="productos-campo productos-campo-completo">
                            <label for="imagen-producto">Fotografía del producto</label>
                            <input
                                :key="imagenInputKey"
                                id="imagen-producto"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                @change="seleccionarImagen"
                            >
                            <small class="productos-ayuda-campo">
                                JPG, PNG o WebP. Máximo 5 MB.
                            </small>

                            <div
                                v-if="vistaPreviaImagen"
                                class="producto-imagen-vista-previa"
                            >
                                <img
                                    :src="vistaPreviaImagen"
                                    alt="Vista previa de la fotografía"
                                >
                            </div>
                        </div>

                        <div class="productos-campo productos-campo-completo">
                            <label for="categoria-producto">Categoría *</label>
                            <select
                                id="categoria-producto"
                                v-model="formulario.id_categoria"
                                :class="{ 'campo-invalido': errores.id_categoria }"
                                @change="validarCampo('id_categoria')"
                            >
                                <option value="">Selecciona una categoría</option>
                                <option
                                    v-for="categoria in categorias"
                                    :key="categoria.id_categoria"
                                    :value="String(categoria.id_categoria)"
                                >
                                    {{ categoria.nombre }}
                                </option>
                            </select>
                            <small v-if="errores.id_categoria" class="productos-error-campo">
                                {{ errores.id_categoria }}
                            </small>
                        </div>

                        <label class="productos-disponibilidad">
                            <input
                                v-model="formulario.disponible"
                                type="checkbox"
                            >
                            <span></span>
                            Producto disponible en el catálogo
                        </label>
                    </div>

                    <div class="productos-modal-acciones">
                        <button
                            type="button"
                            class="productos-btn-secundario"
                            @click="cerrarModalProducto"
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            class="btn-producto-principal"
                            :disabled="guardando"
                        >
                            {{
                                guardando
                                    ? 'Guardando...'
                                    : editando
                                        ? 'Guardar cambios'
                                        : 'Registrar producto'
                            }}
                        </button>
                    </div>
                </form>
            </section>
        </div>


        <div class="productos-admin-resumen">
            <div class="producto-resumen-card">
                <span>Total de productos</span>
                <strong>{{ productos.length }}</strong>
                <small>Productos registrados</small>
            </div>

            <div class="producto-resumen-card">
                <span>Disponibles</span>
                <strong>{{ productos.filter(p => p.disponible).length }}</strong>
                <small>En el catálogo</small>
            </div>

            <div class="producto-resumen-card">
                <span>No disponibles</span>
                <strong>{{ productos.filter(p => !p.disponible).length }}</strong>
                <small>Fuera del catálogo</small>
            </div>
        </div>

        <div v-if="mensaje" class="productos-alerta productos-alerta-exito">
            <span>✓</span> {{ mensaje }}
            <button @click="mensaje = ''" aria-label="Cerrar mensaje">×</button>
        </div>

        <div v-if="error" class="productos-alerta productos-alerta-error">
            <span>!</span> {{ error }}
            <button @click="error = ''" aria-label="Cerrar mensaje">×</button>
        </div>

        <div class="productos-admin-listado">
            <div class="productos-listado-encabezado">
                <div>
                    <h3>Productos registrados</h3>
                    <p>Consulta y administra tus productos.</p>
                </div>

                <span class="productos-contador">
                    {{ productosFiltrados.length }} productos
                </span>
            </div>

        
            <div class="productos-filtros">
                <div class="productos-busqueda">
                    <span>⌕</span>
                    <input
                        v-model="busqueda"
                        type="search"
                        placeholder="Buscar producto por nombre..."
                    >
                </div>

                <select v-model="filtroCategoria">
                    <option value="">Todas las categorías</option>
                    <option
                        v-for="categoria in categorias"
                        :key="categoria.id_categoria"
                        :value="String(categoria.id_categoria)"
                    >
                        {{ categoria.nombre }}
                    </option>
                </select>
            </div>

            <div v-if="cargando" class="productos-estado">
                <span class="productos-cargando"></span>
                <p>Cargando productos...</p>
            </div>

            <div v-else-if="productosFiltrados.length === 0" class="productos-estado">
                <span class="productos-estado-icono">⌕</span>
                <h3>No se encontraron productos</h3>
                <p>Intenta cambiar la búsqueda o registra un producto nuevo.</p>
            </div>

            <div v-else class="productos-grid">
                <article
                    v-for="producto in productosFiltrados"
                    :key="producto.id_producto"
                    class="producto-admin-card"
                >
                    <div class="producto-admin-imagen">
                        <img
                            v-if="producto.imagen_url"
                            :src="resolverImagenProducto(producto.imagen_url)"
                            :alt="producto.nombre"
                        >
                        <span v-else>Sin imagen</span>
                    </div>

                    <div class="producto-admin-informacion">
                        <span
                            class="producto-estado"
                            :class="producto.disponible ? 'estado-disponible' : 'estado-no-disponible'"
                        >
                            {{ producto.disponible ? 'Disponible' : 'No disponible' }}
                        </span>
                        <span class="producto-admin-categoria">
                            {{ producto.categoria || 'Sin categoría' }}
                        </span>

                        <h4>{{ producto.nombre }}</h4>

                        <p class="producto-admin-descripcion">
                            {{ producto.descripcion || 'Sin descripción disponible.' }}
                        </p>

                        <div class="producto-admin-precio">
                            {{ formatearPrecio(producto.precio) }}
                        </div>

                        <div class="producto-admin-acciones">
                            <button
                                class="producto-btn-editar"
                                @click="editarProducto(producto)"
                            >
                                Editar
                            </button>

                            <button
                                class="producto-btn-eliminar"
                                @click="abrirModalEliminar(producto)"
                                aria-label="Eliminar producto"
                            >
                                Eliminar
                            </button>
                        </div>
                    </div>
                </article>
            </div>
        </div>

        <!-- Modal de confirmación de eliminación -->
        <div
            v-if="modalEliminar"
            class="productos-modal-fondo"
            @click.self="modalEliminar = false"
        >
            <section class="productos-modal productos-modal-pequeno productos-modal-confirmacion">
                <div class="productos-eliminar-icono">!</div>

                <h3>¿Eliminar producto?</h3>

                <p>
                    ¿Estás seguro de que deseas eliminar
                    <strong>{{ productoSeleccionado?.nombre }}</strong>?
                    Esta acción no se puede deshacer.
                </p>

                <div class="productos-modal-acciones">
                    <button
                        class="productos-btn-secundario"
                        @click="modalEliminar = false"
                    >
                        Cancelar
                    </button>

                    <button
                        class="productos-btn-confirmar-eliminar"
                        @click="confirmarEliminar"
                    >
                        Sí, eliminar
                    </button>
                </div>
            </section>
        </div>

    </section>
</template>