
<script setup>
import { ref } from 'vue';
import ProductosAdmin from './ProductosAdmin.vue';
import CategoriasAdmin from './CategoriasAdmin.vue';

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
                    <button
                        :class="{ 'menu-activo': vistaActual === 'dashboard' }"
                        @click="vistaActual = 'dashboard'"
                    >
                        Dashboard
                    </button>
                    <button
                        :class="{ 'menu-activo': vistaActual === 'productos' }"
                        @click="vistaActual = 'productos'"
                    >
                        Productos
                    </button>
                    <button
                        :class="{ 'menu-activo': vistaActual === 'categorias' }"
                        @click="vistaActual = 'categorias'"
                    >
                        Categorías
                    </button>
                    <button>Pedidos</button>
                </nav>
            </aside>

            <section class="panel-admin-modulos">
                <ProductosAdmin v-if="vistaActual === 'productos'" />
                <CategoriasAdmin v-else-if="vistaActual === 'categorias'" />

                <template v-else>
                    <h2>Bienvenido al panel administrativo</h2>
                    <p>
                        Desde aquí podrás administrar los productos y categorías
                        de D'Casta Empanadas.
                    </p>

                    <div class="panel-admin-espacio">
                        <p>Selecciona un módulo del menú para comenzar.</p>
                    </div>
                </template>
            </section>
        </main>
    </div>
</template>
