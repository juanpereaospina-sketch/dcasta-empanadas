<script setup>
/* ==========================================================================
   ÍNDICE
   1. IMPORTACIONES
   2. CONSTANTES
   3. ESTADO
      3.1 Catálogo y filtros
      3.2 Detalle del producto
      3.3 Carrito
      3.4 Resumen y datos del cliente
      3.5 Notificaciones
   4. UTILIDADES
   5. PROPIEDADES COMPUTADAS
   6. NOTIFICACIONES
   7. CATÁLOGO
   8. DETALLE DEL PRODUCTO
   9. CARRITO
   10. VALIDACIÓN DE DATOS DEL CLIENTE
   11. MENSAJE DEL PEDIDO Y WHATSAPP
   12. NAVEGACIÓN E HISTORIAL
   13. CICLO DE VIDA
   ========================================================================== */


/* ==========================================================================
   1. IMPORTACIONES
   ========================================================================== */
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';
import {
    obtenerCatalogo,
    obtenerCategoriasCatalogo,
    obtenerDetalleProducto,
    resolverImagenProducto
} from '../services/catalogoService';
import MiCuenta from './MiCuenta.vue';
import { obtenerPerfilCliente } from '../services/authService';
import PerfilCliente from './PerfilCliente.vue';

const emit = defineEmits(['abrir-admin']);

/* ==========================================================================
   2. CONSTANTES
   ========================================================================== */

// US-15: Número de WhatsApp de prueba
// Código de país de Colombia + número ficticio
const NUMERO_WHATSAPP = '573174340952';

// Categorías disponibles en el catálogo
const categorias = ref(['Todas']);

/* ==========================================================================
   3. ESTADO
   ========================================================================== */

/* ---------- 3.1 Catálogo y filtros ---------- */

// Productos obtenidos desde Neon
const productos = ref([]);

// Estados de consulta
const cargando = ref(true);
const error = ref(false);

// Controles visuales del catálogo
const busqueda = ref('');
const categoriaSeleccionada = ref('Todas');


/* ---------- 3.2 Detalle del producto ---------- */

// Detalle del producto seleccionado
const productoSeleccionado = ref(null);
const cantidadDetalle = ref(1);
const productoSeleccionadoId = ref(null);
const cargandoDetalle = ref(false);
const errorDetalle = ref(false);


/* ---------- 3.3 Carrito ---------- */

// Productos agregados al carrito
const carrito = ref([]);

// Controlar la visibilidad del carrito
const mostrarCarrito = ref(false);

// Controlar la ventana de Mi cuenta
const mostrarMiCuenta = ref(false);
const mostrarPerfil = ref(false);

// Cliente que tiene una sesión activa
const clienteAutenticado = ref(null);

// Indicar si el usuario decidió continuar como invitado
const esInvitado = ref(false);

/* ---------- 3.4 Resumen y datos del cliente ---------- */

// Controlar la visualización del resumen
const mostrarResumen = ref(false);

// Datos de contacto del cliente
const datosCliente = ref({
    nombre: '',
    telefono: '',
    direccion: ''
});

// Errores de validación de los datos del cliente
const erroresCliente = ref({
    nombre: '',
    telefono: ''
});


/* ---------- 3.5 Notificaciones ---------- */

// Mensaje de respuesta al agregar productos
const notificaciones = ref([]);

let siguienteNotificacionId = 0;


/* ==========================================================================
   4. UTILIDADES
   ========================================================================== */

// Formatear precios en pesos colombianos
const formatearPrecio = (precio) => {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0
    }).format(Number(precio));
};

// Calcular subtotal de cada producto
const calcularSubtotal = (producto) => {
    return Number(producto.precio) * Number(producto.cantidad);
};

// Recibir los datos del cliente cuando inicia sesión
const manejarInicioSesion = (cliente) => {
    clienteAutenticado.value = cliente;
    esInvitado.value = false;

    // Cargar sus datos en el resumen del pedido
    datosCliente.value = {
        nombre: cliente.nombre_completo || '',
        telefono: cliente.telefono || '',
        direccion: cliente.direccion || ''
    };
};

// Continuar navegando como invitado
const continuarComoInvitado = () => {
    esInvitado.value = true;
    mostrarMiCuenta.value = false;
};

// Actualizar los datos del cliente después de editar su perfil
const manejarActualizacionPerfil = (cliente) => {
    clienteAutenticado.value = cliente;

    datosCliente.value = {
        nombre: cliente.nombre_completo || '',
        telefono: cliente.telefono || '',
        direccion: cliente.direccion || ''
    };
};

// Cerrar la sesión del cliente
const cerrarSesionCliente = () => {
    localStorage.removeItem('tokenCliente');
    localStorage.removeItem('cliente');

    clienteAutenticado.value = null;
    esInvitado.value = false;
    mostrarPerfil.value = false;
};

// Recuperar la sesión cuando se vuelve a abrir la página
const cargarSesionCliente = async () => {
    const token = localStorage.getItem('tokenCliente');

    if (!token) return;

    try {
        const respuesta = await obtenerPerfilCliente(token);
        const cliente = respuesta.cliente || respuesta;

        manejarInicioSesion(cliente);

    } catch (error) {
        if (
            error.response?.status === 401 ||
            error.response?.status === 403
        ) {
            localStorage.removeItem('tokenCliente');
            localStorage.removeItem('cliente');
            clienteAutenticado.value = null;
        }
    }
};

/* ==========================================================================
   5. PROPIEDADES COMPUTADAS
   ========================================================================== */

// Filtrar productos por búsqueda y categoría
const productosFiltrados = computed(() => {
    return productos.value.filter(producto => {
        const texto = busqueda.value.toLowerCase();

        const coincideBusqueda =
            producto.nombre.toLowerCase().includes(texto) ||
            (producto.descripcion || '').toLowerCase().includes(texto);

        const coincideCategoria =
            categoriaSeleccionada.value === 'Todas' ||
            producto.categoria === categoriaSeleccionada.value;

        return coincideBusqueda && coincideCategoria;
    });
});

// Consultar los productos de la categoría seleccionada
const productosDeCategoria = computed(() => {
    if (categoriaSeleccionada.value === 'Todas') {
        return productos.value;
    }

    return productos.value.filter(producto =>
        producto.categoria === categoriaSeleccionada.value
    );
});

// Cantidad total de unidades o paquetes en el carrito
const cantidadProductosCarrito = computed(() => {
    return carrito.value.reduce(
        (total, producto) => total + Number(producto.cantidad),
        0
    );
});

// Calcular el total del pedido
const totalPedido = computed(() => {
    return carrito.value.reduce(
        (total, producto) => total + calcularSubtotal(producto),
        0
    );
});

// Generar el mensaje con los datos actuales del pedido
const mensajePedido = computed(() => {
    const lineasProductos = carrito.value.map((producto, indice) => {
        return [
            `${indice + 1}. ${producto.nombre}`,
            `   Presentación: ${producto.presentacion || 'No especificada'}`,
            `   Cantidad: ${producto.cantidad}`,
            `   Precio: ${formatearPrecio(producto.precio)}`,
            `   Subtotal: ${formatearPrecio(calcularSubtotal(producto))}`
        ].join('\n');
    });

    const nombre = datosCliente.value.nombre.trim();
    const telefono = datosCliente.value.telefono.trim();
    const direccion = datosCliente.value.direccion.trim();

    return [
        'RESUMEN DEL PEDIDO',
        '',
        `Cliente: ${nombre}`,
        `Teléfono: ${telefono}`,
        ...(direccion ? [`Dirección de entrega: ${direccion}`] : []),
        '',
        'PRODUCTOS:',
        ...lineasProductos,
        '',
        `TOTAL DEL PEDIDO: ${formatearPrecio(totalPedido.value)}`
    ].join('\n');
});


/* ==========================================================================
   6. NOTIFICACIONES
   ========================================================================== */

// Mostrar una notificación
const mostrarNotificacion = (mensaje, tipo) => {
    const id = ++siguienteNotificacionId;

    notificaciones.value.push({
        id,
        mensaje,
        tipo
    });

    // Priorizar errores sobre mensajes de éxito
    notificaciones.value.sort((a, b) => {
        return (a.tipo === 'error' ? 0 : 1) -
               (b.tipo === 'error' ? 0 : 1);
    });

    // Desaparecer automáticamente después de 4 segundos
    setTimeout(() => {
        quitarNotificacion(id);
    }, 4000);
};

// Cerrar una notificación
const quitarNotificacion = (id) => {
    notificaciones.value = notificaciones.value.filter(
        notificacion => notificacion.id !== id
    );
};


/* ==========================================================================
   7. CATÁLOGO
   ========================================================================== */

// Consultar catálogo
const cargarCatalogo = async () => {
    try {
        cargando.value = true;
        error.value = false;

        productos.value = await obtenerCatalogo();

    } catch (err) {
        error.value = true;

    } finally {
        cargando.value = false;
    }
};

const cargarCategoriasCatalogo = async () => {
    try {
        const resultado = await obtenerCategoriasCatalogo();
        categorias.value = ['Todas', ...resultado.map((categoria) => categoria.nombre)];

        if (!categorias.value.includes(categoriaSeleccionada.value)) {
            categoriaSeleccionada.value = 'Todas';
        }
    } catch (err) {
        console.error('Error al consultar las categorías del catálogo:', err);
    }
};


/* ==========================================================================
   8. DETALLE DEL PRODUCTO
   ========================================================================== */

