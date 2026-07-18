# Distribuidora Lelu - Backend

API REST desarrollada con Node.js, Express y MySQL para gestionar los productos,
usuarios y pedidos de Distribuidora Lelu.

Este backend fue creado como una aplicación independiente del frontend. La API
centraliza la información del sistema, autentica usuarios mediante JWT y aplica
autorización según los roles `ADMIN`, `VENDEDOR` y `CLIENTE`.

## Funcionalidades

- Consulta pública de productos.
- CRUD de productos restringido a administradores.
- Inicio de sesión con contraseñas cifradas mediante bcrypt.
- Autenticación mediante access token JWT.
- CRUD de usuarios restringido a administradores.
- Gestión de pedidos según el usuario autenticado.
- Control de estados de pedidos por administradores y vendedores.
- Descuento y devolución automática de stock.
- Transacciones MySQL para evitar pedidos o movimientos de stock incompletos.

## Tecnologías

- Node.js
- Express 5
- MySQL
- mysql2 con API de promesas
- bcrypt
- JSON Web Token
- CommonJS (`require` y `module.exports`)

## Estructura del proyecto

```text
FINAL_DISTRIBUIDOR-BACKEND/
├── app.js
├── db.js
├── package.json
├── package-lock.json
├── .env
└── src/
    ├── controllers/
    │   ├── pedidoController.js
    │   ├── productoController.js
    │   └── usuarioController.js
    ├── middlewares/
    │   └── auth.js
    ├── models/
    │   ├── pedidoModel.js
    │   ├── productoModel.js
    │   └── usuarioModel.js
    └── routes/
        ├── pedidoRoutes.js
        ├── productoRoutes.js
        └── usuarioRoutes.js
```

La responsabilidad de cada capa es:

- `routes`: define las URL, métodos HTTP y middlewares de cada recurso.
- `controllers`: valida las peticiones, aplica reglas y construye las respuestas.
- `models`: ejecuta las consultas SQL y transacciones.
- `middlewares`: verifica autenticación y roles antes de ejecutar el controlador.

## Instalación

### Requisitos

- Node.js 20.6 o posterior para utilizar `--env-file`.
- MySQL o MariaDB.
- npm.
- Postman, Insomnia o una herramienta similar para probar la API.

### Dependencias

Desde la carpeta del backend:

```bash
npm install
```

Las dependencias utilizadas son:

```bash
npm install express mysql2 bcrypt jsonwebtoken
```

No se utiliza `dotenv`. Node carga las variables mediante la opción
`--env-file=.env`.

## Variables de entorno

Crear un archivo `.env` en la raíz del backend:

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=distribuidora_lelu
JWT_ACCESS_TOKEN_SECRET=reemplazar_por_un_secreto_seguro
```

El archivo `.env` contiene información sensible y no debe publicarse en GitHub.

## Base de datos

La API utiliza cuatro tablas:

- `usuarios`: credenciales, nombre y rol de cada usuario.
- `productos`: catálogo y stock disponible.
- `pedidos`: cabecera de cada pedido.
- `pedido_items`: productos incluidos en cada pedido.

Una estructura compatible con la implementación es la siguiente:

```sql
CREATE DATABASE IF NOT EXISTS distribuidora_lelu
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE distribuidora_lelu;

CREATE TABLE usuarios (
    id INT NOT NULL,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('ADMIN', 'VENDEDOR', 'CLIENTE') NOT NULL,
    nombre VARCHAR(100),
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_modificacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
);

CREATE TABLE productos (
    id INT NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(150) NOT NULL,
    precio DECIMAL(10, 2) NOT NULL,
    stock INT NOT NULL,
    categoria VARCHAR(80) NOT NULL,
    PRIMARY KEY (id)
);

CREATE TABLE pedidos (
    id INT NOT NULL AUTO_INCREMENT,
    cliente_id INT NOT NULL,
    estado ENUM('PENDIENTE', 'PREPARACION', 'LISTO')
        NOT NULL DEFAULT 'PENDIENTE',
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    total DECIMAL(10, 2) NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY (cliente_id) REFERENCES usuarios(id)
);

