# D'Casta Empanadas

Aplicación web para consultar el catálogo de productos de D'Casta Empanadas y administrar productos, clientes y sesiones de usuario.

## Contexto del proyecto

El repositorio contiene dos aplicaciones independientes; cada una tiene su propio `package.json` y se instala por separado:

- **`frontend/`**: interfaz en Vue 3, con Vite y Axios. La vista principal y navegación están en `src/App.vue`; las pantallas reutilizables están en `src/components/`, y las llamadas a la API en `src/services/`. Las imágenes públicas del catálogo están en `public/imagenes/`.
- **`backend/`**: API REST en Node.js y Express. `src/app.js` configura el servidor y monta las rutas; `src/routes/` define los endpoints, `src/controllers/` contiene la lógica de negocio, `src/middlewares/` valida los tokens y `src/config/database.js` configura PostgreSQL.
- **Base de datos**: PostgreSQL, conectado mediante `DATABASE_URL` (el código está preparado para una conexión SSL). El backend espera tablas existentes para productos, categorías, clientes y administradores; el proyecto no incluye migraciones ni inicializa ese esquema automáticamente.

### ¿Dónde trabajar?

- Cambios de interfaz, estilos, componentes o flujo de pantallas: `frontend/src/`.
- Cambios en las llamadas HTTP del cliente: `frontend/src/services/`.
- Nuevos o modificados endpoints: `backend/src/routes/`.
- Reglas de negocio y consultas SQL: `backend/src/controllers/`.
- Autenticación y autorización: `backend/src/middlewares/` y los controladores correspondientes.
- Configuración de la API o conexión a datos: `backend/src/app.js` y `backend/src/config/`.

## Requisitos

- Node.js compatible con Vite 8 (Node.js `20.19+` o `22.12+`).
- npm.
- Acceso a una base de datos PostgreSQL con el esquema requerido por la aplicación.

## Ejecutar en local

1. **Clona el repositorio y entra en su carpeta:**

   ```powershell
   git clone <URL_DEL_REPOSITORIO>
   cd dcasta-empanadas
   ```

2. **Configura el backend.** Desde la carpeta raíz, crea `backend/.env` a partir de la plantilla:

   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```

   Edita `backend/.env` y configura:

   ```dotenv
   PORT=3000
   DATABASE_URL=<URL_DE_CONEXION_POSTGRESQL>
   JWT_SECRET=<SECRETO_LARGO_Y_PRIVADO>
   ```

   `DATABASE_URL` debe apuntar a una base que ya tenga las tablas y datos necesarios. `JWT_SECRET` se utiliza para firmar los tokens de clientes y administradores. No compartas ni subas el archivo `.env`.

3. **Configura la URL de la API para el frontend.** Crea `frontend/.env` con:

   ```dotenv
   VITE_API_URL=http://localhost:3000/api
   ```

4. **Instala las dependencias del backend** en una terminal, desde la raíz:

   ```powershell
   cd backend
   npm install
   ```

5. **Inicia la API** en esa terminal:

   ```powershell
   npm run dev
   ```

   El servidor queda disponible en `http://localhost:3000`. Puedes comprobar que responde abriendo `http://localhost:3000/`; para probar la conexión a PostgreSQL, usa `http://localhost:3000/db-test`.

6. **Instala las dependencias del frontend** en una segunda terminal, desde la raíz:

   ```powershell
   cd frontend
   npm install
   ```

7. **Inicia la interfaz** en esa segunda terminal:

   ```powershell
   npm run dev
   ```

   Abre la dirección que Vite muestre en la terminal (por defecto, `http://localhost:5173`). Mantén ambas terminales abiertas mientras trabajas.

## Comandos útiles

Ejecuta estos comandos dentro de la carpeta de la aplicación correspondiente:

| Carpeta | Comando | Uso |
| --- | --- | --- |
| `backend/` | `npm run dev` | Inicia la API con recarga automática. |
| `backend/` | `npm start` | Inicia la API sin recarga automática. |
| `frontend/` | `npm run dev` | Inicia el servidor de desarrollo de Vite. |
| `frontend/` | `npm run build` | Genera la compilación de producción en `frontend/dist/`. |
| `frontend/` | `npm run preview` | Sirve localmente la compilación generada. |

## API disponible

Las rutas de la API están montadas bajo `/api`. Entre ellas:

- Catálogo, productos y categorías: `/api/catalogo`, `/api/productos` y `/api/categorias`.
- Sesión de administrador y acceso al panel: `/api/admin/login` y `/api/admin/panel`.
- Administración de categorías: `/api/admin/categorias` (consulta, creación, edición y activación).
- Registro, inicio de sesión y perfil de cliente: `/api/clientes/registro`, `/api/clientes/login` y `/api/clientes/perfil`.

Las rutas de perfil y las operaciones administrativas protegidas requieren un token Bearer. La fotografía de cada producto acepta JPG, PNG o WebP de hasta 5 MB y se guarda en `backend/uploads/`; en despliegues, configura almacenamiento persistente para conservarlas entre reinicios. La ruta `/` y `/db-test` están fuera del prefijo `/api` y sirven para comprobar el servidor y la conexión a la base de datos, respectivamente.
