
<script setup>
import { ref } from 'vue';
import { iniciarSesionAdmin } from '../services/adminService';

const correo = ref('');
const password = ref('');
const mostrarPassword = ref(false);
const cargando = ref(false);
const error = ref('');

const emit = defineEmits(['login-exitoso']);

const iniciarSesion = async () => {
    error.value = '';
    cargando.value = true;

    try {
        const respuesta = await iniciarSesionAdmin({
            correo: correo.value,
            password: password.value
        });

        localStorage.setItem('tokenAdmin', respuesta.token);
        localStorage.setItem('administrador', JSON.stringify(respuesta.administrador));

        emit('login-exitoso', respuesta.administrador);
    } catch (err) {
        error.value = err.response?.data?.mensaje || 'No fue posible iniciar sesión';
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

            <form @submit.prevent="iniciarSesion">
                <div class="campo-admin">
                    <label for="correo-admin">Correo electrónico</label>
                    <input
                        id="correo-admin"
                        v-model="correo"
                        type="email"
                        placeholder="Correo del administrador"
                        required
                    >
                </div>

                <div class="campo-admin">
                    <label for="password-admin">Contraseña</label>
                    <div class="password-admin">
                        <input
                            id="password-admin"
                            v-model="password"
                            :type="mostrarPassword ? 'text' : 'password'"
                            placeholder="Ingresa tu contraseña"
                            required
                        >

                        <button
                            type="button"
                            @click="mostrarPassword = !mostrarPassword"
                        >
                            {{ mostrarPassword ? 'Ocultar' : 'Mostrar' }}
                        </button>
                    </div>
                </div>

                <p v-if="error" class="error-admin">{{ error }}</p>

                <button type="submit" :disabled="cargando">
                    {{ cargando ? 'Ingresando...' : 'Iniciar sesión' }}
                </button>
            </form>
        </div>
    </section>
</template>
