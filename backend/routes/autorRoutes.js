const { protegerRota } = require('../middleware/authMiddleware');
const express = require('express');
const router = express.Router();
const autorController = require('../controllers/autorController');


router.get('/', autorController.listarAutores);
router.post('/', protegerRota, autorController.criarAutor); 
module.exports = router;