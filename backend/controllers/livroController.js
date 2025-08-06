const db = require('../database');

//Lista todos os livros, juntando informações de editora e gênero.
exports.listarLivros = async (req, res) => {
  try {
    const query = `
      SELECT 
        l.id, l.titulo, l.ano_publicacao, l.isbn,
        e.nome_fantasia AS editora,
        g.nome AS genero
      FROM livro l
      LEFT JOIN editora e ON l.id_editora = e.id
      LEFT JOIN genero g ON l.id_genero = g.id
      ORDER BY l.titulo;
    `;
    const { rows } = await db.query(query);
    res.status(200).json(rows);
  } catch (error) {
    console.error("Erro ao listar livros:", error);
    res.status(500).json({ error: 'Ocorreu um erro ao listar os livros.' });
  }
};

//Cria um novo livro no acervo.
exports.criarLivro = async (req, res) => {
  const { titulo, ano_publicacao, isbn, id_genero, id_editora } = req.body;
  if (!titulo || !isbn || !id_genero || !id_editora) {
    return res.status(400).json({ error: 'Título, ISBN, Gênero e Editora são obrigatórios.' });
  }

  try {
    const { rows } = await db.query(
      'INSERT INTO livro (titulo, ano_publicacao, isbn, id_genero, id_editora) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [titulo, ano_publicacao, isbn, id_genero, id_editora]
    );
    res.status(201).json({ message: 'Livro criado com sucesso!', livro: rows[0] });
  } catch (error) {
    console.error("Erro ao criar livro:", error);
    res.status(500).json({ error: 'Ocorreu um erro ao criar o livro.' });
  }
};

//Atualiza um livro existente.
exports.atualizarLivro = async (req, res) => {
  const { id } = req.params;
  const { titulo, ano_publicacao, isbn, id_genero, id_editora } = req.body;

  try {
    const { rows } = await db.query(
      'UPDATE livro SET titulo = $1, ano_publicacao = $2, isbn = $3, id_genero = $4, id_editora = $5 WHERE id = $6 RETURNING *',
      [titulo, ano_publicacao, isbn, id_genero, id_editora, id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Livro não encontrado.' });
    }
    res.status(200).json({ message: 'Livro atualizado com sucesso!', livro: rows[0] });
  } catch (error) {
    console.error("Erro ao atualizar livro:", error);
    res.status(500).json({ error: 'Ocorreu um erro ao atualizar o livro.' });
  }
};

//Deleta um livro do acervo.
exports.deletarLivro = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('DELETE FROM livro WHERE id = $1 RETURNING *', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Livro não encontrado.' });
    }
    res.status(200).json({ message: 'Livro deletado com sucesso!' });
  } catch (error) {
    if (error.code === '23503') {
      return res.status(400).json({ error: 'Não é possível deletar este livro, pois ele possui exemplares associados.' });
    }
    console.error("Erro ao deletar livro:", error);
    res.status(500).json({ error: 'Ocorreu um erro ao deletar o livro.' });
  }
};
//Pesquisa livros por título, autor ou gênero.
exports.pesquisarLivros = async (req, res) => {
  // 1. Pega os parâmetros da URL (ex: /pesquisar?tipo=titulo&termo=Senhor)
  const { tipo, termo } = req.query;

  if (!termo) {
    // Se nenhum termo de busca for fornecido, podemos retornar todos os livros ou uma lista vazia.
    // Vamos chamar a função já existente 'listarLivros'.
    return exports.listarLivros(req, res);
  }

  // 2. Prepara a base da nossa consulta SQL com todos os JOINs necessários
  let query = `
    SELECT 
      l.id, l.titulo, l.ano_publicacao, l.isbn,
      e.nome_fantasia AS editora,
      g.nome AS genero
    FROM livro l
    LEFT JOIN editora e ON l.id_editora = e.id
    LEFT JOIN genero g ON l.id_genero = g.id
    LEFT JOIN escreve es ON l.id = es.id_livro
    LEFT JOIN autor a ON es.id_autor = a.id
  `;

  const params = [`%${termo}%`];

  // 3. Adiciona a condição WHERE dinamicamente com base no 'tipo' da busca
  if (tipo === 'titulo') {
    query += ' WHERE l.titulo ILIKE $1';
  } else if (tipo === 'autor') {
    // Busca em todos os autores de um livro
    query += ' WHERE a.nome ILIKE $1';
  } else if (tipo === 'genero') {
    query += ' WHERE g.nome ILIKE $1';
  } else {
    // Se nenhum tipo for especificado, busca em todos os campos
    query += ' WHERE l.titulo ILIKE $1 OR a.nome ILIKE $1 OR g.nome ILIKE $1';
  }
  
  // Agrupa os resultados para evitar livros duplicados se um livro tiver múltiplos autores
  query += ' GROUP BY l.id, e.nome_fantasia, g.nome ORDER BY l.titulo;';

  try {
    const { rows } = await db.query(query, params);
    res.status(200).json(rows);
  } catch (error) {
    console.error("Erro ao pesquisar livros:", error);
    res.status(500).json({ error: 'Ocorreu um erro ao pesquisar os livros.' });
  }
};
//Busca um livro por seu ID e retorna seus detalhes completos,
//incluindo autores e a lista de exemplares.
exports.buscarLivroPorId = async (req, res) => {
  const { id } = req.params;
  try {
    const query = `
      SELECT
        l.id,
        l.titulo,
        l.ano_publicacao,
        l.isbn,
        g.nome AS genero,
        e.nome_fantasia AS editora,
        (
          SELECT json_agg(json_build_object('id', a.id, 'nome', a.nome))
          FROM autor a
          JOIN escreve es ON a.id = es.id_autor
          WHERE es.id_livro = l.id
        ) AS autores,
        (
          SELECT json_agg(json_build_object('id', ex.id, 'codigo_barras', ex.codigo_barras, 'status', ex.status))
          FROM exemplar ex
          WHERE ex.id_livro = l.id
        ) AS exemplares
      FROM livro l
      LEFT JOIN genero g ON l.id_genero = g.id
      LEFT JOIN editora e ON l.id_editora = e.id
      WHERE l.id = $1
      GROUP BY l.id, g.nome, e.nome_fantasia;
    `;

    const { rows } = await db.query(query, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Livro não encontrado.' });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    console.error(`Erro ao buscar livro com ID ${id}:`, error);
    res.status(500).json({ error: 'Ocorreu um erro ao buscar os detalhes do livro.' });
  }
};