const db = require('../database');

//Cria um novo empréstimo, validando todas as regras de negócio.

exports.criarEmprestimo = async (req, res) => {
  const { id_exemplar } = req.body;
  const { id: id_usuario, tipo: tipo_usuario } = req.usuario;
  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    const exemplarResult = await client.query('SELECT * FROM exemplar WHERE id = $1', [id_exemplar]);
    if (exemplarResult.rows.length === 0) throw new Error('Exemplar não encontrado.');
    const exemplar = exemplarResult.rows[0];
    if (exemplar.status !== 'Disponível') throw new Error(`Este exemplar não está disponível. Status atual: ${exemplar.status}.`);

    const multaQuery = `
      SELECT m.id FROM multa m
      JOIN vencimento v ON m.id_vencimento = v.id
      JOIN emprestimo e ON v.id_emprestimo = e.id
      WHERE e.id_usuario = $1 AND m.status_pagamento = 'Pendente'
    `;
    const multasPendentes = await client.query(multaQuery, [id_usuario]);
    if (multasPendentes.rows.length > 0) throw new Error('Usuário possui multas pendentes e não pode realizar novos empréstimos.');

    const emprestimosAtivos = await client.query("SELECT COUNT(*) FROM emprestimo WHERE id_usuario = $1 AND data_devolucao IS NULL", [id_usuario]);
    const totalEmprestimos = parseInt(emprestimosAtivos.rows[0].count);
    const limite = tipo_usuario === 'Professor' ? 10 : 5;
    if (totalEmprestimos >= limite) throw new Error(`Limite de ${limite} empréstimos simultâneos atingido.`);

    const dataEmprestimo = new Date();
    const dataPrevistaDevolucao = new Date();
    dataPrevistaDevolucao.setDate(dataEmprestimo.getDate() + 14);

    await client.query('INSERT INTO emprestimo (id_exemplar, id_usuario, data_emprestimo, data_prevista_devolucao) VALUES ($1, $2, $3, $4)', [id_exemplar, id_usuario, dataEmprestimo, dataPrevistaDevolucao]);
    await client.query("UPDATE exemplar SET status = 'Emprestado' WHERE id = $1", [id_exemplar]);

    await client.query('COMMIT');
    res.status(201).json({ message: 'Empréstimo realizado com sucesso!' });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error("Erro ao realizar empréstimo:", error);
    res.status(400).json({ error: error.message });
  } finally {
    client.release();
  }
};

//Lista todos os empréstimos que ainda não foram devolvidos.
exports.listarEmprestimosAtivos = async (req, res) => {
  try {
    const query = `
      SELECT 
        e.id, l.titulo AS livro_titulo, u.nome AS usuario_nome,
        e.data_emprestimo, e.data_prevista_devolucao
      FROM emprestimo e
      JOIN usuario u ON e.id_usuario = u.id
      JOIN exemplar ex ON e.id_exemplar = ex.id
      JOIN livro l ON ex.id_livro = l.id
      WHERE e.data_devolucao IS NULL
      ORDER BY e.data_prevista_devolucao ASC;
    `;
    const { rows } = await db.query(query);
    res.status(200).json(rows);
  } catch (error) {
    console.error("Erro ao listar empréstimos ativos:", error);
    res.status(500).json({ error: 'Ocorreu um erro no servidor.' });
  }
};

//Registra a devolução de um livro e calcula/cria a multa, se houver.
exports.registrarDevolucao = async (req, res) => {
  const { id: id_emprestimo } = req.params;
  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');

    const emprestimoResult = await client.query('SELECT * FROM emprestimo WHERE id = $1', [id_emprestimo]);
    if (emprestimoResult.rows.length === 0) throw new Error('Empréstimo não encontrado.');
    const emprestimo = emprestimoResult.rows[0];
    if (emprestimo.data_devolucao) throw new Error('Este livro já foi devolvido anteriormente.');

    const dataDevolucao = new Date();
    const dataPrevista = new Date(emprestimo.data_prevista_devolucao);

    await client.query('UPDATE emprestimo SET data_devolucao = $1 WHERE id = $2', [dataDevolucao, id_emprestimo]);
    await client.query("UPDATE exemplar SET status = 'Disponível' WHERE id = $1", [emprestimo.id_exemplar]);

    let mensagemMulta = '';
    if (dataDevolucao > dataPrevista) {
      const umDiaEmMs = 1000 * 60 * 60 * 24;
      const diasAtraso = Math.ceil((dataDevolucao - dataPrevista) / umDiaEmMs);
      const valorMulta = diasAtraso * 1.50;

      const vencimentoResult = await client.query('INSERT INTO vencimento (data_vencimento, total_dias_vencidos, id_emprestimo) VALUES ($1, $2, $3) RETURNING id', [dataPrevista, diasAtraso, id_emprestimo]);
      const idVencimento = vencimentoResult.rows[0].id;

      await client.query('INSERT INTO multa (valor, status_pagamento, id_vencimento) VALUES ($1, $2, $3)', [valorMulta, 'Pendente', idVencimento]);
      
      mensagemMulta = ` Multa de R$ ${valorMulta.toFixed(2)} gerada por ${diasAtraso} dia(s) de atraso.`;
    }

    await client.query('COMMIT');
    res.status(200).json({ message: `Devolução registrada com sucesso!${mensagemMulta}` });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error("Erro ao registrar devolução:", error);
    res.status(400).json({ error: error.message });
  } finally {
    client.release();
  }
};