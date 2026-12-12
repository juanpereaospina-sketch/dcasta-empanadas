
<script setup>
const emit = defineEmits(['cerrar-sesion']);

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
                    <button>Dashboard</button>
                    <button>Productos</button>
                    <button>Categorías</button>
                    <button>Pedidos</button>
                </nav>
            </aside>

            <section class="panel-admin-modulos">
                <h2>Bienvenido al panel administrativo</h2>
                <p>
                    Desde aquí podrás acceder a los diferentes módulos
                    de administración de D'Casta Empanadas.
                </p>

                <div class="panel-admin-espacio">
                    <p>Espacio disponible para integrar los módulos.</p>
                </div>
            </section>
        </main>
    </div>
</template>