CREATE TABLE pedido_items (
    id INT NOT NULL AUTO_INCREMENT,
    pedido_id INT NOT NULL,
    producto_id INT NOT NULL,
    nombre_producto VARCHAR(150) NOT NULL,
    precio_unitario DECIMAL(10, 2) NOT NULL,
    cantidad INT NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY (pedido_id) REFERENCES pedidos(id),
    FOREIGN KEY (producto_id) REFERENCES productos(id)
);
```

Las contraseñas almacenadas en `usuarios.password` deben contener hashes bcrypt,
no contraseñas en texto plano.

### Crear el primer administrador

En una base nueva se necesita al menos un administrador para acceder al CRUD de
usuarios. Generar primero el hash de la contraseña:

```bash
node -e "require('bcrypt').hash('admin', 10).then(console.log)"
```

Copiar el resultado y utilizarlo en el siguiente `INSERT`:

```sql
INSERT INTO usuarios (id, username, password, role, nombre)
VALUES (1, 'admin', 'HASH_GENERADO_CON_BCRYPT', 'ADMIN', 'Administrador');
```

Después será posible iniciar sesión con el usuario `admin` y la contraseña usada
para generar el hash. Desde la API se podrán crear los demás usuarios.

## Ejecutar la API

Iniciar el servidor:

```bash
node --env-file=.env app.js
```

Para reiniciarlo automáticamente al modificar archivos:

```bash
node --env-file=.env --watch app.js
```

La API queda disponible en:

```text
http://localhost:3000
```

Rutas auxiliares:

```text
GET /                 API Distribuidora Lelu
GET /test             Ruta de prueba funcionando
GET /saludo/:nombre   Devuelve un saludo con el nombre recibido
```

## Autenticación

El inicio de sesión devuelve un access token válido durante dos horas. Para
acceder a una ruta protegida hay que enviar el encabezado:

```http
Authorization: Bearer ACCESS_TOKEN
```

Ejemplo de login:

```http
POST /login
Content-Type: application/json
```

```json
{
  "username": "cliente",
  "password": "1234"
}
```

Respuesta correcta:

```json
{
  "success": true,
  "message": "Inicio de sesión exitoso",
  "user": {
    "id": 3,
    "username": "cliente",
    "nombre": "Cliente",
    "role": "CLIENTE"
  },
  "accessToken": "TOKEN_JWT"
}
```

El token incluye el ID, usuario, nombre y rol. Las contraseñas nunca se incluyen
en el token ni en los listados de usuarios.

## Roles y permisos

| Acción | Público | CLIENTE | VENDEDOR | ADMIN |
| --- | :---: | :---: | :---: | :---: |
| Consultar productos | Sí | Sí | Sí | Sí |
| Crear, editar o eliminar productos | No | No | No | Sí |
| Administrar usuarios | No | No | No | Sí |
| Crear pedidos propios | No | Sí | Sí | Sí |
| Ver pedidos propios | No | Sí | Sí | Sí |
| Ver todos los pedidos | No | No | Sí | Sí |
| Avanzar estados de pedidos | No | No | Sí | Sí |
| Cancelar pedidos propios no listos | No | Sí | Sí | Sí |
| Cancelar pedidos ajenos no listos | No | No | Sí | Sí |

Los roles `ADMIN` y `VENDEDOR` tienen permisos de gestión sobre todos los
pedidos. Un usuario `CLIENTE` solamente puede consultar o cancelar sus propios
pedidos.

## Endpoints de productos

| Método | Endpoint | Acceso | Descripción |
| --- | --- | --- | --- |
| `GET` | `/productos` | Público | Lista todos los productos. |
| `GET` | `/productos/:ID` | Público | Recupera un producto por ID. |
| `POST` | `/productos` | ADMIN | Crea un producto. |
| `PUT` | `/productos/:ID` | ADMIN | Reemplaza los datos de un producto. |
| `DELETE` | `/productos/:ID` | ADMIN | Elimina un producto. |

Body para crear o modificar un producto:

```json
{
  "nombre": "Granola con frutos secos 500g",
  "precio": 5200,
  "stock": 20,
  "categoria": "Cereales"
}
```

El ID es generado por MySQL. Un producto asociado a un pedido no puede
eliminarse y la API responde con estado `409 Conflict`.

Respuesta del listado:

```json
{
  "success": true,
  "results": [
    {
      "id": 101,
      "nombre": "Granola Clásica - Granix 500g",
      "precio": "4500.00",
      "stock": 25,
      "categoria": "Cereales"
    }
  ]
}
```

## Endpoints de usuarios

| Método | Endpoint | Acceso | Descripción |
| --- | --- | --- | --- |
| `POST` | `/login` | Público | Inicia sesión y devuelve un JWT. |
| `GET` | `/usuarios` | ADMIN | Lista todos los usuarios. |
| `GET` | `/usuarios/:ID` | ADMIN | Recupera un usuario por ID. |
| `POST` | `/usuarios` | ADMIN | Crea un usuario. |
| `PUT` | `/usuarios/:ID` | ADMIN | Modifica un usuario. |
| `DELETE` | `/usuarios/:ID` | ADMIN | Elimina un usuario. |
| `PATCH` | `/usuarios/:ID/password` | ADMIN | Restablece una contraseña. |

Body para crear un usuario:

```json
{
  "username": "nuevo_cliente",
  "password": "1234",
  "nombre": "Nuevo Cliente",
  "role": "CLIENTE"
}
```

Body para modificarlo:

```json
{
  "username": "nuevo_cliente",
  "password": "",
  "nombre": "Cliente Modificado",
  "role": "CLIENTE"
}
```

Si `password` está vacío durante una modificación, se conserva la contraseña
actual.

Restablecer contraseña:

```json
{
  "password": "1234"
}
```

Reglas importantes:

- Los roles admitidos son `ADMIN`, `VENDEDOR` y `CLIENTE`.
- El `username` debe ser único.
- Las contraseñas se cifran con bcrypt antes de guardarse.
- Un administrador no puede eliminar su propio usuario.
- Un usuario con pedidos asociados no puede eliminarse.
- Las consultas de usuarios devuelven el campo `password` vacío y nunca el hash.

## Endpoints de pedidos

Todas las rutas de pedidos requieren autenticación.

| Método | Endpoint | Acceso | Descripción |
| --- | --- | --- | --- |
| `GET` | `/pedidos` | Autenticado | Lista pedidos según el rol. |
| `GET` | `/pedidos/:ID` | Propietario, VENDEDOR o ADMIN | Recupera un pedido con sus ítems. |
| `POST` | `/pedidos` | Autenticado | Crea un pedido para el usuario del token. |
| `PATCH` | `/pedidos/:ID/estado` | VENDEDOR o ADMIN | Avanza el estado del pedido. |
| `DELETE` | `/pedidos/:ID` | Propietario, VENDEDOR o ADMIN | Cancela un pedido que no esté listo. |

Crear pedido:

```json
{
  "items": [
    { "id": 101, "cantidad": 2 },
    { "id": 205, "cantidad": 1 }
  ]
}
```

El cliente no envía el ID de usuario, el precio ni el total. El backend toma el
usuario desde el JWT y recupera precios, nombres y stock desde MySQL.

Respuesta de un pedido:

```json
{
  "success": true,
  "result": {
    "id": 1,
    "clienteId": 3,
    "clienteNombre": "Cliente",
    "estado": "PENDIENTE",
    "fecha": "2026-07-18T18:00:00.000Z",
    "total": 11100,
    "items": [
      {
        "id": 101,
        "nombre": "Granola Clásica - Granix 500g",
        "precio": 4500,
        "cantidad": 2
      },
      {
        "id": 205,
        "nombre": "Té Verde en Saquitos - La Virginia 25u",
        "precio": 2100,
        "cantidad": 1
      }
    ]
  }
}
```

Avanzar estado:

```json
{
  "estado": "PREPARACION"
}
```

Las transiciones válidas son:

```text
PENDIENTE -> PREPARACION -> LISTO
```

No se permite omitir etapas ni volver a un estado anterior.

### Transacciones y stock

Al crear un pedido, el backend realiza una transacción:

1. Agrupa productos repetidos y valida cantidades enteras positivas.
2. Bloquea los productos consultados con `SELECT ... FOR UPDATE`.
3. Verifica que todos existan y tengan stock suficiente.
4. Calcula el total con los precios almacenados en MySQL.
5. Inserta la cabecera en `pedidos`.
6. Inserta los productos en `pedido_items`.
7. Descuenta el stock correspondiente.
8. Confirma la transacción mediante `COMMIT`.

Si alguna operación falla, se ejecuta `ROLLBACK` y no se guarda ningún cambio
parcial.

Al cancelar un pedido se utiliza otra transacción que devuelve el stock, elimina
los ítems y finalmente elimina la cabecera. Los pedidos con estado `LISTO` no
pueden cancelarse.

## Formato de respuestas

Respuesta correcta con una colección:

```json
{
  "success": true,
  "results": []
}
```

Respuesta correcta con un recurso:

```json
{
  "success": true,
  "result": {}
}
```

Error de validación:

```json
{
  "success": false,
  "message": "Errores de validación",
  "errors": [
    "El nombre es incorrecto"
  ]
}
```

## Códigos HTTP utilizados

| Código | Significado en la API |
| --- | --- |
| `200 OK` | Consulta, modificación o eliminación correcta. |
| `201 Created` | Recurso creado correctamente. |
| `400 Bad Request` | Body incorrecto o error de validación. |
| `401 Unauthorized` | Token faltante, inválido o credenciales incorrectas. |
| `403 Forbidden` | El usuario no posee el rol o permiso requerido. |
| `404 Not Found` | El recurso o la ruta no existe. |
| `409 Conflict` | Stock insuficiente, transición inválida o relación existente. |
| `500 Internal Server Error` | Error inesperado del servidor o la base de datos. |

## Prueba recomendada en Postman

1. Ejecutar la API con `node --env-file=.env app.js`.
2. Consultar `GET /productos` sin autenticación.
3. Iniciar sesión mediante `POST /login`.
4. Copiar `accessToken` de la respuesta.
5. Configurar `Authorization` como `Bearer Token` en Postman.
6. Consultar `GET /pedidos` con un usuario autenticado.
7. Crear un pedido y comprobar que el stock disminuya.
8. Intentar crear otro con una cantidad superior al stock disponible.
9. Avanzar el pedido como vendedor o administrador.
10. Cancelarlo antes de `LISTO` y comprobar que el stock se restaure.

## Integración con el frontend

El backend expone sus rutas directamente, por ejemplo:

```text
http://localhost:3000/productos
http://localhost:3000/login
http://localhost:3000/pedidos
```

Durante el desarrollo, el frontend utiliza el proxy de Vite `/api`. Por eso una
petición frontend a `/api/productos` es reenviada a
`http://localhost:3000/productos`.

El carrito permanece en `localStorage` porque es información temporal. Los
productos, usuarios, credenciales y pedidos son gestionados por esta API y
persistidos en MySQL.

## Seguridad

- Las consultas SQL utilizan parámetros `?` para evitar inyección SQL.
- Las contraseñas se cifran con bcrypt y no se devuelven al cliente.
- Las rutas privadas verifican JWT mediante `requireAuth`.
- Las operaciones restringidas verifican roles mediante `requireRole`.
- El secreto JWT y las credenciales de MySQL se cargan desde `.env`.
- Los precios y totales de pedidos se calculan en el servidor.
- Las transacciones protegen la consistencia entre pedidos, ítems y stock.

## Autor

Proyecto final de la materia Plataformas de Desarrollo de la carrera Analista de
Sistemas.
