const express = require('express');
const router = express.Router();

// Controlador
const usuarioController = require('../controllers/usuarioController');
// Middleware de autenticación.
const { requireAuth, requireRole } = require('../middlewares/auth');

router.post('/login', usuarioController.login);

router.get('/usuarios', requireAuth, requireRole(['ADMIN']), usuarioController.index);
router.post('/usuarios', requireAuth, requireRole(['ADMIN']), usuarioController.store);

router.get('/usuarios/:ID', requireAuth, requireRole(['ADMIN']), usuarioController.show);
router.put('/usuarios/:ID', requireAuth, requireRole(['ADMIN']), usuarioController.update);
router.delete('/usuarios/:ID', requireAuth, requireRole(['ADMIN']), usuarioController.destroy);
router.patch('/usuarios/:ID/password', requireAuth, requireRole(['ADMIN']), usuarioController.resetPassword);

module.exports = router;
