
<script setup>
import { ref } from 'vue';
import ProductosAdmin from './ProductosAdmin.vue';

const emit = defineEmits(['cerrar-sesion']);

const vistaActual = ref('dashboard');

const cerrarSesion = () => {
    localStorage.removeItem('tokenAdmin');
    localStorage.removeItem('administrador');

    emit('cerrar-sesion');
};
</script>

<template>
    <div class="panel-admin">
        <header class="panel-admin-encabezado">
            <div>
                <h1>Panel administrativo</h1>
                <p>Administración de D'Casta Empanadas</p>
            </div>

            <button @click="cerrarSesion">
                Cerrar sesión
            </button>
        </header>

        <main class="panel-admin-contenido">
            <aside class="panel-admin-menu">
                <h2>Menú</h2>

                <nav>
    <button @click="vistaActual = 'dashboard'">Dashboard</button>
    <button @click="vistaActual = 'productos'">Productos</button>
    <button>Categorías</button>
    <button>Pedidos</button>
</nav>
            </aside>

            <section class="panel-admin-modulos">

    <ProductosAdmin v-if="vistaActual === 'productos'" />

    <template v-else>
        <h2>Bienvenido al panel administrativo</h2>
        <p>
            Desde aquí podrás acceder a los diferentes módulos
            de administración de D'Casta Empanadas.
        </p>

        <div class="panel-admin-espacio">
            <p>Espacio disponible para integrar los módulos.</p>
        </div>
    </template>

</section>
        </main>
    </div>
</template>
