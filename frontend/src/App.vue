
<script setup>
import { ref, onMounted } from 'vue';
import Catalogo from './components/Catalogo.vue';
import LoginAdmin from './components/LoginAdmin.vue';
import PanelAdmin from './components/PanelAdmin.vue';
import { verificarAccesoAdmin } from './services/adminService';

const vistaActual = ref('catalogo');
const cargandoSesion = ref(true);

const verificarSesion = async () => {
    const token = localStorage.getItem('tokenAdmin');

    if (!token) {
        cargandoSesion.value = false;
        return;
    }

    try {
        await verificarAccesoAdmin(token);
        vistaActual.value = 'panel';
    } catch (error) {
        localStorage.removeItem('tokenAdmin');
        localStorage.removeItem('administrador');
    } finally {
        cargandoSesion.value = false;
    }
};

const iniciarSesionExitosa = () => {
    vistaActual.value = 'panel';
};

const abrirLoginAdmin = () => {
    vistaActual.value = 'login-admin';
};

const cerrarSesion = () => {
    vistaActual.value = 'catalogo';
};

onMounted(verificarSesion);
</script>

<template>
    <div v-if="cargandoSesion">
        <p>Verificando sesión...</p>
    </div>

    <template v-else>
        <Catalogo
            v-if="vistaActual === 'catalogo'"
            @abrir-admin="abrirLoginAdmin"
        />

        <LoginAdmin
            v-else-if="vistaActual === 'login-admin'"
            @login-exitoso="iniciarSesionExitosa"
        />

        <PanelAdmin
            v-else-if="vistaActual === 'panel'"
            @cerrar-sesion="cerrarSesion"
        />
    </template>
</template>
