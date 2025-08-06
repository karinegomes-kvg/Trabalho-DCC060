const express = require('express');
const router = express.Router();
const usuarioController = require('../controllers/usuarioController');

const { protegerRota } = require('../middleware/authMiddleware');

router.post('/cadastro', usuarioController.cadastrarUsuario);
router.post('/login', usuarioController.loginUsuario);
router.get('/meu-perfil', protegerRota, usuarioController.obterMeuPerfil);

module.exports = router;