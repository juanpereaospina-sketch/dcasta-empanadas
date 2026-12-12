<script setup>
import { ref } from 'vue';
import { registrarCliente, iniciarSesionCliente } from '../services/authService';

const emit = defineEmits(['cerrar', 'iniciar-sesion']);

// Controlar la vista actual de la cuenta
const vistaActual = ref('opciones');

// Datos del formulario de inicio de sesión
const telefono = ref('');
const password = ref('');

// Datos del formulario de registro
const nombreRegistro = ref('');
const telefonoRegistro = ref('');
const passwordRegistro = ref('');
const confirmarPassword = ref('');
const direccionRegistro = ref('');

// Mensaje de error del registro
const errorRegistro = ref('');

const errorLogin = ref('');

// Mostrar u ocultar la contraseña
const mostrarPassword = ref(false);

// Cerrar la ventana y regresar a las opciones
const cerrarModal = () => {
    vistaActual.value = 'opciones';
};

// Validar los datos del registro
const validarRegistro = () => {
    errorRegistro.value = '';

    if (!nombreRegistro.value.trim()) {
        errorRegistro.value = 'Ingresa tu nombre completo.';
        return false;
    }

    if (!/^3\d{9}$/.test(telefonoRegistro.value)) {
        errorRegistro.value = 'Ingresa un número telefónico válido.';
        return false;
    }

    if (passwordRegistro.value.length < 8) {
        errorRegistro.value = 'La contraseña debe tener mínimo 8 caracteres.';
        return false;
    }

    if (passwordRegistro.value !== confirmarPassword.value) {
        errorRegistro.value = 'Las contraseñas no coinciden.';
        return false;
    }

    return true;
}; 

// Registrar una nueva cuenta de cliente
const registrarCuenta = async () => {
    if (!validarRegistro()) {
        return;
    }

    errorRegistro.value = '';

    try {
        const respuesta = await registrarCliente({
            nombre_completo: nombreRegistro.value,
            telefono: telefonoRegistro.value,
            password: passwordRegistro.value,
            direccion: direccionRegistro.value
        });

        console.log('Registro exitoso:', respuesta);

    } catch (error) {
        errorRegistro.value =
            error.response?.data?.mensaje ||
            'No fue posible crear la cuenta. Inténtalo nuevamente.';
    }
};

// Iniciar sesión de un cliente
const iniciarSesion = async () => {
    if (!validarLogin()) {
        return;
    }

    errorLogin.value = '';

    try {
        const respuesta = await iniciarSesionCliente({
            telefono: telefono.value,
            password: password.value
        });

        // Guardar el token de autenticación
        localStorage.setItem('tokenCliente', respuesta.token);

        // Guardar los datos del cliente
        localStorage.setItem('cliente', JSON.stringify(respuesta.cliente));

        // Notificar que el inicio de sesión fue exitoso
        console.log('Inicio de sesión exitoso:', respuesta);

        emit('iniciar-sesion', respuesta.cliente);
        emit('cerrar');

    } catch (error) {
        errorLogin.value =
            error.response?.data?.mensaje ||
            'No fue posible iniciar sesión. Verifica tus datos.';
    }
};

// Validar los datos del inicio de sesión
const validarLogin = () => {
    errorLogin.value = '';

    if (!/^3\d{9}$/.test(telefono.value)) {
        errorLogin.value = 'Ingresa un número telefónico válido.';
        return false;
    }

    if (!password.value.trim()) {
        errorLogin.value = 'Ingresa tu contraseña.';
        return false;
    }

    return true;
};

</script>

