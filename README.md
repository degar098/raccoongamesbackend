# RaccoonGames · API REST

API del e-commerce **RaccoonGames**, una tienda en línea de videojuegos: físicos (nuevos y seminuevos) y digitales para PlayStation, Xbox y Nintendo, y códigos digitales para Steam.

**Demo:** [raccoongamesfrontend.onrender.com](https://raccoongamesfrontend.onrender.com) · **API:** [raccoongamesbackend.onrender.com](https://raccoongamesbackend.onrender.com/health) · **Frontend:** [degar098/raccoongamesfrontend](https://github.com/degar098/raccoongamesfrontend)

> El proyecto está alojado en el plan gratuito de Render: si el servicio estaba inactivo, la primera petición puede tardar alrededor de un minuto.

![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB_Atlas-47A248?logo=mongodb&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?logo=jsonwebtokens&logoColor=white)
![Cloudinary](https://img.shields.io/badge/Cloudinary-3448C5?logo=cloudinary&logoColor=white)
![Render](https://img.shields.io/badge/Render-46E3B7?logo=render&logoColor=black)

## Funcionalidades

- **Registro e inicio de sesión** con JWT guardado en una cookie `httpOnly` y contraseñas cifradas con bcrypt.
- **Roles de usuario y administrador.** El catálogo es público; crear, editar y eliminar productos solo lo puede hacer el administrador.
- **Productos físicos y digitales**, con plataforma, género, condición (nuevo o seminuevo), stock e imagen de portada.
- **Inventario de códigos digitales** por producto: el administrador los carga y el sistema los asigna automáticamente al confirmar el pago.
- **Pedidos** con cálculo de subtotal, IVA (16 %) y total, pago con tarjeta (simulado) o en tienda, y datos de envío cuando el pedido incluye juegos físicos.
- **Control de stock seguro:** el stock se descuenta de forma atómica al crear el pedido y se restaura si el pedido falla o se cancela.
- **Ciclo de vida del pedido:** el pedido queda `pendiente` hasta que el administrador confirma el pago. Después avanza `procesando → enviado → entregado` (o `procesando → entregado` si se recoge en tienda), y un pedido solo digital pasa directo a `completado`. Los estados solo pueden avanzar, el cliente puede cancelar mientras el pedido está pendiente y las actualizaciones simultáneas se detectan para no pisar cambios.

## Seguridad

- Cabeceras HTTP con **Helmet** (CSP, HSTS, `frameguard`, `noSniff`, `Referrer-Policy`) y `Permissions-Policy`.
- **Rate limiting** por visitante con `express-rate-limit`, configurado para funcionar detrás del proxy de Render.
- **Sanitización** de entradas contra inyección NoSQL.
- **Validación** de todos los cuerpos de petición con **Zod** y de los IDs de MongoDB en las rutas.
- **CORS** restringido al dominio del frontend, con credenciales.
- **Subida de imágenes segura:** límite de 5 MB, verificación del tipo real del archivo por su contenido (no por la extensión), reprocesado con **sharp** y almacenamiento en **Cloudinary**.
- Un usuario solo puede ver sus propios pedidos; si intenta abrir uno ajeno, la API responde como si no existiera.

## Tecnologías

| Área | Herramientas |
| --- | --- |
| Servidor | Node.js, Express 5 |
| Base de datos | MongoDB Atlas, Mongoose |
| Autenticación | JSON Web Token, bcryptjs, cookie-parser |
| Validación | Zod |
| Seguridad | Helmet, express-rate-limit, express-v5-mongo-sanitize, CORS |
| Imágenes | Multer, file-type, sharp, Cloudinary |
| Despliegue | Render |

## Endpoints

Todas las rutas usan el prefijo `/api`. 🔒 = requiere sesión · 👑 = solo administrador.

### Autenticación y perfil

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/register` | Registrar usuario |
| POST | `/login` | Iniciar sesión |
| GET | `/verify` | Verificar el token de la cookie |
| GET | `/profile` 🔒 | Obtener el perfil |
| PUT | `/profile` 🔒 | Actualizar el perfil |
| PUT | `/profile/password` 🔒 | Cambiar la contraseña |
| POST | `/logout` 🔒 | Cerrar sesión |

### Productos y códigos digitales

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/getallproducts` | Catálogo público |
| GET | `/products/:id` | Detalle de un producto |
| GET | `/products` 🔒👑 | Listado para administración |
| POST | `/products` 🔒👑 | Crear producto con imagen |
| PUT | `/products/:id` 🔒👑 | Editar producto sin cambiar la imagen |
| PUT | `/products/updatewithimage/:id` 🔒👑 | Editar producto con nueva imagen |
| DELETE | `/products/:id` 🔒👑 | Eliminar producto |
| POST | `/products/:id/codes` 🔒👑 | Agregar códigos digitales |
| GET | `/products/:id/codes` 🔒👑 | Ver códigos de un producto |
| DELETE | `/products/:id/codes/:codeId` 🔒👑 | Eliminar un código |

### Pedidos

| Método | Ruta | Descripción |
| --- | --- | --- |
| POST | `/orders` 🔒 | Crear pedido |
| GET | `/orders` 🔒 | Historial del usuario |
| GET | `/orders/:id` 🔒 | Detalle (dueño o administrador) |
| PATCH | `/orders/:id/status` 🔒 | Cambiar estatus (el cliente solo puede cancelar) |
| GET | `/orders/all` 🔒👑 | Todos los pedidos, con filtro opcional `?estatus=` |
| PATCH | `/orders/:id/payment` 🔒👑 | Confirmar pago y asignar códigos digitales |
| DELETE | `/orders/:id` 🔒👑 | Eliminar pedido |

Además, `GET /health` permite comprobar que el servicio está en línea.

## Modelo de datos

```
User ──< Order ──< OrderItem >── Product ──< DigitalCode
 │                     │
Role                   └──< DigitalCode (asignado al venderse)
```

- **User:** `username`, `email`, `password` (hash), `role`
- **Product:** `titulo`, `descripcion`, `precio`, `stock`, `formato` (físico/digital), `condicion`, `plataforma`, `genero`, `imagen`
- **Order:** `subtotal`, `iva`, `total`, `estatus`, `estado_pago`, `metodo_pago`, datos de envío o de quien recoge
- **OrderItem:** `pedido_id`, `producto_id`, `cantidad`, `precio_unitario`
- **DigitalCode:** `codigo`, `estado` (disponible/vendido), `detalle_pedido_id`

## Ejecutar en local

Requisitos: Node.js 22 o superior y una base de datos MongoDB (local o Atlas).

```bash
git clone https://github.com/degar098/raccoongamesbackend.git
cd raccoongamesbackend
npm install
```

Copia `.env.example` como `.env` y completa los valores:

```env
PORT=4000
ENVIRONMENT=local
MONGODB_URL=mongodb://127.0.0.1/raccongames
TOKEN_SECRET=una_clave_secreta_larga
BASE_URL_FRONTEND=http://localhost:5173
RATE_LIMIT_MAX=100
TRUST_PROXY=0

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

SETUP_ROLE_ADMIN=admin
SETUP_ROLE_USER=user
SETUP_ADMIN_USERNAME=administrador
SETUP_ADMIN_EMAIL=admin@ejemplo.com
SETUP_ADMIN_PWD=una_contraseña_segura
```

Crea los roles y la cuenta de administrador (solo la primera vez) y levanta el servidor:

```bash
npm run setup   # crea los roles y el usuario administrador
npm run dev     # servidor con recarga automática (nodemon)
npm start       # servidor en modo producción
```

La API queda disponible en `http://localhost:4000`.

## Autor

**Edgar De León Ortega** · Ingeniería en Sistemas Computacionales, Instituto Tecnológico de Zacatecas
[GitHub](https://github.com/degar098)
