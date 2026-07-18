const express = require('express');
const router = express.Router();

// Controlador
const productoController = require('../controllers/productoController');
// Middleware de autenticación.
const { requireAuth, requireRole } = require('../middlewares/auth');

router.get('/productos', productoController.index);
router.post('/productos', requireAuth, requireRole(['ADMIN']), productoController.store);

router.get('/productos/:ID', productoController.show);
router.put('/productos/:ID', requireAuth, requireRole(['ADMIN']), productoController.update);
router.delete('/productos/:ID', requireAuth, requireRole(['ADMIN']), productoController.destroy);

module.exports = router;
