const express = require('express');
const router = express.Router();
const multaController = require('../controllers/multaController');
const { protegerRota, autorizar } = require('../middleware/authMiddleware');

router.get('/pendentes', protegerRota, autorizar('Administrador'), multaController.listarMultasPendentes);
router.put('/:id/pagar', protegerRota, autorizar('Administrador'), multaController.pagarMulta);

module.exports = router;