// Consultar detalle de un producto
const verDetalleProducto = async (id, agregarHistorial = true) => {

    if (agregarHistorial) {
        navegarA('detalle', id);
    }

    productoSeleccionadoId.value = id;
    productoSeleccionado.value = null;
    errorDetalle.value = false;

    try {
        cargandoDetalle.value = true;

        productoSeleccionado.value = await obtenerDetalleProducto(id);

    } catch (err) {
        errorDetalle.value = true;

    } finally {
        cargandoDetalle.value = false;
    }
};

// Cerrar detalle del producto
const cerrarDetalle = (limpiarHistorial = true) => {
    productoSeleccionado.value = null;
    productoSeleccionadoId.value = null;
    errorDetalle.value = false;

    if (limpiarHistorial) {
        // El cierre manual se conectará al historial en el siguiente paso.
    }
};


/* ==========================================================================
   9. CARRITO
   ========================================================================== */

/* ---------- 9.1 Visibilidad del carrito ---------- */

// Abrir el carrito
const abrirCarrito = () => {
    if (mostrarCarrito.value) return;

    navegarA('carrito');

    mostrarCarrito.value = true;
    mostrarResumen.value = false;

    cerrarDetalle(false);
};

// Cerrar el carrito y regresar a la vista anterior
const cerrarCarrito = () => {
    if (
        window.history.state?.dcastaEmpanadas &&
        window.history.state.vista === 'carrito'
    ) {
        window.history.back();
    } else {
        mostrarCarrito.value = false;
    }
};

// Alternar el carrito desde el encabezado
const alternarCarrito = () => {
    if (mostrarCarrito.value) {
        cerrarCarrito();
    } else {
        abrirCarrito();
    }
};

// Regresar al catálogo desde el carrito
const regresarAlCatalogo = () => {
    mostrarCarrito.value = false;
    mostrarResumen.value = false;

    cerrarDetalle(false);

    navegarA('catalogo');
};


/* ---------- 9.2 Productos del carrito ---------- */

// Agregar un producto al carrito
const agregarAlCarrito = async (producto, cantidad = 1) => {
    try {
        // Consultar nuevamente la disponibilidad en Neon
        const productoActualizado = await obtenerDetalleProducto(
            producto.id_producto
        );

        // Verificar que el producto siga disponible
        if (!productoActualizado.disponible) {
            mostrarNotificacion(
                'Este producto ya no está disponible.',
                'error'
            );
            return;
        }

        // Verificar si ya está agregado
        const productoExistente = carrito.value.find(
            item => item.id_producto === producto.id_producto
        );

        if (productoExistente) {
           mostrarNotificacion('Este producto ya está en tu carrito.', 'error');
            return;
        }

        // Incorporar producto al carrito
        carrito.value.push({
            id_producto: productoActualizado.id_producto,
            nombre: productoActualizado.nombre,
            precio: Number(productoActualizado.precio),
            imagen_url: productoActualizado.imagen_url,
            presentacion: productoActualizado.presentacion || 'No especificada',
            cantidad: Number(cantidad)
        });

        mostrarNotificacion(
            'Producto agregado al carrito correctamente.',
            'exito'
        );

    } catch (error) {
        mostrarNotificacion(
            'No fue posible verificar la disponibilidad del producto.',
            'error'
        );
    }
};

// Aumentar cantidad
const aumentarCantidad = (id) => {
    const producto = carrito.value.find(
        item => item.id_producto === id
    );

    if (producto) {
        producto.cantidad++;
    }
};

// Disminuir cantidad sin permitir valores menores a uno
const disminuirCantidad = (id) => {
    const producto = carrito.value.find(
        item => item.id_producto === id
    );

    if (producto && producto.cantidad > 1) {
        producto.cantidad--;
    }
};

// Eliminar producto del carrito
const eliminarDelCarrito = (id) => {
    carrito.value = carrito.value.filter(
        item => item.id_producto !== id
    );
};


/* ---------- 9.3 Resumen del pedido ---------- */

// Abrir el resumen del pedido
const abrirResumen = () => {
    if (carrito.value.length === 0) {
        mostrarNotificacion(
            'Agrega al menos un producto para continuar.',
            'error'
        );
        return;
    }

    navegarA('resumen');

    mostrarCarrito.value = false;
    mostrarResumen.value = true;
};

// Regresar al carrito para editar el pedido
const volverAlCarrito = () => {
    if (
        window.history.state?.dcastaEmpanadas &&
        window.history.state.vista === 'resumen'
    ) {
        window.history.back();
    } else {
        mostrarResumen.value = false;
        mostrarCarrito.value = true;
    }
};


/* ==========================================================================
   10. VALIDACIÓN DE DATOS DEL CLIENTE
   ========================================================================== */

