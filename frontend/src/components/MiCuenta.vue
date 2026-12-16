 
<script setup>
import { ref } from 'vue';
import { registrarCliente, iniciarSesionCliente } from '../services/authService';

const emit = defineEmits(['cerrar', 'iniciar-sesion']);

const vistaActual = ref('opciones');

// Inicio de sesión
const telefono = ref('');
const password = ref('');
const errorLogin = ref('');

const erroresLogin = ref({});
const camposLoginTocados = ref({});

// Registro
const nombreRegistro = ref('');
const telefonoRegistro = ref('');
const passwordRegistro = ref('');
const confirmarPassword = ref('');
const direccionRegistro = ref('');

const errorRegistro = ref('');
const erroresRegistro = ref({});
const camposRegistroTocados = ref({});

// Mostrar u ocultar contraseñas
const mostrarPassword = ref(false);
const mostrarPasswordRegistro = ref(false);
const mostrarConfirmarPassword = ref(false);

// Cerrar modal
const cerrarModal = () => {
    vistaActual.value = 'opciones';
};

// Validaciones del inicio de sesión
const validarCampoLogin = (campo) => {
    let mensaje = '';

    if (campo === 'telefono') {
        if (!telefono.value.trim()) {
            mensaje = 'El número telefónico es obligatorio.';
        } else if (!/^3\d{9}$/.test(telefono.value)) {
            mensaje = 'Ingresa un número telefónico válido.';
        }
    }

    if (campo === 'password') {
        if (!password.value.trim()) {
            mensaje = 'La contraseña es obligatoria.';
        }
    }

    erroresLogin.value = {
        ...erroresLogin.value,
        [campo]: mensaje
    };

    return !mensaje;
};

const validarLogin = () => {
    camposLoginTocados.value = {
        telefono: true,
        password: true
    };

    const telefonoValido = validarCampoLogin('telefono');
    const passwordValido = validarCampoLogin('password');

    return telefonoValido && passwordValido;
};

// Validaciones del registro
const validarCampoRegistro = (campo) => {
    let mensaje = '';

    if (campo === 'nombreRegistro') {
        if (!nombreRegistro.value.trim()) {
            mensaje = 'El nombre completo es obligatorio.';
        } else if (nombreRegistro.value.trim().length < 3) {
            mensaje = 'El nombre debe tener mínimo 3 caracteres.';
        }
    }

    if (campo === 'telefonoRegistro') {
        if (!telefonoRegistro.value.trim()) {
            mensaje = 'El número telefónico es obligatorio.';
        } else if (!/^3\d{9}$/.test(telefonoRegistro.value)) {
            mensaje = 'Ingresa un número telefónico válido.';
        }
    }

    if (campo === 'passwordRegistro') {
        if (!passwordRegistro.value) {
            mensaje = 'La contraseña es obligatoria.';
        } else if (passwordRegistro.value.length < 8) {
            mensaje = 'La contraseña debe tener mínimo 8 caracteres.';
        }
    }

    if (campo === 'confirmarPassword') {
        if (!confirmarPassword.value) {
            mensaje = 'Debes confirmar tu contraseña.';
        } else if (passwordRegistro.value !== confirmarPassword.value) {
            mensaje = 'Las contraseñas no coinciden.';
        }
    }

    erroresRegistro.value = {
        ...erroresRegistro.value,
        [campo]: mensaje
    };

    return !mensaje;
};

const validarRegistro = () => {
    camposRegistroTocados.value = {
        nombreRegistro: true,
        telefonoRegistro: true,
        passwordRegistro: true,
        confirmarPassword: true
    };

    const nombreValido = validarCampoRegistro('nombreRegistro');
    const telefonoValido = validarCampoRegistro('telefonoRegistro');
    const passwordValido = validarCampoRegistro('passwordRegistro');
    const confirmarValido = validarCampoRegistro('confirmarPassword');

    return (
        nombreValido &&
        telefonoValido &&
        passwordValido &&
        confirmarValido
    );
};

