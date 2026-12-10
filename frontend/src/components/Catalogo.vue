
<script setup>
import { ref, computed, onMounted } from 'vue';
import { obtenerCatalogo, obtenerDetalleProducto } from '../services/catalogoService';

// Productos obtenidos desde Neon
const productos = ref([]);

// Productos agregados al carrito
const carrito = ref([]);

// Controlar la visualización del resumen
const mostrarResumen = ref(false);

// Datos de contacto del cliente
const datosCliente = ref({
    nombre: '',
    telefono: '',
    direccion: ''
});

// Controlar la visibilidad del carrito
const mostrarCarrito = ref(false);

// Mensaje de respuesta al agregar productos
const mensajeCarrito = ref('');
const tipoMensajeCarrito = ref('');

// Detalle del producto seleccionado
const productoSeleccionado = ref(null);
const productoSeleccionadoId = ref(null);
const cargandoDetalle = ref(false);
const errorDetalle = ref(false);

// Consultar detalle de un producto
const verDetalleProducto = async (id) => {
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
const cerrarDetalle = () => {
    productoSeleccionado.value = null;
    productoSeleccionadoId.value = null;
    errorDetalle.value = false;
};

// Agregar un producto al carrito
const agregarAlCarrito = async (producto) => {
    try {
        // Consultar nuevamente la disponibilidad en Neon
        const productoActualizado = await obtenerDetalleProducto(
            producto.id_producto
        );

        // Verificar que el producto siga disponible
        if (!productoActualizado.disponible) {
            mensajeCarrito.value = 'Este producto ya no está disponible.';
            tipoMensajeCarrito.value = 'error';
            return;
        }

        // Verificar si ya está agregado
        const productoExistente = carrito.value.find(
            item => item.id_producto === producto.id_producto
        );

        if (productoExistente) {
            mensajeCarrito.value = 'Este producto ya está en tu carrito.';
            tipoMensajeCarrito.value = 'error';
            return;
        }

        // Incorporar producto al carrito
        carrito.value.push({
    id_producto: productoActualizado.id_producto,
    nombre: productoActualizado.nombre,
    precio: Number(productoActualizado.precio),
    imagen_url: productoActualizado.imagen_url,
    presentacion: productoActualizado.presentacion || 'No especificada',
    cantidad: 1
});

        mensajeCarrito.value = 'Producto agregado al carrito correctamente.';
        tipoMensajeCarrito.value = 'exito';

    } catch (error) {
        mensajeCarrito.value = 'No fue posible verificar la disponibilidad del producto.';
        tipoMensajeCarrito.value = 'error';
    }
};

// Cantidad total de unidades o paquetes en el carrito
const cantidadProductosCarrito = computed(() => {
    return carrito.value.reduce(
        (total, producto) => total + Number(producto.cantidad),
        0
    );
});

// Calcular subtotal de cada producto
const calcularSubtotal = (producto) => {
    return Number(producto.precio) * Number(producto.cantidad);
};

// Calcular el total del pedido
const totalPedido = computed(() => {
    return carrito.value.reduce(
        (total, producto) => total + calcularSubtotal(producto),
        0
    );
});


// US-14: Controlar la vista previa del mensaje
const mostrarVistaPreviaMensaje = ref(false);

// US-15: Número de WhatsApp de prueba
// Código de país de Colombia + número ficticio
const NUMERO_WHATSAPP = '573174340952';

// Copiar el mensaje si WhatsApp no se puede abrir
const copiarMensajePedido = async () => {
    try {
        await navigator.clipboard.writeText(mensajePedido.value);
        alert('Mensaje copiado. Puedes pegarlo en WhatsApp.');
    } catch (error) {
        alert('No fue posible copiar el mensaje. Intenta nuevamente.');
    }
};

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

// Validar la información antes de mostrar la vista previa
const generarVistaPreviaMensaje = () => {
    if (carrito.value.length === 0) {
        alert('Debes agregar productos al carrito.');
        return;
    }

    if (!datosCliente.value.nombre.trim()) {
        alert('Debes ingresar el nombre del cliente.');
        return;
    }

    if (!datosCliente.value.telefono.trim()) {
        alert('Debes ingresar el teléfono del cliente.');
        return;
    }

    mostrarVistaPreviaMensaje.value = true;
};

// US-15: Abrir WhatsApp con el mensaje del pedido
const abrirWhatsApp = () => {
    if (carrito.value.length === 0) {
        alert('Debes agregar productos al carrito.');
        return;
    }

    if (
        !datosCliente.value.nombre.trim() ||
        !datosCliente.value.telefono.trim()
    ) {
        alert('Completa los datos de contacto antes de continuar.');
        return;
    }

    const mensaje = encodeURIComponent(mensajePedido.value);

    const enlaceWhatsApp =
        `https://wa.me/${NUMERO_WHATSAPP}?text=${mensaje}`;

    window.open(enlaceWhatsApp, '_blank');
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

// Abrir el resumen del pedido
const abrirResumen = () => {
    if (carrito.value.length === 0) {
        mensajeCarrito.value = 'Agrega al menos un producto para continuar.';
        tipoMensajeCarrito.value = 'error';
        return;
    }

    mostrarCarrito.value = false;
    mostrarResumen.value = true;
};

// Regresar al carrito para editar el pedido
const volverAlCarrito = () => {
    mostrarResumen.value = false;
    mostrarCarrito.value = true;
};

// Formatear precios en pesos colombianos
const formatearPrecio = (precio) => {
    return new Intl.NumberFormat('es-CO', {
        style: 'currency',
        currency: 'COP',
        maximumFractionDigits: 0
    }).format(Number(precio));
};

// Estados de consulta
const cargando = ref(true);
const error = ref(false);

// Controles visuales del catálogo
const busqueda = ref('');
const categoriaSeleccionada = ref('Todas');

const categorias = [
    'Todas',
    'Gourmet',
    'Especiales',
    'Tradicionales'
];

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

onMounted(() => {
    cargarCatalogo();
});
</script>


<template>
    <div class="pagina-catalogo">

        <!-- Encabezado -->
        <header class="encabezado">
            <div class="contenedor encabezado-contenido">
                <a href="#" class="marca">
                    <div class="marca-logo">D'C</div>
                    <div class="marca-texto">
                        <strong>D'CASTA</strong>
                        <span>EMPANADAS</span>
                    </div>
                </a>

                <p class="encabezado-eslogan">
                    El sabor de lo hecho en casa
                </p>

                <button
                    class="boton-carrito"
                    @click="mostrarCarrito = !mostrarCarrito"
                >
                    <span>Mi carrito</span>
                    <span class="contador-carrito">
                        {{ cantidadProductosCarrito }}
                    </span>
                </button>
            </div>
        </header>

        <!-- Mensaje de respuesta del carrito -->
        <div
            v-if="mensajeCarrito"
            class="mensaje-carrito"
            :class="tipoMensajeCarrito"
        >
            {{ mensajeCarrito }}
        </div>

        <!-- Carrito de compras -->
<section v-if="mostrarCarrito" class="seccion-carrito">

    <div class="carrito-encabezado">
        <div>
            <h2>Mi carrito</h2>
            <p>Productos que deseas incluir en tu pedido.</p>
        </div>

        <button
            class="boton-cerrar-carrito"
            @click="mostrarCarrito = false"
        >
            Cerrar
        </button>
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
                    :src="producto.imagen_url"
                    :alt="producto.nombre"
                >

                <div v-else class="imagen-placeholder">
                    <span>D'CASTA</span>
                    <small>EMPANADAS ARTESANALES</small>
                </div>
            </div>

            <div class="carrito-producto-informacion">
                <h3>{{ producto.nombre }}</h3>

                <p>
                    Precio unitario:
                    {{ formatearPrecio(producto.precio) }}
                </p>

                <p class="carrito-presentacion">
                    Presentación: {{ producto.presentacion }}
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
        </article>

    </div>

    <!-- Total -->
    <div v-if="carrito.length > 0" class="carrito-total">
        <span>Total del pedido:</span>
        <strong>{{ formatearPrecio(totalPedido) }}</strong>
    </div>

    <button
        v-if="carrito.length > 0"
        class="boton-ver-resumen"
        @click="abrirResumen"
    >
        Continuar con el resumen
    </button>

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
                        Presentación: {{ producto.presentacion }}
                    </p>

                    <p>
                        Cantidad: {{ producto.cantidad }}
                    </p>

                    <p>
                        Precio unitario:
                        {{ formatearPrecio(producto.precio) }}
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
                >
            </div>

            <div class="campo-resumen">
                <label for="telefonoCliente">Número telefónico</label>
                <input
                    id="telefonoCliente"
                    v-model.trim="datosCliente.telefono"
                    type="tel"
                    placeholder="Ingresa tu teléfono"
                >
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

        <!-- Acciones -->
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
    class="boton-continuar-pedido"
    @click="generarVistaPreviaMensaje"
>
    Generar mensaje del pedido
</button>

        </div>
        <!-- Vista previa del mensaje - US-14 -->
<div v-if="mostrarVistaPreviaMensaje" class="vista-previa-mensaje">

    <h3>Vista previa del mensaje</h3>

    <pre>{{ mensajePedido }}</pre>

    <button
    type="button"
    class="boton-continuar-pedido"
    @click="abrirWhatsApp"
>
    Enviar pedido por WhatsApp
</button>

<button
    type="button"
    class="boton-volver-carrito"
    @click="copiarMensajePedido"
>
    Copiar mensaje
</button>

</div>

    </template>

</section>

        <main class="contenedor">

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
                            :src="productoSeleccionado.imagen_url"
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
                        <span>D'CASTA</span>
                        <p>Un sabor para compartir</p>
                    </div>
                </section>

                <!-- Productos -->
                <section class="seccion-catalogo" id="productos">

                    <div class="titulo-seccion">
                        <div>
                            <span class="subtitulo">NUESTROS PRODUCTOS</span>
                            <h2>Explora nuestro catálogo</h2>
                            <p>Encuentra el sabor perfecto para ti.</p>
                        </div>
                    </div>

                    <!-- Buscador -->
                    <div class="buscador">
                        <span class="buscador-icono">⌕</span>
                        <input
                            v-model="busqueda"
                            type="text"
                            placeholder="Buscar una empanada..."
                        >
                    </div>

                    <!-- Categorías -->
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
                    <div v-else-if="productos.length === 0" class="estado">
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
                                    :src="producto.imagen_url"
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
                                    class="boton-agregar-carrito"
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
            <div class="contenedor">
                <strong>D'CASTA EMPANADAS</strong>
                <p>Congeladas · Precocidas · Hechas con amor</p>
                <small>© 2026 D'Casta Empanadas</small>
            </div>
        </footer>

    </div>
</template>

<style scoped>

/* Mensajes del carrito */
.mensaje-carrito {
    width: min(1160px, 90%);
    margin: 15px auto;
    padding: 14px 18px;
    border-radius: 12px;
    font-size: 13px;
    font-weight: 600;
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

.pagina-catalogo {
    min-height: 100vh;
}

.contenedor {
    width: min(1160px, 90%);
    margin: 0 auto;
}

/* Encabezado */
.encabezado {
    background: var(--blanco);
    border-bottom: 1px solid var(--borde);
}

.encabezado-contenido {
    min-height: 82px;
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.marca {
    display: flex;
    align-items: center;
    gap: 11px;
}

.marca-logo {
    width: 46px;
    height: 46px;
    display: grid;
    place-items: center;
    background: var(--marca);
    color: var(--blanco);
    border-radius: 13px;
    font-weight: 800;
    font-size: 17px;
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
    font-size: 13px;
}

/* Portada */
.portada {
    margin-top: 32px;
    min-height: 300px;
    padding: 45px 55px;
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
    width: 210px;
    height: 210px;
    flex-shrink: 0;
    border: 1px solid rgba(255,255,255,0.35);
    border-radius: 50%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    transform: rotate(-10deg);
    color: #f4c8a8;
}

.portada-decoracion span {
    font-size: 29px;
    font-weight: 800;
    letter-spacing: 3px;
}

.portada-decoracion p {
    font-size: 10px;
    margin: 8px 0 0;
}

/* Catálogo */
.seccion-catalogo {
    padding: 65px 0 75px;
}

.subtitulo {
    color: var(--marca);
}

.titulo-seccion h2 {
    margin: 9px 0;
    font-size: 30px;
}

.titulo-seccion p {
    color: var(--texto-secundario);
    font-size: 14px;
}

.buscador {
    margin-top: 28px;
    max-width: 550px;
    height: 49px;
    padding: 0 16px;
    display: flex;
    align-items: center;
    gap: 12px;
    background: var(--blanco);
    border: 1px solid var(--borde);
    border-radius: 13px;
}

.buscador-icono {
    font-size: 25px;
    color: var(--texto-secundario);
}

.buscador input {
    width: 100%;
    border: none;
    outline: none;
    background: transparent;
    color: var(--texto);
    font-size: 13px;
}

.buscador input::placeholder {
    color: #a9998d;
}

/* Categorías */
.categorias {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin: 22px 0 30px;
}

.categoria-boton {
    padding: 10px 19px;
    border: 1px solid var(--borde);
    border-radius: 30px;
    background: var(--blanco);
    color: var(--texto-secundario);
    font-size: 12px;
    font-weight: 600;
    transition: 0.2s;
}

.categoria-boton:hover,
.categoria-boton.activa {
    background: var(--marca);
    border-color: var(--marca);
    color: var(--blanco);
}

/* Tarjetas */
.productos-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 22px;
}

.producto-card {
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
    font-size: 10px;
    font-weight: 700;
}

.producto-informacion {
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
    font-size: 12px;
    line-height: 1.5;
}

.producto-precio {
    color: var(--marca);
    font-size: 17px;
    font-weight: 800;
}


/* Detalle del producto */
.seccion-detalle {
    padding: 45px 0 75px;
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
    aspect-ratio: 4 / 3;
    overflow: hidden;
    border-radius: 17px;
    background: var(--beige);
}

.detalle-imagen img {
    width: 100%;
    height: 100%;
    object-fit: cover;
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
    width: min(1160px, 90%);
    margin: 30px auto;
    padding: 28px;
    background: var(--blanco);
    border: 1px solid var(--borde);
    border-radius: 22px;
    box-shadow: var(--sombra);
}

.carrito-encabezado {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 20px;
    margin-bottom: 25px;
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

.carrito-vacio {
    padding: 35px 15px;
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

.carrito-productos {
    display: flex;
    flex-direction: column;
    gap: 15px;
}

.carrito-producto {
    display: flex;
    align-items: center;
    gap: 20px;
    padding: 15px;
    border: 1px solid var(--borde);
    border-radius: 16px;
    background: var(--fondo);
}

.carrito-producto-imagen {
    width: 115px;
    height: 90px;
    flex-shrink: 0;
    overflow: hidden;
    border-radius: 12px;
    background: var(--beige);
}

.carrito-producto-imagen img {
    width: 100%;
    height: 100%;
    object-fit: cover;
}

.carrito-producto-informacion h3 {
    margin: 0 0 8px;
    color: var(--texto);
    font-size: 16px;
}

.carrito-producto-informacion p {
    margin: 0 0 7px;
    color: var(--marca);
    font-weight: 800;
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
    padding: 35px 0;
    background: #2e1c12;
    color: var(--blanco);
    text-align: center;
}

.pie-pagina strong {
    font-size: 15px;
    letter-spacing: 2px;
}

.pie-pagina p {
    margin: 10px 0;
    color: #d9c6b6;
    font-size: 12px;
}

.pie-pagina small {
    color: #b9a394;
    font-size: 10px;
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
    color: var(--marca);
    font-weight: 800;
}

.boton-eliminar-producto {
    border: none;
    background: transparent;
    color: #a93226;
    font-weight: 700;
    cursor: pointer;
}

.carrito-total,
.resumen-total {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 15px;
    padding: 20px 0;
    margin-top: 20px;
    border-top: 1px solid var(--borde);
    font-size: 17px;
}

.carrito-total strong,
.resumen-total strong {
    color: var(--marca);
    font-size: 21px;
}

.boton-ver-resumen,
.boton-continuar-pedido {
    padding: 13px 22px;
    border: none;
    border-radius: 12px;
    background: var(--marca);
    color: white;
    font-weight: 700;
    cursor: pointer;
}

.seccion-resumen {
    width: min(900px, 90%);
    margin: 30px auto;
    padding: 30px;
    background: var(--blanco);
    border: 1px solid var(--borde);
    border-radius: 22px;
    box-shadow: var(--sombra);
}

.resumen-encabezado {
    margin-bottom: 25px;
}

.resumen-encabezado h2 {
    margin: 10px 0;
    font-size: 28px;
}

.resumen-encabezado p {
    color: var(--texto-secundario);
}

.resumen-producto {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 20px;
    padding: 18px 0;
    border-bottom: 1px solid var(--borde);
}

.resumen-producto h3 {
    margin-bottom: 8px;
}

.resumen-producto p {
    margin: 5px 0;
    color: var(--texto-secundario);
    font-size: 13px;
}

.resumen-producto strong {
    color: var(--marca);
    white-space: nowrap;
}

.resumen-datos-cliente {
    margin-top: 30px;
}

.resumen-datos-cliente h3 {
    margin-bottom: 20px;
}

.campo-resumen {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 17px;
}

.campo-resumen label {
    font-size: 13px;
    font-weight: 700;
}

.campo-resumen input {
    width: 100%;
    padding: 13px;
    border: 1px solid var(--borde);
    border-radius: 10px;
    background: var(--fondo);
    color: var(--texto);
    outline-color: var(--marca);
}

.resumen-acciones {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 12px;
    margin-top: 30px;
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
    margin-top: 25px;
    padding: 22px;
    border: 1px solid var(--borde);
    border-radius: 15px;
    background: var(--fondo);
}

.vista-previa-mensaje h3 {
    margin-bottom: 15px;
    color: var(--marca);
}

.vista-previa-mensaje pre {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    font-family: inherit;
    font-size: 14px;
    line-height: 1.7;
    color: var(--texto);
}

</style>