// Validar los datos de contacto
const validarDatosCliente = () => {
    erroresCliente.value.nombre = '';
    erroresCliente.value.telefono = '';

    const nombre = datosCliente.value.nombre.trim();
    const telefono = datosCliente.value.telefono.trim();

    // Validar nombre
    if (!nombre) {
        erroresCliente.value.nombre = 'Este campo es obligatorio.';
    } else if (!/^[\p{L}\p{M}\s'-]+$/u.test(nombre)) {
        erroresCliente.value.nombre =
            'El nombre solo puede contener letras y espacios.';
    }

    // Validar teléfono
    if (!telefono) {
        erroresCliente.value.telefono = 'Este campo es obligatorio.';
    } else {
        const telefonoLimpio = telefono.replace(/[\s()-]/g, '');

        if (!/^\d+$/.test(telefonoLimpio)) {
            erroresCliente.value.telefono =
                'El teléfono solo puede contener números.';
        } else if (!/^3\d{9}$/.test(telefonoLimpio)) {
            erroresCliente.value.telefono =
                'Ingresa un celular válido de 10 dígitos que comience por 3.';
        }
    }

    return !erroresCliente.value.nombre &&
           !erroresCliente.value.telefono;
};


/* ==========================================================================
   11. MENSAJE DEL PEDIDO Y WHATSAPP
   ========================================================================== */

// Copiar el mensaje si WhatsApp no se puede abrir
const copiarMensajePedido = async () => {
    try {
        await navigator.clipboard.writeText(mensajePedido.value);
        alert('Mensaje copiado. Puedes pegarlo en WhatsApp.');
    } catch (error) {
        alert('No fue posible copiar el mensaje. Intenta nuevamente.');
    }
};

// US-15: Abrir WhatsApp con el mensaje del pedido
const abrirWhatsApp = () => {
    if (carrito.value.length === 0) {
        alert('Debes agregar productos al carrito.');
        return;
    }

    if (!validarDatosCliente()) {
        return;
    }

    const mensaje = encodeURIComponent(mensajePedido.value);

    const telefono = NUMERO_WHATSAPP.replace(/\D/g, '');

    const enlaceWhatsApp =
        `https://wa.me/${telefono}?text=${mensaje}`;

    window.open(enlaceWhatsApp, '_blank');
};


/* ==========================================================================
   12. NAVEGACIÓN E HISTORIAL
   ========================================================================== */

// Historial de navegación de D'Casta
const navegarA = (vista, productoId = null) => {
    window.history.pushState(
        {
            dcastaEmpanadas: true,
            vista,
            productoId
        },
        '',
        window.location.href
    );
};

// Controlar el botón Atrás y Adelante del navegador
const controlarHistorial = (evento) => {
    const estado = evento.state;

    if (!estado?.dcastaEmpanadas) {
        return;
    }

    mostrarCarrito.value = estado.vista === 'carrito';
    mostrarResumen.value = estado.vista === 'resumen';

    if (estado.vista === 'detalle' && estado.productoId) {
        verDetalleProducto(estado.productoId, false);
    } else {
        cerrarDetalle(false);
    }
};


/* ==========================================================================
   13. CICLO DE VIDA
   ========================================================================== */

onMounted(() => {
    window.history.replaceState(
        {
            dcastaEmpanadas: true,
            vista: 'catalogo'
        },
        '',
        window.location.href
    );

    window.addEventListener('popstate', controlarHistorial);

    cargarCatalogo();
    cargarCategoriasCatalogo();
    cargarSesionCliente();
});

onBeforeUnmount(() => {
    window.removeEventListener('popstate', controlarHistorial);
});

</script>



<template>
    <div class="pagina-catalogo">

        
<!-- Encabezado -->
<header class="encabezado">
    <div class="contenedor encabezado-contenido">

        <a href="#" class="marca">
            <img
                class="marca-logo"
                src="/imagenes/Dcasta.jpeg"
                alt="Logo de D'Casta Empanadas"
            >
            <div class="marca-texto">
                <strong>D'CASTA</strong>
                <span>EMPANADAS</span>
            </div>
        </a>

        <!-- Acciones del encabezado -->
        <div class="encabezado-acciones">

            <button class="boton-carrito" @click="alternarCarrito">
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                >
                    <circle cx="9" cy="21" r="1"/>
                    <circle cx="20" cy="21" r="1"/>
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
                </svg>

                <span>Mi carrito</span>

                <span
                    v-if="cantidadProductosCarrito > 0"
                    class="contador-carrito"
                >
                    {{ cantidadProductosCarrito }}
                </span>
            </button>

            <button
                class="boton-cuenta"
                @click="clienteAutenticado ? mostrarPerfil = true : mostrarMiCuenta = true"
                :aria-label="clienteAutenticado ? 'Abrir perfil de ' + clienteAutenticado.nombre_completo : 'Abrir Mi cuenta'"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                >
                    <circle cx="12" cy="8" r="4"/>
                    <path d="M5 21a7 7 0 0 1 14 0"/>
                </svg>

                <span>
                    {{ clienteAutenticado
                        ? `Hola, ${clienteAutenticado.nombre_completo}`
                        : esInvitado
                            ? 'Invitado'
                            : 'Mi cuenta'
                    }}
                </span>
            </button>

        </div>
    </div>
</header>


        <MiCuenta
            v-if="mostrarMiCuenta"
            @cerrar="mostrarMiCuenta = false"
            @continuar-invitado="continuarComoInvitado"
            @iniciar-sesion="manejarInicioSesion"
        />

        <PerfilCliente
            v-if="mostrarPerfil && clienteAutenticado"
            :cliente="clienteAutenticado"
            @cerrar="mostrarPerfil = false"
            @actualizar-perfil="manejarActualizacionPerfil"
            @cerrar-sesion="cerrarSesionCliente"
        />
        
        <!-- Notificaciones flotantes -->
        <div class="contenedor-notificaciones">
            <div
                v-for="notificacion in notificaciones"
                :key="notificacion.id"
                class="mensaje-carrito"
                :class="notificacion.tipo"
            >
                <span>{{ notificacion.mensaje }}</span>
        
                <button
                    class="cerrar-notificacion"
                    @click="quitarNotificacion(notificacion.id)"
                    aria-label="Cerrar notificación"
                >
                    &times;
                </button>
            </div>
        </div>

        <!-- Carrito de compras -->
        <section v-if="mostrarCarrito" class="seccion-carrito">

            <div class="carrito-encabezado">
    <span class="subtitulo">TUS PRODUCTOS</span>

    <h2>Mi carrito</h2>

    <p>
        Revisa tus empanadas y ajusta las cantidades antes de continuar.
    </p>
</div>

    <!-- Carrito vacío -->
    <div v-if="carrito.length === 0" class="carrito-vacio">
        <h3>Tu carrito está vacío</h3>
        <p>Agrega tus empanadas favoritas para comenzar.</p>
    </div>

    <!-- Productos agregados -->
    <div v-else class="carrito-productos">

        <article
            v-for="producto in carrito"
            :key="producto.id_producto"
            class="carrito-producto"
        >
            <div class="carrito-producto-imagen">
                <img
                    v-if="producto.imagen_url"
                    :src="resolverImagenProducto(producto.imagen_url)"
                    :alt="producto.nombre"
                >

                <div v-else class="imagen-placeholder">
                    <span>D'CASTA</span>
                    <small>EMPANADAS ARTESANALES</small>
                </div>
            </div>

            <div class="carrito-producto-informacion">
                <h3>{{ producto.nombre }}</h3>

                <p class="carrito-precio">
                    {{ formatearPrecio(producto.precio) }} por paquete
                </p>

                <p class="carrito-presentacion">
                    {{ producto.cantidad }} {{ producto.cantidad === 1 ? 'paquete' : 'paquetes' }}
                    ({{ producto.cantidad * 10 }} empanadas)
                </p>

                <div class="control-cantidad">
                    <button
                        type="button"
                        @click="disminuirCantidad(producto.id_producto)"
                        :disabled="producto.cantidad <= 1"
                    >
                        −
                    </button>

                    <span>{{ producto.cantidad }}</span>

                    <button
                        type="button"
                        @click="aumentarCantidad(producto.id_producto)"
                    >
                        +
                    </button>
                </div>

                <div class="carrito-subtotal-acciones">
                    <p class="carrito-subtotal">
                        Subtotal:
                        {{ formatearPrecio(calcularSubtotal(producto)) }}
                    </p>

                    <button
                        type="button"
                        class="boton-eliminar-producto"
                        @click="eliminarDelCarrito(producto.id_producto)"
                    >
                        Eliminar
                    </button>
                </div>
            </div>
        </article>

    </div>



<!-- Acciones del carrito -->
<div class="carrito-acciones">

    <button
        type="button"
        class="boton-seguir-comprando"
        @click="regresarAlCatalogo"
    >
        Regresar
    </button>

    <button
        v-if="carrito.length > 0"
        type="button"
        class="boton-ver-resumen"
        @click="abrirResumen"
    >
        Continuar con el resumen
    </button>

</div>


</section>

<!-- Resumen del pedido - US-13 -->
<section v-if="mostrarResumen" class="seccion-resumen">

    <div class="resumen-encabezado">
        <span class="subtitulo">ANTES DE CONFIRMAR</span>
        <h2>Resumen de tu pedido</h2>
        <p>Verifica que los productos y valores sean correctos.</p>
    </div>

    <!-- Pedido vacío -->
    <div v-if="carrito.length === 0" class="carrito-vacio">
        <h3>No hay productos en tu pedido</h3>
        <p>Debes agregar productos antes de continuar.</p>

        <button @click="volverAlCarrito">
            Volver al carrito
        </button>
    </div>

    <template v-else>

        <!-- Productos del pedido -->
        <div class="resumen-productos">

            <article
                v-for="producto in carrito"
                :key="producto.id_producto"
                class="resumen-producto"
            >
                
<div>
    <h3>{{ producto.nombre }}</h3>

    <p>
        {{ producto.cantidad }}
        {{ producto.cantidad === 1 ? 'paquete' : 'paquetes' }}
        ({{ producto.cantidad * 10 }} empanadas)
    </p>
</div>


                <strong>
                    {{ formatearPrecio(calcularSubtotal(producto)) }}
                </strong>
            </article>

        </div>

        <!-- Total general -->
        <div class="resumen-total">
            <span>Total del pedido</span>
            <strong>{{ formatearPrecio(totalPedido) }}</strong>
        </div>

        <!-- Datos del cliente -->
        <div class="resumen-datos-cliente">

            <h3>Datos de contacto</h3>

            
<div class="campo-resumen">
    <label for="nombreCliente">Nombre completo</label>

    <input
        id="nombreCliente"
        v-model.trim="datosCliente.nombre"
        type="text"
        placeholder="Ingresa tu nombre"
        :class="{ 'campo-error': erroresCliente.nombre }"
        :aria-describedby="erroresCliente.nombre ? 'errorNombre' : undefined"
        autocomplete="name"
    >

    <small v-if="erroresCliente.nombre" id="errorNombre" class="mensaje-error">
        {{ erroresCliente.nombre }}
    </small>
</div>


            
<div class="campo-resumen">
    <label for="telefonoCliente">Número telefónico</label>

    <input
        id="telefonoCliente"
        v-model.trim="datosCliente.telefono"
        type="tel"
        inputmode="numeric"
        placeholder="Ej. 3001234567"
        :class="{ 'campo-error': erroresCliente.telefono }"
        :aria-describedby="erroresCliente.telefono ? 'errorTelefono' : undefined"
        autocomplete="tel"
    >

    <small v-if="erroresCliente.telefono" id="errorTelefono" class="mensaje-error">
        {{ erroresCliente.telefono }}
    </small>
</div>


            <div class="campo-resumen">
                <label for="direccionCliente">
                    Dirección de entrega (opcional)
                </label>
                <input
                    id="direccionCliente"
                    v-model.trim="datosCliente.direccion"
                    type="text"
                    placeholder="Ingresa tu dirección si necesitas domicilio"
                >
            </div>

        </div>

        
<!-- Vista previa del mensaje -->
<details class="vista-previa-mensaje">
    <summary>Ver el mensaje que se enviará</summary>

    <pre>{{ mensajePedido }}</pre>

    <button
        type="button"
        class="boton-volver-carrito"
        @click="copiarMensajePedido"
    >
        Copiar mensaje
    </button>
</details>

<!-- Acciones del pedido -->
<div class="resumen-acciones">

    <button
        type="button"
        class="boton-volver-carrito"
        @click="volverAlCarrito"
    >
        Regresar y editar pedido
    </button>

    
<button
    type="button"
    class="boton-whatsapp"
    @click="abrirWhatsApp"
>
    <svg
        xmlns="http://www.w3.org/2000/svg"
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
    >
        <path d="M20.52 3.48A11.87 11.87 0 0 0 12.05 0C5.5 0 .16 5.33.16 11.9c0 2.1.55 4.15 1.6 5.95L0 24l6.32-1.65a11.9 11.9 0 0 0 5.72 1.46h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.43-8.43ZM12.05 21.8a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.75.98 1-3.65-.24-.38a9.86 9.86 0 0 1-1.52-5.26c0-5.47 4.45-9.92 9.93-9.92a9.86 9.86 0 0 1 7.02 2.91 9.87 9.87 0 0 1 2.9 7.02c0 5.47-4.45 9.89-9.93 9.89Zm5.45-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.47-.89-.79-1.49-1.76-1.66-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.1 3.2 5.09 4.49.71.3 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35Z"/>
    </svg>
    Enviar pedido por WhatsApp
</button>


</div>


    </template>

</section>

        <main
            v-if="!mostrarCarrito && !mostrarResumen"
            class="contenedor"
        >

            <!-- Detalle del producto -->
            
<!-- Detalle del producto -->
<section v-if="productoSeleccionadoId" class="seccion-detalle">

    <button class="boton-volver" @click="cerrarDetalle">
        Volver al catálogo
    </button>

    <div v-if="cargandoDetalle" class="estado">
        <div class="cargando-circulo"></div>
        <h3>Cargando información del producto...</h3>
    </div>

    <div v-else-if="errorDetalle" class="estado">
        <h3>No pudimos cargar el producto</h3>
        <p>Ocurrió un problema al consultar su información.</p>
        <button
            class="boton-reintentar"
            @click="verDetalleProducto(productoSeleccionadoId)"
        >
            Intentar nuevamente
        </button>
    </div>

    <div v-else class="detalle-producto">

        <div class="detalle-imagen">
            <img
                v-if="productoSeleccionado.imagen_url"
                :src="resolverImagenProducto(productoSeleccionado.imagen_url)"
                :alt="productoSeleccionado.nombre"
            >

            <div v-else class="imagen-placeholder">
                <span>D'CASTA</span>
                <small>EMPANADAS ARTESANALES</small>
            </div>
        </div>

        <div class="detalle-informacion">
            <span class="subtitulo">
                {{ productoSeleccionado.categoria }}
            </span>

            <h1>{{ productoSeleccionado.nombre }}</h1>

            <p class="detalle-descripcion">
                {{ productoSeleccionado.descripcion }}
            </p>

            <div class="detalle-precio">
                {{ formatearPrecio(productoSeleccionado.precio) }}
            </div>

            <div class="detalle-dato">
                <strong>Presentación</strong>
                <p>{{ productoSeleccionado.presentacion || 'No especificada' }}</p>
            </div>

            <div class="detalle-dato">
                <strong>Ingredientes</strong>
                <p>{{ productoSeleccionado.ingredientes || 'Información no disponible' }}</p>
            </div>

            <div class="detalle-compra">
                <div class="selector-cantidad">
                    <button
                        type="button"
                        @click="cantidadDetalle = Math.max(1, cantidadDetalle - 1)"
                        :disabled="cantidadDetalle <= 1"
                        aria-label="Disminuir cantidad"
                    >
                        −
                    </button>

                    <span>{{ cantidadDetalle }}</span>

                    <button
                        type="button"
                        @click="cantidadDetalle++"
                        aria-label="Aumentar cantidad"
                    >
                        +
                    </button>
                </div>

                <button
                    class="boton-agregar-detalle"
                    @click="agregarAlCarrito(productoSeleccionado, cantidadDetalle)"
                >
                    Agregar al carrito
                </button>
            </div>
        </div>
    </div>
</section>


            <!-- Catálogo original -->
            <template v-else>

                <!-- Portada -->
                <section class="portada">
                    <div class="portada-contenido">
                        <span class="portada-etiqueta">
                            SABOR ARTESANAL
                        </span>

                        <h1>
                            Empanadas hechas
                            <span>con amor</span>
                        </h1>

                        <p>
                            Descubre nuestros sabores y encuentra
                            tu próxima empanada favorita.
                        </p>

                        <a href="#productos" class="boton-portada">
                            Explorar catálogo
                        </a>
                    </div>

                    <div class="portada-decoracion">
    <img
        src="/imagenes/EmpanadasHero.jpeg"
        alt="Empanadas artesanales D'Casta"
    >
</div>
                </section>

                <!-- Productos -->
                <section class="seccion-catalogo" id="productos">

                    <!-- Título y filtros -->
<div class="catalogo-barra">

    <h2>Explora nuestro catálogo</h2>

    <div class="categorias">
        <button
            v-for="categoria in categorias"
            :key="categoria"
            :class="[
                'categoria-boton',
                {
                    activa: categoriaSeleccionada === categoria
                }
            ]"
            @click="categoriaSeleccionada = categoria"
        >
            {{ categoria }}
        </button>
    </div>

