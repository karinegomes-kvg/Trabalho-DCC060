const express = require('express');
const router = express.Router();
const livroController = require('../controllers/livroController');
const { protegerRota, autorizar } = require('../middleware/authMiddleware');

router.get('/', livroController.listarLivros);
router.get('/pesquisar', livroController.pesquisarLivros); // <-- ADICIONE ESTA LINHA
router.get('/:id', livroController.buscarLivroPorId);
router.post('/', protegerRota, autorizar('Administrador'), livroController.criarLivro);
router.put('/:id', protegerRota, autorizar('Administrador'), livroController.atualizarLivro);
router.delete('/:id', protegerRota, autorizar('Administrador'), livroController.deletarLivro);

module.exports = router;