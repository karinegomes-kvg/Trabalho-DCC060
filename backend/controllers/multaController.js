const db = require('../database');

//Lista todas as multas com status 'Pendente'.
exports.listarMultasPendentes = async (req, res) => {
  try {
    const query = `
  SELECT 
    m.id, m.valor, m.status_pagamento,
    u.nome AS usuario_nome,
    l.titulo AS livro_titulo
  FROM multa m
  LEFT JOIN vencimento v ON m.id_vencimento = v.id
  LEFT JOIN emprestimo e ON v.id_emprestimo = e.id
  LEFT JOIN usuario u ON e.id_usuario = u.id
  LEFT JOIN exemplar ex ON e.id_exemplar = ex.id
  LEFT JOIN livro l ON ex.id_livro = l.id
  WHERE m.status_pagamento = 'Pendente'
  ORDER BY u.nome, m.id;
`;
    const { rows } = await db.query(query);
    res.status(200).json(rows);
  } catch (error) {
    console.error("Erro ao listar multas pendentes:", error);
    res.status(500).json({ error: 'Ocorreu um erro no servidor.' });
  }
};

//Altera o status de uma multa para 'Paga'.
exports.pagarMulta = async (req, res) => {
  const { id } = req.params;
  try {
    const resultado = await db.query(
      "UPDATE multa SET status_pagamento = 'Paga' WHERE id = $1 RETURNING *",
      [id]
    );

    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Multa não encontrada.' });
    }

    res.status(200).json({ message: 'Multa marcada como paga com sucesso!', multa: resultado.rows[0] });
  } catch (error) {
    console.error("Erro ao pagar multa:", error);
    res.status(500).json({ error: 'Ocorreu um erro no servidor.' });
  }
};