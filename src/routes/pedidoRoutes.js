const express = require('express');
const router = express.Router();

// Controlador.
const pedidoController = require('../controllers/pedidoController');
// Middleware de autenticación.
const { requireAuth, requireRole } = require('../middlewares/auth');

router.use(requireAuth);

router.get('/pedidos', pedidoController.index);
router.post('/pedidos', pedidoController.store);

router.get('/pedidos/:ID', pedidoController.show);
router.patch(
    '/pedidos/:ID/estado',
    requireRole(['ADMIN', 'VENDEDOR']),
    pedidoController.updateStatus
);
router.delete('/pedidos/:ID', pedidoController.destroy);

module.exports = router;