// Registrar cuenta
const registrarCuenta = async () => {
    errorRegistro.value = '';

    if (!validarRegistro()) {
        return;
    }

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

// Iniciar sesión
const iniciarSesion = async () => {
    errorLogin.value = '';

    if (!validarLogin()) {
        return;
    }

    try {
        const respuesta = await iniciarSesionCliente({
            telefono: telefono.value,
            password: password.value
        });

        localStorage.setItem('tokenCliente', respuesta.token);
        localStorage.setItem('cliente', JSON.stringify(respuesta.cliente));

        console.log('Inicio de sesión exitoso:', respuesta);

        emit('iniciar-sesion', respuesta.cliente);
        emit('cerrar');

    } catch (error) {
        errorLogin.value =
            error.response?.data?.mensaje ||
            'No fue posible iniciar sesión. Verifica tus datos.';
    }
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

            <div v-if="vistaActual === 'opciones'">
                <h2>Mi cuenta</h2>

                <p class="descripcion-cuenta">
                    Accede a tu cuenta para disfrutar de una experiencia más cómoda.
                </p>
            </div>

            <!-- OPCIONES -->
            <div v-if="vistaActual === 'opciones'" class="opciones-cuenta">

                <button @click="vistaActual = 'login'">
                    Iniciar sesión
                </button>

                <button @click="vistaActual = 'registro'">
                    Crear cuenta
                </button>

                <button @click="$emit('continuar-invitado')">
                    Continuar como invitado
                </button>
            </div>

            <!-- INICIO DE SESIÓN -->
            <form
                v-else-if="vistaActual === 'login'"
                class="formulario-cuenta"
                novalidate
                @submit.prevent="iniciarSesion"
            >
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
                        :class="{ 'campo-invalido': erroresLogin.telefono }"
                        @blur="validarCampoLogin('telefono')"
                        @input="camposLoginTocados.telefono && validarCampoLogin('telefono')"
                    >

                    <small v-if="erroresLogin.telefono" class="mensaje-error-campo">
                        {{ erroresLogin.telefono }}
                    </small>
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
                            :class="{ 'campo-invalido': erroresLogin.password }"
                            @blur="validarCampoLogin('password')"
                            @input="camposLoginTocados.password && validarCampoLogin('password')"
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

                    <small v-if="erroresLogin.password" class="mensaje-error-campo">
                        {{ erroresLogin.password }}
                    </small>
                </div>

                <p v-if="errorLogin" class="mensaje-error-cuenta">
                    {{ errorLogin }}
                </p>

                <button
                    type="submit"
                    class="boton-enviar-cuenta"
                >
                    Iniciar sesión
                </button>

                <button
                    type="button"
                    class="boton-volver-cuenta"
                    @click="vistaActual = 'opciones'"
                >
                    Volver
                </button>
            </form>

            <!-- REGISTRO -->
            <form
                v-else-if="vistaActual === 'registro'"
                class="formulario-cuenta"
                novalidate
                @submit.prevent="registrarCuenta"
            >
                <h3>Crear cuenta</h3>

                <div class="campo-cuenta">
                    <label for="nombreRegistro">Nombre completo</label>

                    <input
                        id="nombreRegistro"
                        v-model.trim="nombreRegistro"
                        type="text"
                        placeholder="Ingresa tu nombre completo"
                        autocomplete="name"
                        :class="{ 'campo-invalido': erroresRegistro.nombreRegistro }"
                        @blur="validarCampoRegistro('nombreRegistro')"
                        @input="camposRegistroTocados.nombreRegistro && validarCampoRegistro('nombreRegistro')"
                    >

                    <small v-if="erroresRegistro.nombreRegistro" class="mensaje-error-campo">
                        {{ erroresRegistro.nombreRegistro }}
                    </small>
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
                        :class="{ 'campo-invalido': erroresRegistro.telefonoRegistro }"
                        @blur="validarCampoRegistro('telefonoRegistro')"
                        @input="camposRegistroTocados.telefonoRegistro && validarCampoRegistro('telefonoRegistro')"
                    >

                    <small v-if="erroresRegistro.telefonoRegistro" class="mensaje-error-campo">
                        {{ erroresRegistro.telefonoRegistro }}
                    </small>
                </div>

                <div class="campo-cuenta">
                    <label for="passwordRegistro">Contraseña</label>

                    <div class="contenedor-password">
                        <input
                            id="passwordRegistro"
                            v-model="passwordRegistro"
                            :type="mostrarPasswordRegistro ? 'text' : 'password'"
                            placeholder="Mínimo 8 caracteres"
                            autocomplete="new-password"
                            :class="{ 'campo-invalido': erroresRegistro.passwordRegistro }"
                            @blur="validarCampoRegistro('passwordRegistro')"
                            @input="camposRegistroTocados.passwordRegistro && validarCampoRegistro('passwordRegistro')"
                        >

                        <button
                            type="button"
                            class="boton-ver-password"
                            @click="mostrarPasswordRegistro = !mostrarPasswordRegistro"
                            :aria-label="mostrarPasswordRegistro ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                        >
                            {{ mostrarPasswordRegistro ? 'Ocultar' : 'Mostrar' }}
                        </button>
                    </div>

                    <small v-if="erroresRegistro.passwordRegistro" class="mensaje-error-campo">
                        {{ erroresRegistro.passwordRegistro }}
                    </small>
                </div>

                <div class="campo-cuenta">
                    <label for="confirmarPassword">Confirmar contraseña</label>

                    <div class="contenedor-password">
                        <input
                            id="confirmarPassword"
                            v-model="confirmarPassword"
                            :type="mostrarConfirmarPassword ? 'text' : 'password'"
                            placeholder="Repite tu contraseña"
                            autocomplete="new-password"
                            :class="{ 'campo-invalido': erroresRegistro.confirmarPassword }"
                            @blur="validarCampoRegistro('confirmarPassword')"
                            @input="camposRegistroTocados.confirmarPassword && validarCampoRegistro('confirmarPassword')"
                        >

                        <button
                            type="button"
                            class="boton-ver-password"
                            @click="mostrarConfirmarPassword = !mostrarConfirmarPassword"
                            :aria-label="mostrarConfirmarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                        >
                            {{ mostrarConfirmarPassword ? 'Ocultar' : 'Mostrar' }}
                        </button>
                    </div>

                    <small v-if="erroresRegistro.confirmarPassword" class="mensaje-error-campo">
                        {{ erroresRegistro.confirmarPassword }}
                    </small>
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
                    type="submit"
                    class="boton-enviar-cuenta"
                >
                    Crear cuenta
                </button>

                <button
                    type="button"
                    class="boton-volver-cuenta"
                    @click="vistaActual = 'opciones'"
                >
                    Volver
                </button>
            </form>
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

/* Formularios */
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
    box-sizing: border-box;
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

/* Campos inválidos */
.campo-cuenta input.campo-invalido {
    border-color: var(--error);
    background: #FFF9F7;
}

.campo-cuenta input.campo-invalido:focus {
    border-color: var(--error);
    box-shadow: 0 0 0 2px rgba(185, 75, 56, 0.12);
}

/* Mensajes debajo de los campos */
.mensaje-error-campo {
    display: block;
    color: var(--error);
    font-size: 12px;
    line-height: 1.3;
}

/* Contraseñas */
.contenedor-password {
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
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
    cursor: pointer;
}

.boton-ver-password:hover {
    color: var(--marca-hover);
}

/* Botones */
.boton-enviar-cuenta,
.boton-volver-cuenta {
    width: 100%;
    padding: 13px;
    border: 1px solid var(--marca);
    border-radius: 9px;
    font-weight: 600;
    cursor: pointer;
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

/* Error general del servidor */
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
