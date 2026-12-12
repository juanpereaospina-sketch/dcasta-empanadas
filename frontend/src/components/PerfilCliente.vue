
<script setup>
import { ref } from 'vue';
import { actualizarPerfilCliente } from '../services/authService';

const props = defineProps({
    cliente: {
        type: Object,
        required: true
    }
});

const emit = defineEmits([
    'cerrar',
    'actualizar-perfil',
    'cerrar-sesion'
]);

// Controlar si el perfil está en modo edición
const editando = ref(false);

// Datos del formulario
const nombre = ref(props.cliente.nombre_completo || '');
const telefono = ref(props.cliente.telefono || '');
const direccion = ref(props.cliente.direccion || '');

// Mensajes
const errorPerfil = ref('');
const mensajeExito = ref('');
const guardando = ref(false);

// Activar edición
const editarPerfil = () => {
    editando.value = true;
    errorPerfil.value = '';
    mensajeExito.value = '';
};

// Cancelar edición
const cancelarEdicion = () => {
    nombre.value = props.cliente.nombre_completo || '';
    telefono.value = props.cliente.telefono || '';
    direccion.value = props.cliente.direccion || '';

    editando.value = false;
    errorPerfil.value = '';
};

// Guardar cambios
const guardarPerfil = async () => {
    errorPerfil.value = '';
    mensajeExito.value = '';

    if (!nombre.value.trim()) {
        errorPerfil.value = 'Ingresa tu nombre completo.';
        return;
    }

    if (!/^3\d{9}$/.test(telefono.value)) {
        errorPerfil.value = 'Ingresa un número telefónico válido.';
        return;
    }

    const token = localStorage.getItem('tokenCliente');

    if (!token) {
        errorPerfil.value = 'Tu sesión ha expirado. Inicia sesión nuevamente.';
        return;
    }

    guardando.value = true;

    try {
        const datosActualizados = {
            nombre_completo: nombre.value.trim(),
            telefono: telefono.value.trim(),
            direccion: direccion.value.trim()
        };

        await actualizarPerfilCliente(token, datosActualizados);

        const clienteActualizado = {
            ...props.cliente,
            ...datosActualizados
        };

        localStorage.setItem(
            'cliente',
            JSON.stringify(clienteActualizado)
        );

        emit('actualizar-perfil', clienteActualizado);

        editando.value = false;
        mensajeExito.value = 'Tus datos se actualizaron correctamente.';

    } catch (error) {
        errorPerfil.value =
            error.response?.data?.mensaje ||
            'No fue posible actualizar tus datos.';
    } finally {
        guardando.value = false;
    }
};
</script>

<template>
    <div class="fondo-modal" @click.self="$emit('cerrar')">
        <div class="modal-perfil">

            <button
                class="boton-cerrar"
                @click="$emit('cerrar')"
                aria-label="Cerrar ventana"
            >
                &times;
            </button>

            <h2>Mi perfil</h2>

            <p class="descripcion-perfil">
                Consulta y administra la información de tu cuenta.
            </p>

            <div class="datos-perfil">

                <div class="campo-perfil">
                    <label for="nombrePerfil">Nombre completo</label>

                    <input
                        id="nombrePerfil"
                        v-model.trim="nombre"
                        type="text"
                        :readonly="!editando"
                    >
                </div>

                <div class="campo-perfil">
                    <label for="telefonoPerfil">Número telefónico</label>

                    <input
                        id="telefonoPerfil"
                        v-model.trim="telefono"
                        type="tel"
                        inputmode="numeric"
                        :readonly="!editando"
                    >
                </div>

                <div class="campo-perfil">
                    <label for="direccionPerfil">Dirección</label>

                    <input
                        id="direccionPerfil"
                        v-model.trim="direccion"
                        type="text"
                        placeholder="No has registrado una dirección"
                        :readonly="!editando"
                    >
                </div>

            </div>

            <p v-if="errorPerfil" class="mensaje-error-perfil">
                {{ errorPerfil }}
            </p>

            <p v-if="mensajeExito" class="mensaje-exito-perfil">
                {{ mensajeExito }}
            </p>

            <div class="acciones-perfil" v-if="!editando">

                <button
                    class="boton-principal-perfil"
                    @click="editarPerfil"
                >
                    Editar perfil
                </button>

                <button
                    class="boton-secundario-perfil"
                    @click="$emit('cerrar-sesion')"
                >
                    Cerrar sesión
                </button>

            </div>

            <div class="acciones-perfil" v-else>

                <button
                    class="boton-principal-perfil"
                    @click="guardarPerfil"
                    :disabled="guardando"
                >
                    {{ guardando ? 'Guardando...' : 'Guardar cambios' }}
                </button>

                <button
                    class="boton-secundario-perfil"
                    @click="cancelarEdicion"
                    :disabled="guardando"
                >
                    Cancelar
                </button>

            </div>

        </div>
    </div>
</template>

<style scoped>
.fondo-modal {
    position: fixed;
    inset: 0;
    z-index: 2000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background: rgba(0, 0, 0, 0.55);
}

.modal-perfil {
    position: relative;
    width: 100%;
    max-width: 430px;
    padding: 35px;
    border-radius: 18px;
    background: var(--blanco);
    box-shadow: 0 10px 35px rgba(0, 0, 0, 0.2);
    text-align: center;
}

.boton-cerrar {
    position: absolute;
    top: 12px;
    right: 16px;
    border: none;
    background: transparent;
    color: var(--marca);
    font-size: 28px;
    cursor: pointer;
}

.modal-perfil h2 {
    margin-bottom: 10px;
    color: var(--marca);
}

.descripcion-perfil {
    margin-bottom: 25px;
    color: var(--texto-secundario);
    font-size: 14px;
    line-height: 1.5;
}

.datos-perfil {
    display: flex;
    flex-direction: column;
    gap: 18px;
    text-align: left;
}

.campo-perfil {
    display: flex;
    flex-direction: column;
    gap: 7px;
}

.campo-perfil label {
    color: var(--marca);
    font-size: 14px;
    font-weight: 600;
}

.campo-perfil input {
    width: 100%;
    padding: 12px;
    border: 1px solid var(--borde);
    border-radius: 9px;
    outline: none;
    background: var(--blanco);
    color: var(--texto);
    font-size: 14px;
}

.campo-perfil input:focus {
    border-color: var(--marca);
    box-shadow: 0 0 0 2px rgba(113, 61, 37, 0.12);
}

.campo-perfil input:read-only {
    background: var(--beige);
}

.acciones-perfil {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 22px;
}

.boton-principal-perfil,
.boton-secundario-perfil {
    width: 100%;
    padding: 13px;
    border: 1px solid var(--marca);
    border-radius: 9px;
    font-weight: 600;
    cursor: pointer;
}

.boton-principal-perfil {
    background: var(--marca);
    color: var(--blanco);
}

.boton-secundario-perfil {
    background: transparent;
    color: var(--marca);
}

.boton-principal-perfil:hover,
.boton-secundario-perfil:hover {
    opacity: 0.85;
}

.boton-principal-perfil:disabled,
.boton-secundario-perfil:disabled {
    opacity: 0.6;
    cursor: not-allowed;
}

.mensaje-error-perfil {
    margin: 15px 0 0;
    color: var(--error);
    font-size: 13px;
}

.mensaje-exito-perfil {
    margin: 15px 0 0;
    color: var(--exito);
    font-size: 13px;
}

@media (max-width: 480px) {
    .modal-perfil {
        padding: 30px 22px;
    }
}
</style>
