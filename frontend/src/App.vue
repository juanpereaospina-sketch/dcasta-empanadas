
<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';
import Catalogo from './components/Catalogo.vue';
import LoginAdmin from './components/LoginAdmin.vue';
import PanelAdmin from './components/PanelAdmin.vue';
import { verificarAccesoAdmin } from './services/adminService';

const vistaActual = ref('catalogo');
const cargandoSesion = ref(true);

const cambiarVista = (nuevaVista, registrarHistorial = true) => {
    if (vistaActual.value === nuevaVista) return;

    vistaActual.value = nuevaVista;

    if (registrarHistorial) {
        window.history.pushState(
            { vista: nuevaVista },
            '',
            window.location.pathname + window.location.search
        );
    }
};

const manejarNavegacion = (evento) => {
    const vista = evento.state?.vista || 'catalogo';

    // Evitar regresar al panel si no existe una sesión válida.
    if (vista === 'panel' && !localStorage.getItem('tokenAdmin')) {
        cambiarVista('catalogo', false);
        return;
    }

    vistaActual.value = vista;
};

const verificarSesion = async () => {
    const token = localStorage.getItem('tokenAdmin');

    if (!token) {
        cargandoSesion.value = false;
        return;
    }

    try {
        await verificarAccesoAdmin(token);

        vistaActual.value = 'panel';

        window.history.replaceState(
            { vista: 'panel' },
            '',
            window.location.pathname + window.location.search
        );
    } catch (error) {
        localStorage.removeItem('tokenAdmin');
        localStorage.removeItem('administrador');
        vistaActual.value = 'catalogo';
    } finally {
        cargandoSesion.value = false;
    }
};

const iniciarSesionExitosa = () => {
    cambiarVista('panel');
};

const abrirLoginAdmin = () => {
    cambiarVista('login-admin');
};

const cerrarSesion = () => {
    localStorage.removeItem('tokenAdmin');
    localStorage.removeItem('administrador');

    cambiarVista('catalogo');
};

onMounted(() => {
    window.addEventListener('popstate', manejarNavegacion);
    verificarSesion();
});

onBeforeUnmount(() => {
    window.removeEventListener('popstate', manejarNavegacion);
});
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
