require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Importação das rotas
const autorRoutes = require('./routes/autorRoutes');
const usuarioRoutes = require('./routes/usuarioRoutes');
const livroRoutes = require('./routes/livroRoutes');
const generoRoutes = require('./routes/generoRoutes');
const editoraRoutes = require('./routes/editoraRoutes');
const emprestimoRoutes = require('./routes/emprestimoRoutes'); 

const app = express();
const PORTA = 3001;

// Middlewares
app.use(cors());
app.use(express.json());

// Rotas da API
app.use('/api/autores', autorRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/livros', livroRoutes);
app.use('/api/genero', generoRoutes);
app.use('/api/editora', editoraRoutes);
app.use('/api/emprestimos', emprestimoRoutes); 

app.listen(PORTA, () => {
  console.log(`Servidor rodando na porta http://localhost:${PORTA}`);
});

const multaRoutes = require('./routes/multaRoutes');
app.use('/api/multas', multaRoutes);