<template>
    <div class="fondo-modal" @click.self="$emit('cerrar')">
        <div class="modal-cuenta">

            <button
                class="boton-cerrar"
                @click="$emit('cerrar')"
                aria-label="Cerrar ventana"
            >
                &times;
            </button>

            <h2>Mi cuenta</h2>

            <p class="descripcion-cuenta">
                Accede a tu cuenta para disfrutar de una experiencia más cómoda.
            </p>

            <div v-if="vistaActual === 'opciones'" class="opciones-cuenta">

                <button @click="vistaActual = 'login'">
                    Iniciar sesión
                </button>

                <button @click="vistaActual = 'registro'">
                    Crear cuenta
                </button>

                <button @click="$emit('cerrar')">
                    Continuar como invitado
                </button>

            </div>

            <div v-else-if="vistaActual === 'login'" class="formulario-cuenta">
                <h3>Iniciar sesión</h3>

                <div class="campo-cuenta">
                    <label for="telefonoLogin">Número telefónico</label>

                    <input
                        id="telefonoLogin"
                        v-model.trim="telefono"
                        type="tel"
                        inputmode="numeric"
                        placeholder="Ej. 3001234567"
                        autocomplete="tel"
                    >
                </div>

                <div class="campo-cuenta">
                    <label for="passwordLogin">Contraseña</label>
            
                    <div class="contenedor-password">
                        <input
                            id="passwordLogin"
                            v-model="password"
                            :type="mostrarPassword ? 'text' : 'password'"
                            placeholder="Ingresa tu contraseña"
                            autocomplete="current-password"
                        >
            
                        <button
                            type="button"
                            class="boton-ver-password"
                            @click="mostrarPassword = !mostrarPassword"
                            :aria-label="mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                        >
                            {{ mostrarPassword ? 'Ocultar' : 'Mostrar' }}
                        </button>
                    </div>
                </div>

                <p v-if="errorLogin" class="mensaje-error-cuenta">
                    {{ errorLogin }}
                </p>
            
                <button
                    type="button"
                    class="boton-enviar-cuenta"
                    @click="iniciarSesion()"
                >
                    Iniciar sesión
                </button>
            
                <button class="boton-volver-cuenta" @click="vistaActual = 'opciones'">
                    Volver
                </button>
            </div>

            <div v-else-if="vistaActual === 'registro'" class="formulario-cuenta">
                <h3>Crear cuenta</h3>
            
                <div class="campo-cuenta">
                    <label for="nombreRegistro">Nombre completo</label>
                    <input
                        id="nombreRegistro"
                        v-model.trim="nombreRegistro"
                        type="text"
                        placeholder="Ingresa tu nombre completo"
                        autocomplete="name"
                    >
                </div>

                <div class="campo-cuenta">
                    <label for="telefonoRegistro">Número telefónico</label>
                    <input
                        id="telefonoRegistro"
                        v-model.trim="telefonoRegistro"
                        type="tel"
                        inputmode="numeric"
                        placeholder="Ej. 3001234567"
                        autocomplete="tel"
                    >
                </div>

                <div class="campo-cuenta">
                    <label for="passwordRegistro">Contraseña</label>
                    <input
                        id="passwordRegistro"
                        v-model="passwordRegistro"
                        type="password"
                        placeholder="Mínimo 8 caracteres"
                        autocomplete="new-password"
                    >
                </div>
            
                <div class="campo-cuenta">
                    <label for="confirmarPassword">Confirmar contraseña</label>
                    <input
                        id="confirmarPassword"
                        v-model="confirmarPassword"
                        type="password"
                        placeholder="Repite tu contraseña"
                        autocomplete="new-password"
                    >
                </div>
            
                <div class="campo-cuenta">
                    <label for="direccionRegistro">Dirección (opcional)</label>
                    <input
                        id="direccionRegistro"
                        v-model.trim="direccionRegistro"
                        type="text"
                        placeholder="Ingresa tu dirección"
                        autocomplete="street-address"
                    >
                </div>

                <p v-if="errorRegistro" class="mensaje-error-cuenta">
                    {{ errorRegistro }}
                </p>
            
                <button
                   type="button"
                   class="boton-enviar-cuenta"
                   @click="registrarCuenta()"
                >
                   Crear cuenta
                </button>
            
                <button class="boton-volver-cuenta" @click="vistaActual = 'opciones'">
                    Volver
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

.modal-cuenta {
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
    color: var(--cafe);
    font-size: 28px;
    cursor: pointer;
}

.modal-cuenta h2 {
    margin-bottom: 10px;
    color: var(--cafe);
}

.descripcion-cuenta {
    margin-bottom: 25px;
    color: var(--cafe);
    font-size: 14px;
    line-height: 1.5;
}

.opciones-cuenta {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.opciones-cuenta button {
    width: 100%;
    padding: 13px;
    border: 1px solid var(--marca);
    border-radius: 9px;
    background: var(--marca);
    color: var(--blanco);
    font-weight: 600;
    cursor: pointer;
}

.opciones-cuenta button:last-child {
    background: transparent;
    color: var(--cafe);
}

.opciones-cuenta button:hover {
    opacity: 0.85;
}


/* Formulario de cuenta */
.formulario-cuenta {
    display: flex;
    flex-direction: column;
    gap: 18px;
    text-align: left;
}

.formulario-cuenta h3 {
    margin-bottom: 0;
    color: var(--marca);
    text-align: center;
}

.campo-cuenta {
    display: flex;
    flex-direction: column;
    gap: 7px;
}

.campo-cuenta label {
    color: var(--marca);
    font-size: 14px;
    font-weight: 600;
}

.campo-cuenta input {
    width: 100%;
    padding: 12px;
    border: 1px solid var(--borde);
    border-radius: 9px;
    outline: none;
    background: var(--blanco);
    color: var(--texto);
    font-size: 14px;
}

.campo-cuenta input:focus {
    border-color: var(--marca);
    box-shadow: 0 0 0 2px rgba(113, 61, 37, 0.12);
}

.contenedor-password {
    position: relative;
    display: flex;
    align-items: center;
}

.contenedor-password input {
    padding-right: 85px;
}

.boton-ver-password {
    position: absolute;
    right: 10px;
    border: none;
    background: transparent;
    color: var(--marca);
    font-size: 12px;
    font-weight: 600;
}

.boton-enviar-cuenta,
.boton-volver-cuenta {
    width: 100%;
    padding: 13px;
    border: 1px solid var(--marca);
    border-radius: 9px;
    font-weight: 600;
}

.boton-enviar-cuenta {
    background: var(--marca);
    color: var(--blanco);
}

.boton-volver-cuenta {
    background: transparent;
    color: var(--marca);
}

.boton-enviar-cuenta:hover,
.boton-volver-cuenta:hover {
    opacity: 0.85;
}

.mensaje-error-cuenta {
    margin: 0;
    color: var(--error);
    font-size: 13px;
    text-align: center;
}

@media (max-width: 480px) {
    .modal-cuenta {
        padding: 30px 22px;
    }
}
</style>