
<script setup>
import { onMounted, ref } from 'vue';
import {
    obtenerCategoriasAdmin,
    crearCategoria,
    actualizarCategoria,
    cambiarEstadoCategoria
} from '../services/catalogoService';

const categorias = ref([]);
const nombre = ref('');
const categoriaEditando = ref(null);
const cargando = ref(false);
const guardando = ref(false);
const guardandoEstado = ref(false);

const mensaje = ref('');
const error = ref('');
const errorNombre = ref('');

const modalDesactivar = ref(false);
const categoriaSeleccionada = ref(null);

const validarNombre = () => {
    if (!nombre.value.trim()) {
        errorNombre.value = 'Este campo es obligatorio.';
        return false;
    }

    errorNombre.value = '';
    return true;
};

const cargarCategorias = async () => {
    cargando.value = true;
    error.value = '';

    try {
        categorias.value = await obtenerCategoriasAdmin();
    } catch (err) {
        error.value = err.response?.data?.mensaje ||
            'No fue posible cargar las categorías.';
    } finally {
        cargando.value = false;
    }
};

const limpiarFormulario = () => {
    nombre.value = '';
    categoriaEditando.value = null;
    errorNombre.value = '';
};

const guardarCategoria = async () => {
    if (!validarNombre()) return;

    const nombreLimpio = nombre.value.trim();

    guardando.value = true;
    mensaje.value = '';
    error.value = '';

    try {
        const respuesta = categoriaEditando.value
            ? await actualizarCategoria(categoriaEditando.value, nombreLimpio)
            : await crearCategoria(nombreLimpio);

        mensaje.value = respuesta.mensaje;
        limpiarFormulario();
        await cargarCategorias();
    } catch (err) {
        error.value = err.response?.data?.mensaje ||
            'No fue posible guardar la categoría.';
    } finally {
        guardando.value = false;
    }
};

const editarCategoria = (categoria) => {
    categoriaEditando.value = categoria.id_categoria;
    nombre.value = categoria.nombre;
    mensaje.value = '';
    error.value = '';
    errorNombre.value = '';
};

const abrirModalDesactivar = (categoria) => {
    categoriaSeleccionada.value = categoria;
    modalDesactivar.value = true;
    mensaje.value = '';
    error.value = '';
};

const cerrarModalDesactivar = () => {
    if (guardandoEstado.value) return;

    modalDesactivar.value = false;
    categoriaSeleccionada.value = null;
};

const cambiarEstado = async (categoria, nuevoEstado) => {
    mensaje.value = '';
    error.value = '';

    try {
        const respuesta = await cambiarEstadoCategoria(
            categoria.id_categoria,
            nuevoEstado
        );

        mensaje.value = respuesta.mensaje;
        await cargarCategorias();
    } catch (err) {
        error.value = err.response?.data?.mensaje ||
            'No fue posible cambiar el estado de la categoría.';
    }
};

const confirmarDesactivacion = async () => {
    if (!categoriaSeleccionada.value) return;

    guardandoEstado.value = true;
    mensaje.value = '';
    error.value = '';

    try {
        const respuesta = await cambiarEstadoCategoria(
            categoriaSeleccionada.value.id_categoria,
            false
        );

        mensaje.value = respuesta.mensaje ||
            'Categoría desactivada correctamente.';

        modalDesactivar.value = false;
        categoriaSeleccionada.value = null;

        await cargarCategorias();
    } catch (err) {
        modalDesactivar.value = false;
        categoriaSeleccionada.value = null;

        error.value = err.response?.data?.mensaje ||
            'No fue posible desactivar la categoría.';
    } finally {
        guardandoEstado.value = false;
    }
};

const alternarEstado = async (categoria) => {
    if (categoria.estado) {
        abrirModalDesactivar(categoria);
        return;
    }

    await cambiarEstado(categoria, true);
};

onMounted(cargarCategorias);
</script>