</div>

                    <!-- Cargando -->
                    <div v-if="cargando" class="estado">
                        <div class="cargando-circulo"></div>
                        <h3>Cargando nuestros productos...</h3>
                        <p>Estamos preparando el catálogo para ti.</p>
                    </div>

                    <!-- Error -->
                    <div v-else-if="error" class="estado">
                        <h3>No pudimos cargar el catálogo</h3>
                        <p>Ocurrió un problema al consultar nuestros productos.</p>

                        <button class="boton-reintentar" @click="cargarCatalogo">
                            Intentar nuevamente
                        </button>
                    </div>

                    <!-- Sin productos -->
                    <div v-else-if="productos.length === 0" class="estado estado-vacio">
                        <h3>Pronto tendremos novedades</h3>
                        <p>Actualmente no tenemos productos disponibles.</p>
                    </div>

                    <!-- Categoría vacía -->
                    <div
                        v-else-if="productosDeCategoria.length === 0"
                        class="estado"
                    >
                        <h3>No hay productos disponibles</h3>
                        <p>
                            Actualmente no tenemos productos disponibles
                            en la categoría {{ categoriaSeleccionada }}.
                        </p>
                    </div>

                    <!-- Búsqueda sin coincidencias -->
                    <div
                        v-else-if="productosFiltrados.length === 0"
                        class="estado"
                    >
                        <h3>No encontramos resultados</h3>
                        <p>Intenta con otro nombre o descripción.</p>
                    </div>

                    <!-- Tarjetas de productos -->
                    <div v-else class="productos-grid">
                        <article
                            v-for="producto in productosFiltrados"
                            :key="producto.id_producto"
                            class="producto-card"
                            @click="verDetalleProducto(producto.id_producto)"
                        >
                            <div class="producto-imagen">
                                <img
                                    v-if="producto.imagen_url"
                                    :src="resolverImagenProducto(producto.imagen_url)"
                                    :alt="producto.nombre"
                                >

                                <div v-else class="imagen-placeholder">
                                    <span>D'CASTA</span>
                                    <small>EMPANADAS ARTESANALES</small>
                                </div>

                                <span class="producto-categoria">
                                    {{ producto.categoria }}
                                </span>
                            </div>

                            <div class="producto-informacion">
                                <h3>{{ producto.nombre }}</h3>

                                <p class="producto-descripcion">
                                    {{ producto.descripcion }}
                                </p>

                                <div class="producto-precio">
                                    {{ formatearPrecio(producto.precio) }}
                                </div>

                                <button
                                    class="boton-continuar-carrito"
                                    :disabled="!producto.disponible"
                                    @click.stop="agregarAlCarrito(producto)"
                                >
                                    {{ producto.disponible ? 'Agregar al carrito' : 'No disponible' }}
                                </button>
                            </div>
                        </article>
                    </div>

                </section>

            </template>

        </main>

        
<!-- Pie de página -->
<footer class="pie-pagina">
    <div class="contenedor pie-pagina-contenido">

        <!-- Marca -->
        <div class="pie-pagina-marca">
            <strong>D'CASTA EMPANADAS</strong>
            <p>
                Empanadas congeladas y precocidas,
                hechas para compartir y disfrutar.
            </p>
        </div>

        <!-- Contacto -->
        
<div class="pie-pagina-contacto">
    <h3>Contáctanos</h3>

    <a
        class="pie-pagina-whatsapp"
        href="https://wa.me/573174340952"
        target="_blank"
        rel="noopener noreferrer"
    >
        Escríbenos por WhatsApp · +57 317 434 0952
    </a>

    <div class="pie-pagina-redes">

        <a
            href="https://wa.me/573174340952"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp"
            title="WhatsApp"
            class="red-whatsapp"
        >
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.5 3.5A11.8 11.8 0 0 0 2 17.7L.5 23.5l6-1.5A11.8 11.8 0 0 0 20.5 3.5ZM12 21a9.7 9.7 0 0 1-4.9-1.3l-.4-.2-3.6.9 1-3.5-.3-.4A9.8 9.8 0 1 1 12 21Zm5.4-7.3c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-1 1.2-.2.2-.4.2-.7.1-.3-.2-1.3-.5-2.5-1.6-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.5-.6c.2-.2.2-.4.3-.5.1-.2 0-.4 0-.6s-.7-1.7-1-2.3c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.1 1.1-1.1 2.6s1.1 3 1.3 3.2c.2.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.3-.7.3-1.3.2-1.4-.1-.2-.3-.3-.6-.4Z"/>
            </svg>
        </a>

        <a
            href="https://www.facebook.com/profile.php?id=100086363149392&locale=es_LA"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Facebook"
            title="Facebook"
            class="red-facebook"
        >
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M13.5 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.7V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.3V13h2.8v8h3.4Z"/>
            </svg>
        </a>

        <a
            href="https://www.instagram.com/dcastaempanadas/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram"
            title="Instagram"
            class="red-instagram"
        >
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/>
                <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/>
                <circle cx="17.5" cy="6.8" r="1.2"/>
            </svg>
        </a>

    </div>
</div>


    </div>

    <!-- Barra inferior -->
    <div class="contenedor pie-pagina-final">

        <small>
            © 2026 D'Casta Empanadas. Todos los derechos reservados.
        </small>

        <a
            href="#"
            class="pie-pagina-acceso-admin"
            @click.prevent="$emit('abrir-admin')"
        >
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="5" y="10" width="14" height="11" rx="2"/>
                <path d="M8 10V7a4 4 0 0 1 8 0v3"/>
            </svg>
            Acceso administrativo
        </a>

    </div>
</footer>


    </div>
</template>

<style scoped>

/* Contenedor de notificaciones */
.contenedor-notificaciones {
    position: fixed;
    right: 25px;
    bottom: 25px;
    z-index: 2000;
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: min(400px, calc(100vw - 40px));
    pointer-events: none;
}

/* Notificación */
.mensaje-carrito {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    width: 100%;
    padding: 16px 18px;
    border-radius: 12px;
    font-size: 14px;
    font-weight: 600;
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.15);
    animation: aparecer-notificacion 0.3s ease;
    pointer-events: auto;
}

.mensaje-carrito.exito {
    background: #e8f4e9;
    color: #276738;
    border: 1px solid #c5e4ca;
}

.mensaje-carrito.error {
    background: #fbe9e7;
    color: #a93226;
    border: 1px solid #edc5c0;
}

/* Botón cerrar */
.cerrar-notificacion {
    flex-shrink: 0;
    border: none;
    background: transparent;
    color: inherit;
    font-size: 23px;
    font-weight: 400;
    cursor: pointer;
    line-height: 1;
    opacity: 0.7;
}

.cerrar-notificacion:hover {
    opacity: 1;
}

