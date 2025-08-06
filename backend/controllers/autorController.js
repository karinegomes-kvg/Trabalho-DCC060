const db = require('../database');

//Lista todos os autores cadastrados.  
exports.listarAutores = async (req, res) => {
  try {
    // Usamos 'autor' minúsculo para corresponder ao nome da tabela no banco, como descobrimos antes
    const resultado = await db.query('SELECT * FROM autor ORDER BY nome ASC');
    res.status(200).json(resultado.rows);
  } catch (error) {
    console.error("Erro ao listar autores:", error);
    res.status(500).json({ error: 'Ocorreu um erro no servidor.' });
  }
};

// Cria um novo autor.
exports.criarAutor = async (req, res) => {
  const { nome, nacionalidade, data_nascimento } = req.body;
  
  if(!nome || !nacionalidade) {
      return res.status(400).json({ error: 'Nome e nacionalidade são obrigatórios.'});
  }
  try {
    const { rows } = await db.query(
      'INSERT INTO autor (nome, nacionalidade, data_nascimento) VALUES ($1, $2, $3) RETURNING *',
      [nome, nacionalidade, data_nascimento]
    );
    res.status(201).json({ message: 'Autor criado com sucesso!', autor: rows[0] });
  } catch (error) {
    console.error("Erro ao criar autor:", error);
    res.status(500).json({ error: 'Ocorreu um erro ao criar o autor.' });
  }
};