<template>
    <section class="categorias-admin">

        <div class="categorias-admin-encabezado">
            <div>
                <span class="productos-admin-etiqueta">ADMINISTRACIÓN</span>
                <h2>Gestión de categorías</h2>
                <p>
                    Organiza las categorías que aparecen en el catálogo
                    de D'Casta Empanadas.
                </p>
            </div>

            <span class="categorias-admin-contador">
                {{ categorias.length }}
                {{ categorias.length === 1 ? 'categoría' : 'categorías' }}
            </span>
        </div>

        <form class="categoria-formulario" @submit.prevent="guardarCategoria">
            <div class="categoria-formulario-encabezado">
                <h3>
                    {{ categoriaEditando ? 'Editar categoría' : 'Nueva categoría' }}
                </h3>
                <p>
                    {{ categoriaEditando
                        ? 'Actualiza el nombre de esta categoría.'
                        : 'Agrega una categoría para organizar tus productos.'
                    }}
                </p>
            </div>

            <label for="nombre-categoria">
                Nombre de la categoría
            </label>

            <div class="categoria-formulario-controles">
                <div class="categoria-campo-contenedor">
                    <input
                        id="nombre-categoria"
                        v-model="nombre"
                        type="text"
                        maxlength="100"
                        placeholder="Ej. Empanadas especiales"
                        :class="{ 'campo-invalido': errorNombre }"
                        :aria-invalid="!!errorNombre"
                        aria-describedby="error-nombre-categoria"
                        @input="validarNombre"
                        @blur="validarNombre"
                    >

                    <p
                        v-if="errorNombre"
                        id="error-nombre-categoria"
                        class="campo-error"
                        role="alert"
                    >
                        {{ errorNombre }}
                    </p>
                </div>

                <button type="submit" :disabled="guardando">
                    {{
                        guardando
                            ? 'Guardando...'
                            : categoriaEditando
                                ? 'Guardar cambios'
                                : 'Crear categoría'
                    }}
                </button>

                <button
                    v-if="categoriaEditando"
                    type="button"
                    class="boton-secundario"
                    @click="limpiarFormulario"
                >
                    Cancelar
                </button>
            </div>
        </form>

        <p v-if="mensaje" class="admin-mensaje" role="status">
            {{ mensaje }}
        </p>

        <p v-if="error" class="admin-error" role="alert">
            {{ error }}
        </p>

        <div class="categorias-admin-lista">

            <div class="categorias-admin-lista-encabezado">
                <div>
                    <h3>Categorías registradas</h3>
                    <p>Administra las categorías de tu catálogo.</p>
                </div>
            </div>

            <div v-if="cargando" class="categorias-admin-estado">
                <span class="productos-cargando"></span>
                <p>Cargando categorías...</p>
            </div>

            <div
                v-else-if="categorias.length === 0"
                class="categorias-admin-estado"
            >
                <h4>Aún no hay categorías</h4>
                <p>Crea la primera categoría para organizar tus productos.</p>
            </div>

            <template v-else>
                <article
                    v-for="categoria in categorias"
                    :key="categoria.id_categoria"
                    class="categoria-admin-tarjeta"
                >
                    <div class="categoria-admin-informacion">
                        <div class="categoria-admin-icono">
                            <span>✦</span>
                        </div>

                        <div class="categoria-admin-datos">
                            <h4>{{ categoria.nombre }}</h4>

                            <span
                                :class="[
                                    'producto-estado',
                                    categoria.estado
                                        ? 'estado-disponible'
                                        : 'estado-no-disponible'
                                ]"
                            >
                                {{ categoria.estado ? 'Activa' : 'Inactiva' }}
                            </span>
                        </div>
                    </div>

                    <div class="categoria-admin-acciones">
                        <button
                            type="button"
                            class="boton-secundario"
                            @click="editarCategoria(categoria)"
                        >
                            Editar
                        </button>

                        <button
                            type="button"
                            :class="categoria.estado
                                ? 'boton-peligro'
                                : 'categoria-boton-activar'"
                            @click="alternarEstado(categoria)"
                        >
                            {{ categoria.estado ? 'Desactivar' : 'Activar' }}
                        </button>
                    </div>
                </article>
            </template>
        </div>

        <div
            v-if="modalDesactivar"
            class="productos-modal-fondo"
            @click.self="cerrarModalDesactivar"
        >
            <section
                class="productos-modal productos-modal-pequeno productos-modal-confirmacion"
                role="dialog"
                aria-modal="true"
                aria-labelledby="titulo-desactivar-categoria"
            >
                <div class="productos-eliminar-icono">!</div>

                <h3 id="titulo-desactivar-categoria">
                    ¿Desactivar categoría?
                </h3>

                <p>
                    ¿Estás seguro de que deseas desactivar
                    <strong>{{ categoriaSeleccionada?.nombre }}</strong>?
                    Sus productos dejarán de aparecer en el catálogo.
                </p>

                <div class="productos-modal-acciones">
                    <button
                        type="button"
                        class="productos-btn-secundario"
                        :disabled="guardandoEstado"
                        @click="cerrarModalDesactivar"
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        class="productos-btn-confirmar-eliminar"
                        :disabled="guardandoEstado"
                        @click="confirmarDesactivacion"
                    >
                        {{ guardandoEstado ? 'Desactivando...' : 'Sí, desactivar' }}
                    </button>
                </div>
            </section>
        </div>

    </section>
</template>
