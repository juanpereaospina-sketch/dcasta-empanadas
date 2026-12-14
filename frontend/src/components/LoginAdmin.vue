
<script setup>
import { ref } from 'vue';
import { iniciarSesionAdmin } from '../services/adminService';

const correo = ref('');
const password = ref('');
const mostrarPassword = ref(false);
const cargando = ref(false);
const error = ref('');
const errores = ref({});
const camposTocados = ref({});

const emit = defineEmits(['login-exitoso']);

const validarCampo = (campo) => {
    if (campo === 'correo') {
        if (!correo.value.trim()) {
            errores.value.correo = 'Ingresa tu correo electrónico.';
        } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.value.trim())) {
            errores.value.correo = 'Ingresa un correo electrónico válido.';
        } else {
            delete errores.value.correo;
        }
    }

    if (campo === 'password') {
        if (!password.value.trim()) {
            errores.value.password = 'Ingresa tu contraseña.';
        } else {
            delete errores.value.password;
        }
    }
};

const validarFormulario = () => {
    camposTocados.value = {
        correo: true,
        password: true
    };

    validarCampo('correo');
    validarCampo('password');

    return Object.keys(errores.value).length === 0;
};

const iniciarSesion = async () => {
    error.value = '';

    if (!validarFormulario()) return;

    cargando.value = true;

    try {
        const respuesta = await iniciarSesionAdmin({
            correo: correo.value.trim(),
            password: password.value
        });

        localStorage.setItem('tokenAdmin', respuesta.token);
        localStorage.setItem('administrador', JSON.stringify(respuesta.administrador));

        emit('login-exitoso', respuesta.administrador);
    } catch (err) {
        error.value = err.response?.data?.mensaje || 'No fue posible iniciar sesión. Verifica tus credenciales.';
    } finally {
        cargando.value = false;
    }
};
</script>

<template>
    <section class="login-admin">
        <div class="login-admin-contenido">
            <h2>Acceso administrativo</h2>
            <p>Ingresa tus credenciales para continuar.</p>

            <form @submit.prevent="iniciarSesion" novalidate>
                <div class="campo-admin">
                    <label for="correo-admin">Correo electrónico</label>

                    <input
                        id="correo-admin"
                        v-model.trim="correo"
                        type="email"
                        placeholder="Correo del administrador"
                        autocomplete="username"
                        :class="{ 'campo-invalido': errores.correo }"
                        @blur="camposTocados.correo = true; validarCampo('correo')"
                        @input="camposTocados.correo && validarCampo('correo')"
                    >

                    <small v-if="errores.correo" class="error-campo-admin">
                        {{ errores.correo }}
                    </small>
                </div>

                <div class="campo-admin">
                    <label for="password-admin">Contraseña</label>

                    <div class="password-admin">
                        <input
                            id="password-admin"
                            v-model="password"
                            :type="mostrarPassword ? 'text' : 'password'"
                            placeholder="Ingresa tu contraseña"
                            autocomplete="current-password"
                            :class="{ 'campo-invalido': errores.password }"
                            @blur="camposTocados.password = true; validarCampo('password')"
                            @input="camposTocados.password && validarCampo('password')"
                        >

                        <button
                            type="button"
                            @click="mostrarPassword = !mostrarPassword"
                        >
                            {{ mostrarPassword ? 'Ocultar' : 'Mostrar' }}
                        </button>
                    </div>

                    <small v-if="errores.password" class="error-campo-admin">
                        {{ errores.password }}
                    </small>
                </div>

                <p v-if="error" class="error-admin" role="alert">
                    {{ error }}
                </p>

                <button type="submit" :disabled="cargando">
                    {{ cargando ? 'Ingresando...' : 'Iniciar sesión' }}
                </button>
            </form>
        </div>
    </section>
</template>

<style scoped>
.campo-admin input.campo-invalido {
    border-color: var(--error);
    background: #FFF9F7;
}

.campo-admin input.campo-invalido:focus {
    border-color: var(--error);
    box-shadow: 0 0 0 2px rgba(185, 75, 56, 0.12);
}

.error-campo-admin {
    display: block;
    margin-top: 2px;
    color: var(--error);
    font-size: 11px;
    line-height: 1.4;
}
</style>
