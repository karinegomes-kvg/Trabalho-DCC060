const express = require('express');
const router = express.Router();
const emprestimoController = require('../controllers/emprestimoController');
const { protegerRota, autorizar } = require('../middleware/authMiddleware');

router.post('/', protegerRota, emprestimoController.criarEmprestimo);
router.get('/ativos', protegerRota, autorizar('Administrador'), emprestimoController.listarEmprestimosAtivos);
router.put('/:id/devolver', protegerRota, autorizar('Administrador'), emprestimoController.registrarDevolucao);

module.exports = router;