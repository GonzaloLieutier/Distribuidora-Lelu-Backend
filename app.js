const express = require('express');

const app = express();
const port = 3000;

// Middleware de Express que permite recibir JSON en las peticiones.
app.use(express.json());

// Ruta inicial.
app.get('/', (req, res) => {
    res.send('API Distribuidora Lelu');
});

// Ruta de prueba.
app.get('/test', (req, res) => {
    res.send('Ruta de prueba funcionando');
});

// Ruta con parametro
app.get('/saludo/:nombre', (req, res) => {
    const { nombre } = req.params;
    res.send(`Hola, ${nombre}`);
});

// Rutas de los productos
app.use(require('./src/routes/productoRoutes'));
// Rutas de los usuarios
app.use(require('./src/routes/usuarioRoutes'));
// Rutas de los pedidos
app.use(require('./src/routes/pedidoRoutes'));

// Middleware 404.
app.use((req, res) => {
    res.status(404).send(`
        <h1>404 - Página no encontrada</h1>
        <p>La ruta solicitada no existe.</p>
    `);
});

// Inicio del servidor
app.listen(port, () => {
    console.log(`Servidor iniciado en: http://localhost:${port}`);
});