@keyframes aparecer-notificacion {
    from {
        opacity: 0;
        transform: translateY(15px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

@keyframes aparecer-notificacion {
    from {
        opacity: 0;
        transform: translateY(15px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.pagina-catalogo {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
}

.pagina-catalogo:has(.seccion-carrito) .seccion-carrito {
    margin-top: max(30px, auto);
    margin-bottom: max(30px, auto);
}


.contenedor {
    width: min(1400px, 94%);
    margin: 0 auto;
    box-sizing: border-box;
}

/* Encabezado */
.encabezado {
    position: sticky;
    top: 0;
    z-index: 1000;
    background: var(--blanco);
    border-bottom: 1px solid var(--borde);
    box-shadow: 0 3px 10px rgba(113, 61, 37, 0.06);
}

.encabezado-contenido {
    min-height: 82px;
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.encabezado-acciones {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 12px;
    margin-left: auto;
}

/* Botones de Mi cuenta y Mi carrito */
.boton-cuenta,
.boton-carrito {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    min-height: 42px;
    padding: 10px 15px;
    border: 1px solid var(--borde);
    border-radius: 10px;
    background: var(--blanco);
    color: var(--marca);
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.2s ease;
}

.boton-cuenta:hover,
.boton-carrito:hover {
    background: var(--beige);
    border-color: var(--terracota);
    transform: translateY(-2px);
}

.boton-cuenta svg,
.boton-carrito svg {
    flex-shrink: 0;
}

.encabezado-contenido {
    gap: 12px;
}

.contador-carrito {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 19px;
    height: 19px;
    padding: 0 5px;
    border-radius: 50%;
    background: var(--amarillo);
    color: var(--marca);
    font-size: 10px;
    font-weight: 800;
}

/* Adaptación para celulares */
@media (max-width: 600px) {
    .encabezado-contenido {
        gap: 8px;
    }

    .boton-cuenta,
    .boton-carrito {
        min-height: 39px;
        gap: 6px;
        padding: 8px 10px;
        font-size: 11px;
    }

    .boton-cuenta svg,
    .boton-carrito svg {
        width: 18px;
        height: 18px;
    }
}


.marca {
    display: flex;
    align-items: center;
    gap: 11px;
}

.marca-logo {
    width: 46px;
    height: 46px;
    object-fit: contain;
    border-radius: 13px;
    flex-shrink: 0;
}

.marca-texto {
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.marca-texto strong {
    font-size: 17px;
    letter-spacing: 1px;
}

.marca-texto span {
    font-size: 10px;
    color: var(--texto-secundario);
    letter-spacing: 2px;
}

.encabezado-eslogan {
    margin: 0;
    color: var(--texto-secundario);
    font-size: 14px;
}

/* Portada */
.portada {
    margin-top: 24px;
    min-height: 220px;
    padding: 30px 45px;
    border-radius: 22px;
    background: var(--marca);
    color: var(--blanco);
    display: flex;
    align-items: center;
    justify-content: space-between;
    overflow: hidden;
}

.portada-contenido {
    max-width: 530px;
}

.portada-etiqueta,
.subtitulo {
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 2px;
}

.portada-etiqueta {
    color: #f4c8a8;
}

.portada h1 {
    font-size: clamp(32px, 5vw, 48px);
    line-height: 1.12;
    margin: 15px 0;
}

.portada h1 span {
    display: block;
    color: #f4c8a8;
}

.portada-contenido p {
    max-width: 400px;
    color: #f8e7dc;
    line-height: 1.7;
    font-size: 14px;
}

.boton-portada {
    display: inline-block;
    margin-top: 10px;
    padding: 13px 21px;
    background: var(--blanco);
    color: var(--marca);
    border-radius: 12px;
    font-size: 13px;
    font-weight: 700;
    transition: 0.2s;
}

.boton-portada:hover {
    background: #f0e5d8;
}

.portada-decoracion {
    width: 300px;
    height: 300px;
    flex-shrink: 0;
    border-radius: 18px;
    overflow: hidden;
}

.portada-decoracion img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

/* Catálogo */
.seccion-catalogo {
    padding: 35px 0 75px;
}

.subtitulo {
    color: var(--marca);
    font-size: 13px;
    font-weight: 700;
}

.titulo-seccion h2 {
    margin: 9px 0;
    font-size: 30px;
}

.titulo-seccion p {
    color: var(--texto-secundario);
    font-size: 14px;
}

.catalogo-barra {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;
    width: 100%;
}

.catalogo-barra h2 {
    margin: 0;
}

.catalogo-barra .categorias {
    margin: 0;
}

.buscador {
    margin-top: 28px;
    max-width: 550px;
    height: 50px;
    padding: 0 16px;
    display: flex;
    align-items: center;
    gap: 12px;
    background: var(--blanco);
    border: 1px solid var(--borde);
    border-radius: 13px;
    transition: border-color 0.2s, box-shadow 0.2s;
}

.buscador:focus-within {
    border-color: var(--marca);
    box-shadow: 0 0 0 3px rgba(113, 61, 37, 0.12);
}

.buscador-icono {
    font-size: 25px;
    color: var(--marca);
    flex-shrink: 0;
}

.buscador input {
    width: 100%;
    height: 100%;
    border: none;
    outline: none;
    background: transparent;
    color: var(--texto);
    font-size: 14px;
}

.buscador input::placeholder {
    color: var(--texto-secundario);
    opacity: 1;
}

/* Categorías */
.categorias {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin: 22px 0 30px;
}

.categoria-boton {
    padding: 11px 20px;
    border: 1px solid var(--borde);
    border-radius: 30px;
    background: var(--blanco);
    color: var(--texto-secundario);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
    transition: 0.2s;
}

.categoria-boton:hover {
    border-color: var(--marca);
    color: var(--marca);
    background: var(--beige);
}

.categoria-boton.activa {
    background: var(--marca);
    border-color: var(--marca);
    color: var(--blanco);
}

/* Tarjetas */
.productos-grid {
    margin-top: 30px;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 22px;
}

.producto-card {
    width: 100%;
}

.productos-grid {
    justify-items: start;
}

.producto-card {
    display: flex;
    flex-direction: column;
    overflow: hidden;
    background: var(--blanco);
    border: 1px solid var(--borde);
    border-radius: 18px;
    box-shadow: var(--sombra);
    transition: transform 0.2s, box-shadow 0.2s;
}

.producto-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 7px 20px rgba(80, 40, 15, 0.10);
}

.producto-imagen {
    position: relative;
    aspect-ratio: 4 / 3;
    overflow: hidden;
    background: var(--beige);
}

.producto-imagen img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.imagen-placeholder {
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    color: var(--marca);
    background: linear-gradient(135deg, #f5e9dc, #ead6c2);
}

.imagen-placeholder span {
    font-weight: 800;
    font-size: 23px;
    letter-spacing: 3px;
}

.imagen-placeholder small {
    margin-top: 5px;
    font-size: 8px;
    letter-spacing: 2px;
}

.producto-categoria {
    position: absolute;
    left: 12px;
    top: 12px;
    padding: 7px 11px;
    border-radius: 20px;
    background: var(--blanco);
    color: var(--marca);
    font-size: 12px;
    font-weight: 700;
}

.producto-informacion {
    display: flex;
    flex-direction: column;
    flex: 1;
    padding: 17px;
}

.producto-informacion h3 {
    margin-bottom: 8px;
    font-size: 15px;
    line-height: 1.4;
}

.producto-descripcion {
    min-height: 36px;
    margin-bottom: 15px;
    color: var(--texto-secundario);
    font-size: 14px;
    line-height: 1.5;
}

.producto-precio {
    margin-top: auto;
    padding-top: 15px;
    color: var(--marca);
    font-size: 17px;
    font-weight: 800;
}

/* Detalle del producto */
.seccion-detalle {
    min-height: calc(100vh - 82px - 147px);
    padding: 45px 0 75px;
    box-sizing: border-box;
}

.boton-volver {
    margin-bottom: 25px;
    padding: 11px 18px;
    border: 1px solid var(--borde);
    border-radius: 12px;
    background: var(--blanco);
    color: var(--marca);
    font-size: 13px;
    font-weight: 700;
    transition: 0.2s;
}

.boton-volver:hover {
    background: var(--beige);
}

.detalle-producto {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 45px;
    align-items: center;
    padding: 30px;
    background: var(--blanco);
    border: 1px solid var(--borde);
    border-radius: 22px;
    box-shadow: var(--sombra);
}

.detalle-imagen {
    width: 500px;
    height: 500px;
    flex-shrink: 0;
    overflow: hidden;
    border-radius: 12px;
    background: var(--beige);
}

.detalle-imagen img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
}

.detalle-informacion h1 {
    margin: 12px 0;
    font-size: 32px;
    line-height: 1.2;
}

.detalle-descripcion {
    color: var(--texto-secundario);
    font-size: 14px;
    line-height: 1.7;
}

.detalle-precio {
    margin: 22px 0;
    color: var(--marca);
    font-size: 28px;
    font-weight: 800;
}

/* Acciones de compra del detalle */
.detalle-compra {
    display: flex;
    align-items: stretch;
    gap: 14px;
    margin-top: 22px;
}

.selector-cantidad {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-width: 125px;
    height: 48px;
    padding: 4px;
    background: var(--blanco);
    border: 1px solid var(--borde);
    border-radius: 12px;
}

.selector-cantidad button {
    width: 38px;
    height: 38px;
    border: none;
    border-radius: 9px;
    background: var(--beige);
    color: var(--marca);
    font-size: 21px;
    font-weight: 700;
    cursor: pointer;
    transition: background 0.2s, color 0.2s;
}

.selector-cantidad button:hover:not(:disabled) {
    background: var(--marca);
    color: var(--blanco);
}

.selector-cantidad button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.selector-cantidad span {
    min-width: 25px;
    color: var(--marca);
    font-size: 16px;
    font-weight: 800;
    text-align: center;
}

.boton-agregar-detalle {
    flex: 1;
    min-height: 48px;
    padding: 12px 22px;
    border: none;
    border-radius: 12px;
    background: var(--marca);
    color: var(--blanco);
    font-size: 14px;
    font-weight: 800;
    cursor: pointer;
    transition: background 0.2s, transform 0.2s, box-shadow 0.2s;
}

.boton-agregar-detalle:hover {
    background: var(--terracota);
    transform: translateY(-2px);
    box-shadow: var(--sombra);
}

.detalle-dato {
    padding: 16px 0;
    border-top: 1px solid var(--borde);
}

.detalle-dato strong {
    font-size: 13px;
}

.detalle-dato p {
    margin: 7px 0 0;
    color: var(--texto-secundario);
    font-size: 13px;
    line-height: 1.6;
}


/* Carrito de compras */
.seccion-carrito {
    width: min(1100px, 92%);
    margin: 30px auto;
    padding: 25px;
    background: var(--blanco);
    border: 1px solid var(--borde);
    border-radius: 20px;
    box-shadow: var(--sombra);
    box-sizing: border-box;
}

.carrito-encabezado {
    display: flex;
    flex-direction: column;
    gap: 0;
    margin-bottom: 30px;
    padding: 22px 26px;
    background: var(--marca);
    border-radius: 14px;
    box-shadow: var(--sombra);
}

.carrito-encabezado .subtitulo {
    color: var(--amarillo);
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 1.5px;
}

.carrito-encabezado h2 {
    margin-top: 5px !important;
    margin-bottom: 2px;
    color: var(--blanco);
    font-size: 25px;
    font-weight: 800;
}

.carrito-encabezado p {
    margin: 0;
    color: var(--blanco);
    font-size: 13px;
    opacity: 0.9;
}

/* Acciones del carrito */
.carrito-acciones {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    margin-top: 20px;
}

.carrito-acciones button {
    flex: 1;
    min-height: 48px;
}

/* Botón seguir comprando */
.boton-seguir-comprando {
    padding: 15px 22px;
    border: 1px solid var(--marca);
    border-radius: 12px;
    background: transparent;
    color: var(--marca);
    font-size: 14px;
    font-weight: 800;
    cursor: pointer;
    transition: 0.2s;
}

.boton-seguir-comprando:hover {
    background: var(--beige);
}

/* Carrito vacío */
.carrito-vacio {
    padding: 45px 15px;
    text-align: center;
    background: var(--fondo);
    border-radius: 15px;
}

.carrito-vacio h3 {
    margin-bottom: 8px;
    color: var(--texto);
}

.carrito-vacio p {
    color: var(--texto-secundario);
    font-size: 14px;
}

/* Lista de productos */
.carrito-productos {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.carrito-producto {
    display: flex;
    align-items: center;
    gap: 22px;
    padding: 18px;
    border: 1px solid var(--borde);
    border-radius: 15px;
    background: #FFFDF8;
    transition: 0.2s;
}

.carrito-producto:hover {
    border-color: var(--terracota);
}

.carrito-producto-imagen {
    width: 170px;
    height: 170px;
    flex-shrink: 0;
    overflow: hidden;
    border-radius: 12px;
    background: var(--beige);
}

.carrito-producto-imagen img {
    width: 100%;
    height: 100%;
    object-fit: contain;
}

.carrito-producto-informacion {
    flex: 1;
    min-width: 0;
}

.carrito-producto-informacion h3 {
    margin: 0 0 10px;
    color: var(--texto);
    font-size: 18px;
}

.carrito-producto-informacion p {
    margin: 0 0 7px;
    color: var(--texto-secundario);
    font-size: 14px;
    font-weight: 500;
}

.carrito-producto-informacion .carrito-presentacion {
    color: var(--texto-secundario);
}

.carrito-producto-informacion .carrito-subtotal {
    margin-top: 10px;
    color: var(--marca);
    font-size: 15px;
    font-weight: 800;
}

/* Cantidades */
.control-cantidad {
    display: flex;
    align-items: center;
    gap: 13px;
    margin: 12px 0;
}

.control-cantidad button {
    width: 32px;
    height: 32px;
    border: none;
    border-radius: 8px;
    background: var(--marca);
    color: white;
    font-size: 19px;
    font-weight: 700;
    cursor: pointer;
}

.control-cantidad button:hover {
    background: var(--terracota);
}

.control-cantidad button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.control-cantidad span {
    color: var(--texto);
    font-size: 15px;
    font-weight: 800;
}

/* Eliminar producto */
.boton-eliminar-producto {
    padding: 7px 13px;
    border: 1px solid #a93226;
    border-radius: 8px;
    background: transparent;
    color: #a93226;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
    transition: background 0.2s, color 0.2s;
    transform: translateY(-2px);
}

.boton-eliminar-producto:hover {
    background: #a93226;
    color: var(--blanco);
}

/* Resumen del carrito */
.carrito-total {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 20px;
    margin-top: 25px;
    padding: 20px 24px;
    border-radius: 12px;
    background: var(--beige);
    color: var(--texto);
}

.carrito-total-empanadas,
.carrito-total-precio {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 7px;
    margin: 0;
    min-height: 48px;
}

.carrito-total-empanadas {
    font-size: 14px;
    font-weight: 600;
}

.carrito-total-empanadas strong {
    font-size: 19px;
    font-weight: 800;
}

.carrito-total-precio {
    text-align: right;
}

.carrito-total-precio span {
    font-size: 14px;
    font-weight: 600;
}

.carrito-total-precio strong {
    font-size: 21px;
    font-weight: 800;
}

.carrito-total strong {
    color: var(--marca);
    font-size: 23px;
}

/* Botón continuar */
.boton-ver-resumen {
    padding: 15px 22px;
    border: none;
    border-radius: 12px;
    background: var(--marca);
    color: var(--blanco);
    font-weight: 800;
    font-size: 14px;
    cursor: pointer;
    transition: 0.2s;
}

.boton-ver-resumen:hover {
    background: var(--terracota);
}

/* Adaptación para celulares */
@media (max-width: 600px) {
    .seccion-carrito {
        width: 94%;
        padding: 14px;
        margin: 20px auto;
    }

    .carrito-encabezado {
        padding: 18px;
        align-items: flex-start;
    }

    .carrito-encabezado h2 {
        font-size: 22px;
    }

    .boton-cerrar-carrito {
        padding: 9px 12px;
        font-size: 12px;
    }

    .carrito-producto {
        align-items: flex-start;
        gap: 12px;
        padding: 12px;
    }

    .carrito-producto-imagen {
        width: 90px;
        height: 85px;
    }

    .carrito-producto-informacion h3 {
        font-size: 15px;
    }

    .carrito-total {
        padding: 16px;
        font-size: 14px;
    }

    .carrito-total strong {
        font-size: 19px;
    }
}

.carrito-encabezado h2 {
    margin: 0 0 8px;
    color: var(--texto);
    font-size: 25px;
}

.carrito-encabezado p {
    margin: 0;
    color: var(--texto-secundario);
    font-size: 14px;
}

.boton-cerrar-carrito {
    padding: 10px 18px;
    border: 1px solid var(--borde);
    border-radius: 12px;
    background: var(--beige);
    color: var(--marca);
    font-weight: 700;
    cursor: pointer;
    transition: 0.2s;
}

.boton-cerrar-carrito:hover {
    background: var(--marca);
    color: white;
}

.carrito-vacio h3 {
    margin-bottom: 8px;
    color: var(--texto);
}

.carrito-vacio p {
    color: var(--texto-secundario);
    font-size: 14px;
}

.carrito-producto-imagen img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.carrito-producto-informacion span {
    color: var(--texto-secundario);
    font-size: 13px;
}

@media (max-width: 640px) {
    .seccion-carrito {
        padding: 18px;
        margin: 20px auto;
    }

    .carrito-encabezado h2 {
        font-size: 21px;
    }

    .carrito-producto {
        gap: 12px;
        padding: 10px;
    }

    .carrito-producto-imagen {
        width: 85px;
        height: 75px;
    }
}

/* Estados */
.estado {
    min-height: 220px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    text-align: center;
    padding: 30px;
    background: var(--blanco);
    border: 1px solid var(--borde);
    border-radius: 18px;
}

.estado h3 {
    margin: 10px 0;
    font-size: 19px;
}

.estado p {
    color: var(--texto-secundario);
    font-size: 13px;
}

.cargando-circulo {
    width: 34px;
    height: 34px;
    border: 3px solid var(--beige);
    border-top-color: var(--marca);
    border-radius: 50%;
    animation: girar 0.8s linear infinite;
}

@keyframes girar {
    to {
        transform: rotate(360deg);
    }
}

.boton-reintentar {
    padding: 11px 18px;
    border: none;
    border-radius: 10px;
    background: var(--marca);
    color: var(--blanco);
    font-weight: 600;
}

/* Pie de página */
.pie-pagina {
    margin-top: auto;
    padding: 42px 0 30px;
    background: #2e1c12;
    color: var(--blanco);
    text-align: center;
}

.pie-pagina strong {
    display: inline-block;
    margin-bottom: 5px;
    color: var(--blanco);
    font-size: 17px;
    font-weight: 800;
    letter-spacing: 2px;
}

.pie-pagina p {
    margin: 8px 0 18px;
    color: #FDF7DC;
    font-size: 13px;
    line-height: 1.6;
}

.pie-pagina small {
    display: block;
    padding-top: 15px;
    border-top: 1px solid rgba(253, 247, 220, 0.18);
    color: #d9c6b6;
    font-size: 11px;
}

/* Adaptación a pantallas */
@media (max-width: 900px) {
    .productos-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .portada-decoracion {
        width: 160px;
        height: 160px;
    }
}

@media (max-width: 640px) {
    .encabezado-contenido {
        min-height: 72px;
    }

    .encabezado-eslogan {
        font-size: 11px;
        max-width: 120px;
        text-align: right;
    }

    .portada {
        min-height: auto;
        padding: 35px 25px;
        margin-top: 20px;
    }

    .portada-decoracion {
        display: none;
    }

    .portada h1 {
        font-size: 34px;
    }

    .seccion-catalogo {
        padding: 45px 0;
    }

    .titulo-seccion h2 {
        font-size: 25px;
    }

    .productos-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 13px;
    }

    .producto-informacion {
        padding: 12px;
    }

    .producto-informacion h3 {
        font-size: 13px;
    }

    .producto-descripcion {
        font-size: 11px;
    }

    .producto-precio {
        font-size: 15px;
    }

    .producto-categoria {
        font-size: 9px;
        left: 7px;
        top: 7px;
    }
    .seccion-detalle {
    padding: 30px 0 45px;
    }

    .detalle-producto {
        grid-template-columns: 1fr;
        gap: 25px;
        padding: 18px;
    }

    .detalle-informacion h1 {
        font-size: 25px;
    }

    .detalle-precio {
        font-size: 24px;
    }
}

@media (max-width: 370px) {
    .productos-grid {
        grid-template-columns: 1fr;
    }
}

/* Controles de cantidad */
.control-cantidad {
    display: flex;
    align-items: center;
    gap: 15px;
    margin: 12px 0;
}

.control-cantidad button {
    width: 32px;
    height: 32px;
    border: 1px solid var(--borde);
    border-radius: 8px;
    background: var(--beige);
    color: var(--marca);
    font-size: 19px;
    font-weight: bold;
    cursor: pointer;
}

.control-cantidad button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
}

.carrito-presentacion {
    color: var(--texto-secundario);
    font-size: 12px;
}

.carrito-subtotal {
    margin: 0;
    color: var(--marca);
    font-weight: 800;
}

.carrito-subtotal-acciones {
    display: flex;
    align-items: baseline;
    gap: 15px;
}


.resumen-total {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 15px;
    margin-top: 0;
    padding: 20px 5px;
    border-top: 1px solid var(--borde);
    color: var(--marca);
    font-size: 15px;
    font-weight: 700;
}

.resumen-total strong {
    font-size: 20px;
    font-weight: 800;
    white-space: nowrap;
}

.seccion-resumen {
    width: min(900px, 90%);
    margin: 30px auto;
    padding: 28px;
    background: var(--blanco);
    border: 1px solid var(--borde);
    border-radius: 20px;
    box-shadow: var(--sombra);
}


.resumen-encabezado {
    display: flex;
    flex-direction: column;
    gap: 5px;
    margin-bottom: 30px;
    padding: 22px 26px;
    background: var(--marca);
    border-radius: 14px;
    box-shadow: var(--sombra);
}

.resumen-encabezado .subtitulo {
    color: var(--amarillo);
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 1.5px;
}

.resumen-encabezado h2 {
    margin: 0;
    color: var(--blanco);
    font-size: 25px;
    font-weight: 800;
}

.resumen-encabezado p {
    margin: 0;
    color: var(--blanco);
    font-size: 13px;
    opacity: 0.9;
}

.resumen-producto {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 20px;
    padding: 16px 5px;
    border-bottom: 1px solid var(--borde);
}

.resumen-producto h3 {
    margin: 0 0 5px;
    color: var(--marca);
    font-size: 15px;
    font-weight: 700;
}

.resumen-producto p {
    margin: 0;
    color: var(--texto-secundario);
    font-size: 13px;
    line-height: 1.5;
}

.resumen-producto strong {
    color: var(--marca);
    font-size: 15px;
    font-weight: 800;
    white-space: nowrap;
}

.resumen-datos-cliente h3 {
    margin-bottom: 20px;
    color: var(--marca);
}

.campo-resumen {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 17px;
    max-width: 650px;
}

.campo-resumen label {
    color: var(--marca);
    font-size: 13px;
    font-weight: 700;
}

.campo-resumen input {
    width: 100%;
    box-sizing: border-box;
    padding: 13px;
    border: 1px solid var(--borde);
    border-radius: 10px;
    background: var(--blanco);
    color: var(--texto);
    font-size: 14px;
    outline-color: var(--marca);
    transition: border-color 0.2s, box-shadow 0.2s;
}

.campo-resumen input:focus {
    border-color: var(--marca);
    box-shadow: 0 0 0 3px rgba(113, 61, 37, 0.12);
}

/* Evitar colores azules del autocompletado de Chrome */
.campo-resumen input:-webkit-autofill,
.campo-resumen input:-webkit-autofill:hover,
.campo-resumen input:-webkit-autofill:focus {
    -webkit-text-fill-color: var(--texto);
    -webkit-box-shadow: 0 0 0 1000px var(--blanco) inset;
    transition: background-color 9999s ease-in-out 0s;
}



.resumen-acciones {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    margin-top: 20px;
}

.resumen-acciones button {
    flex: 1;
    min-height: 48px;
}

.boton-volver-carrito {
    padding: 13px 20px;
    border: 1px solid var(--borde);
    border-radius: 12px;
    background: var(--beige);
    color: var(--marca);
    font-weight: 700;
    cursor: pointer;
}

/* Botón Agregar al carrito */
.boton-continuar-carrito {
    width: 100%;
    margin-top: 14px;
    padding: 12px 16px;
    border: none;
    border-radius: 10px;
    background: var(--marca);
    color: var(--blanco);
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    transition: 0.2s;
}

.boton-continuar-carrito:hover {
    background: var(--terracota);
    transform: translateY(-2px);
}

/* Botón Generar mensaje del pedido */
.boton-continuar-pedido {
    padding: 13px 22px;
    border: none;
    border-radius: 12px;
    background: var(--marca);
    color: var(--blanco);
    font-size: 14px;
    font-weight: 800;
    cursor: pointer;
    transition: 0.2s;
}

.boton-continuar-pedido:hover {
    background: var(--terracota);
    transform: translateY(-2px);
}

.boton-continuar-pedido:disabled {
    opacity: 0.5;
    cursor: not-allowed;
}

@media (max-width: 650px) {
    .seccion-resumen {
        padding: 20px;
    }

    .resumen-producto {
        align-items: flex-start;
        flex-direction: column;
    }

    .resumen-acciones {
        flex-direction: column;
    }

    .resumen-acciones button {
        width: 100%;
    }
}


/* Vista previa del mensaje - US-14 */
.vista-previa-mensaje {
    margin-top: 20px;
    padding: 18px 22px;
    border: 1px solid var(--borde);
    border-radius: 14px;
    background: var(--blanco);
}

.vista-previa-mensaje summary {
    color: var(--marca);
    font-size: 14px;
    font-weight: 800;
    cursor: pointer;
    transition: color 0.2s;
}

.vista-previa-mensaje summary:hover {
    color: var(--terracota);
}

.vista-previa-mensaje[open] summary {
    margin-bottom: 16px;
}

.vista-previa-mensaje pre {
    padding: 16px;
    border-radius: 10px;
    background: var(--fondo);
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-family: inherit;
    font-size: 13px;
    line-height: 1.7;
    color: var(--texto);
}


/* Corregir visibilidad del encabezado del carrito */
.seccion-carrito .carrito-encabezado h2 {
    color: #FFFFFF !important;
    -webkit-text-fill-color: #FFFFFF;
}

.seccion-carrito .carrito-encabezado p {
    color: #FDF7DC !important;
    -webkit-text-fill-color: #FDF7DC;
}


/* Diseño adaptable para celulares */
@media (max-width: 640px) {

    /* Encabezado */
    .encabezado-contenido {
        gap: 10px;
        padding: 10px 0;
        flex-wrap: wrap;
    }

    .marca {
        gap: 7px;
    }

    .marca-logo {
        width: 40px;
        height: 40px;
        font-size: 15px;
    }

    .marca-texto strong {
        font-size: 14px;
    }

    .marca-texto span {
        font-size: 9px;
    }

    .encabezado-eslogan {
        display: none;
    }

    .boton-carrito {
        padding: 9px 12px;
        font-size: 12px;
    }

    /* Contenido general */
    .contenedor {
        width: 92%;
    }

    /* Portada */
    .portada {
        padding: 30px 20px;
        border-radius: 16px;
    }

    .portada h1 {
        font-size: 30px;
    }

    .portada-contenido p {
        font-size: 13px;
    }

    /* Catálogo */
    .seccion-catalogo {
        padding: 35px 0 45px;
    }

    .titulo-seccion h2 {
        font-size: 23px;
    }

    .buscador {
        width: 100%;
    }

    .categorias {
        gap: 8px;
    }

    .categoria-boton {
        padding: 9px 13px;
        font-size: 11px;
    }

    .productos-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
    }

    .producto-informacion {
        padding: 11px;
    }

    .producto-informacion h3 {
        font-size: 13px;
    }

    .producto-descripcion {
        font-size: 11px;
    }

    /* Detalle del producto */
    .detalle-producto {
        grid-template-columns: 1fr;
        gap: 20px;
        padding: 15px;
    }

    .detalle-informacion h1 {
        font-size: 24px;
    }

    /* Carrito */
    .seccion-carrito {
        width: 94%;
        padding: 13px;
        margin: 20px auto;
    }

    .carrito-encabezado {
        padding: 15px;
        gap: 10px;
    }

    .carrito-encabezado h2 {
        font-size: 20px;
    }

    .carrito-encabezado p {
        font-size: 12px;
    }

    .carrito-producto {
        align-items: flex-start;
        gap: 10px;
        padding: 10px;
    }

    .carrito-producto-imagen {
        width: 75px;
        height: 75px;
    }

    .carrito-producto-informacion h3 {
        font-size: 14px;
    }

    .carrito-producto-informacion p {
        font-size: 12px;
    }

    .carrito-total {
        flex-wrap: wrap;
        padding: 14px;
        font-size: 13px;
    }

    .carrito-total strong {
        font-size: 18px;
    }

    .boton-ver-resumen {
        padding: 13px;
        font-size: 13px;
    }

    /* Resumen del pedido */
    .seccion-resumen {
        width: 94%;
        padding: 17px;
        margin: 20px auto;
    }

    .resumen-encabezado h2 {
        font-size: 23px;
    }

    .resumen-encabezado p {
        font-size: 13px;
        line-height: 1.5;
    }

    .resumen-producto {
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
        padding: 17px 3px;
    }

    .resumen-producto h3 {
        font-size: 15px;
    }

    .resumen-total {
        padding: 18px 3px;
    }

    .resumen-datos-cliente {
        margin-top: 10px;
    }

    .campo-resumen input {
        font-size: 14px;
    }

    /* Acciones del resumen en celular */
.resumen-acciones {
    display: flex;
    flex-direction: row;
    flex-wrap: nowrap;
    align-items: stretch;
    gap: 8px;
    width: 100%;
}

.resumen-acciones button {
    flex: 1 1 0;
    width: 50%;
    min-width: 0;
    min-height: 52px;
    padding: 10px 5px;
    font-size: 13px;
    line-height: 1.3;
    white-space: normal;
    justify-content: center;
}

    /* Vista previa del mensaje */
    .vista-previa-mensaje {
        padding: 15px;
    }

    .vista-previa-mensaje pre {
        font-size: 12px;
    }

    .vista-previa-mensaje button {
        width: 100%;
        margin-top: 10px;
    }

    /* Pie de página */
    .pie-pagina {
        padding: 28px 15px;
    }
}

/* Botón del carrito */
.boton-carrito {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    padding: 12px 18px;
    border: none;
    border-radius: 12px;
    background: var(--marca);
    color: var(--blanco);
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    transition: 0.2s;
}

.boton-carrito:hover {
    background: var(--terracota);
    transform: translateY(-2px);
}

/* Contador de productos */
.contador-carrito {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 23px;
    height: 23px;
    padding: 0 6px;
    border-radius: 50px;
    background: var(--fondo);
    color: var(--marca);
    border: 1px solid var(--borde);
    font-size: 12px;
    font-weight: 800;
}

/* Celulares pequeños */
@media (max-width: 370px) {

    .productos-grid {
        grid-template-columns: 1fr;
    }

    .carrito-producto-imagen {
        width: 65px;
        height: 65px;
    }

    .carrito-encabezado {
        flex-wrap: wrap;
    }
}


/* Botón de WhatsApp */
.boton-whatsapp {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    width: 100%;
    padding: 15px 8px;
    border: none;
    border-radius: 12px;
    background: #075E54;
    color: #FFFFFF;
    font-size: 14px;
    font-weight: 800;
    cursor: pointer;
    transition: 0.2s ease;
    text-align: center;
}

.boton-whatsapp svg {
    flex-shrink: 0;
    width: 19px;
    height: 19px;
}

.boton-whatsapp:hover {
    background: #064B43;
    transform: translateY(-2px);
}

.boton-whatsapp:active {
    transform: scale(0.98);
}


/* Validación de campos */
.campo-resumen input.campo-error {
    border: 1px solid var(--error);
    background: #FFF8F6;
}

.mensaje-error {
    color: var(--error);
    font-size: 12px;
    font-weight: 600;
    line-height: 1.4;
}

/* Adaptación del encabezado y portada para celulares */
@media (max-width: 600px) {

    /* Encabezado */
    .encabezado-contenido {
        min-height: 70px;
        gap: 10px;
    }

    .marca {
        gap: 8px;
    }

    .marca-logo {
        width: 40px;
        height: 40px;
    }

    .marca-texto strong {
        font-size: 15px;
    }

    .marca-texto span {
        font-size: 8px;
        letter-spacing: 1.5px;
    }

    .encabezado-eslogan {
        display: none;
    }

    /* Portada */
    .portada {
        margin-top: 15px;
        min-height: auto;
        padding: 25px 20px;
        flex-direction: column;
        align-items: flex-start;
        gap: 22px;
        border-radius: 17px;
    }

    .portada-contenido {
        max-width: 100%;
    }

    .portada h1 {
        font-size: 30px;
        margin: 12px 0;
    }

    .portada-contenido p {
        font-size: 13px;
        line-height: 1.6;
    }

    .portada-decoracion {
        width: 100%;
        height: 180px;
        border-radius: 13px;
    }

    .catalogo-barra {
        align-items: center;
        flex-direction: column;
        text-align: center;
    }

    .catalogo-barra .categorias {
        width: 100%;
        justify-content: center;
    }

    /* Catálogo en celulares */
.seccion-catalogo {
    padding: 25px 0 45px;
}

.productos-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    margin-top: 22px;
}

.producto-card {
    min-width: 0;
    border-radius: 13px;
}

.producto-imagen {
    aspect-ratio: 1 / 1;
}

.producto-categoria {
    top: 7px;
    left: 7px;
    padding: 5px 8px;
    font-size: 9px;
}

.producto-informacion {
    padding: 11px;
}

.producto-informacion h3 {
    font-size: 13px;
    line-height: 1.35;
    overflow-wrap: break-word;
}

/* Detalle del producto en celulares */
.seccion-detalle {
    min-height: auto;
    padding: 25px 0 40px;
}

.boton-volver {
    margin-bottom: 18px;
}

.detalle-producto {
    grid-template-columns: 1fr;
    gap: 22px;
    padding: 15px;
    border-radius: 17px;
}

.detalle-imagen {
    width: 100%;
    height: auto;
    aspect-ratio: 1 / 1;
    border-radius: 12px;
}

.detalle-informacion h1 {
    font-size: 24px;
}

.detalle-descripcion {
    font-size: 13px;
}

.detalle-precio {
    margin: 16px 0;
    font-size: 25px;
}

/* Acciones de compra */
.detalle-compra {
    flex-direction: column;
    gap: 12px;
    margin-top: 18px;
}

.selector-cantidad {
    width: 100%;
    height: 48px;
}

.boton-agregar-detalle {
    width: 100%;
    min-height: 48px;
    font-size: 13px;
}

/* Información adicional */
.detalle-dato {
    padding: 13px 0;
}

/* Carrito en celulares */
.seccion-carrito {
    width: 94%;
    margin: 18px auto;
    padding: 14px;
    border-radius: 16px;
}

.carrito-encabezado {
    padding: 18px;
    margin-bottom: 20px;
}

.carrito-encabezado h2 {
    font-size: 22px;
}

.carrito-encabezado p {
    font-size: 12px;
    line-height: 1.5;
}

/* Productos */
.carrito-productos {
    gap: 13px;
}

.carrito-producto {
    flex-direction: column;
    align-items: stretch;
    gap: 13px;
    padding: 12px;
}

.carrito-producto-imagen {
    width: 320px;
    height: 320px;
    flex-shrink: 0;
    overflow: hidden;
    border-radius: 12px;
    background: var(--beige);
}

.carrito-producto-imagen img {
    width: 100%;
    height: 100%;
    object-fit: contain;
}

.carrito-producto-informacion h3 {
    font-size: 16px;
}

.carrito-producto-informacion p {
    font-size: 13px;
}

.carrito-producto-informacion .carrito-subtotal {
    font-size: 15px;
}

/* Cantidades */
.control-cantidad {
    gap: 16px;
    margin: 14px 0;
}

/* Acciones */
.carrito-acciones {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: stretch;
    gap: 10px;
    width: 100%;
}

.carrito-acciones button {
    width: 100%;
    min-width: 0;
    min-height: 52px;
    padding: 10px 6px;
    font-size: 13px;
    line-height: 1.3;
    white-space: normal;
}
.boton-seguir-comprando {
    padding: 13px;
}

.boton-eliminar-producto {
    padding: 9px 13px;
}

/* Resumen del carrito */
.carrito-total {
    flex-direction: column;
    align-items: stretch;
    gap: 15px;
    margin-top: 18px;
    padding: 16px;
}

.carrito-total-empanadas,
.carrito-total-precio {
    min-height: auto;
    gap: 5px;
}

.carrito-total-empanadas {
    font-size: 13px;
}

.carrito-total-empanadas strong {
    font-size: 17px;
}

.carrito-total-precio {
    text-align: left;
    padding-top: 12px;
    border-top: 1px solid var(--borde);
}

.carrito-total-precio span {
    font-size: 13px;
}

.carrito-total-precio strong {
    font-size: 20px;
}

/* Botón continuar */
.boton-ver-resumen {
    width: 100%;
    min-height: 48px;
    padding: 13px;
    font-size: 13px;
}

}

@media (min-width: 1024px) {
    .resumen-datos-cliente {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        column-gap: 20px;
    }

    .resumen-datos-cliente h3 {
        grid-column: 1 / -1;
    }

    .campo-resumen {
        max-width: none;
        width: 100%;
    }

    .campo-resumen:last-child {
        grid-column: 1 / -1;
    }
}

</style>