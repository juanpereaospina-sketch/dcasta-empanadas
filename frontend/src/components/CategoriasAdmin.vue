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
const mensaje = ref('');
const error = ref('');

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
};

const guardarCategoria = async () => {
    const nombreLimpio = nombre.value.trim();

    if (!nombreLimpio) {
        error.value = 'Escribe el nombre de la categoría.';
        return;
    }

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
};

const alternarEstado = async (categoria) => {
    const nuevoEstado = !categoria.estado;

    if (
        !nuevoEstado &&
        !window.confirm(
            `Al desactivar "${categoria.nombre}", sus productos dejarán de aparecer en el catálogo. ¿Deseas continuar?`
        )
    ) {
        return;
    }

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

onMounted(cargarCategorias);
</script>

<template>
    <section class="categorias-admin">
        <h2>Gestión de categorías</h2>
        <p>Organiza las categorías que aparecen en el catálogo de D'Casta.</p>

        <form class="categoria-formulario" @submit.prevent="guardarCategoria">
            <label for="nombre-categoria">
                {{ categoriaEditando ? 'Nombre de la categoría' : 'Nueva categoría' }}
            </label>
            <div class="categoria-formulario-controles">
                <input
                    id="nombre-categoria"
                    v-model="nombre"
                    type="text"
                    maxlength="100"
                    placeholder="Ej. Empanadas especiales"
                    required
                >
                <button type="submit" :disabled="guardando">
                    {{ guardando ? 'Guardando...' : categoriaEditando ? 'Guardar cambios' : 'Crear categoría' }}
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

        <p v-if="mensaje" class="admin-mensaje" role="status">{{ mensaje }}</p>
        <p v-if="error" class="admin-error" role="alert">{{ error }}</p>

        <div class="categorias-admin-lista">
            <h3>Categorías registradas</h3>
            <p v-if="cargando">Cargando categorías...</p>
            <p v-else-if="categorias.length === 0">
                Aún no hay categorías. Crea la primera para organizar tus productos.
            </p>

            <template v-else>
                <article
                    v-for="categoria in categorias"
                    :key="categoria.id_categoria"
                    class="categoria-admin-tarjeta"
                >
                    <div>
                        <h4>{{ categoria.nombre }}</h4>
                        <span
                            :class="[
                                'producto-estado',
                                categoria.estado ? 'estado-disponible' : 'estado-no-disponible'
                            ]"
                        >
                            {{ categoria.estado ? 'Activa' : 'Inactiva' }}
                        </span>
                    </div>
                    <div class="categoria-admin-acciones">
                        <button class="boton-secundario" @click="editarCategoria(categoria)">
                            Editar
                        </button>
                        <button
                            :class="categoria.estado ? 'boton-peligro' : 'boton-secundario'"
                            @click="alternarEstado(categoria)"
                        >
                            {{ categoria.estado ? 'Desactivar' : 'Activar' }}
                        </button>
                    </div>
                </article>
            </template>
        </div>
    </section>
</template>
