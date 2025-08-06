const db = require('../database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

//Cadastra um novo usuário no sistema.

exports.cadastrarUsuario = async (req, res) => {
  // 1. Obter os dados do corpo da requisição
  const { nome, email, senha, tipo } = req.body;

  // 2. Validar os dados de entrada
  if (!nome || !email || !senha || !tipo) {
    return res.status(400).json({ error: 'Todos os campos são obrigatórios: nome, email, senha, tipo.' });
  }
  if (!['Aluno', 'Professor', 'Administrador'].includes(tipo)) {
    return res.status(400).json({ error: 'O tipo de usuário deve ser Aluno, Professor ou Administrador.' });
  }

  try {
    // 3. Verificar se o email já existe no banco
    const emailExistente = await db.query('SELECT * FROM usuario WHERE email = $1', [email]);
    if (emailExistente.rows.length > 0) {
      return res.status(409).json({ error: 'Este email já está cadastrado.' });
    }

    // 4. Criptografar a senha antes de salvar
    const salt = await bcrypt.genSalt(10);
    const senhaCriptografada = await bcrypt.hash(senha, salt);

    // 5. Inserir o novo usuário no banco (sem passar o ID)
    const novoUsuario = await db.query(
      'INSERT INTO usuario (nome, email, senha, tipo) VALUES ($1, $2, $3, $4) RETURNING id, nome, email, tipo, data_cadastro',
      [nome, email, senhaCriptografada, tipo]
    );

    // 6. Enviar uma resposta de sucesso
    res.status(201).json({
      message: 'Usuário cadastrado com sucesso!',
      usuario: novoUsuario.rows[0]
    });

  } catch (error) {
    console.error("Erro ao cadastrar usuário:", error);
    res.status(500).json({ error: 'Ocorreu um erro no servidor ao tentar cadastrar o usuário.' });
  }
};


//Autentica um usuário e retorna um token JWT.

exports.loginUsuario = async (req, res) => {
  const { email, senha } = req.body;
  if (!email || !senha) {
    return res.status(400).json({ error: 'Email e senha são obrigatórios.' });
  }

  try {
    // Busca o usuário pelo email
    const resultado = await db.query('SELECT * FROM usuario WHERE email = $1', [email]);
    if (resultado.rows.length === 0) {
      return res.status(401).json({ error: 'Credenciais inválidas.' }); // Mensagem genérica
    }
    const usuario = resultado.rows[0];

    // Compara a senha enviada com a senha criptografada do banco
    const senhaCorreta = await bcrypt.compare(senha, usuario.senha);
    if (!senhaCorreta) {
      return res.status(401).json({ error: 'Credenciais inválidas.' }); // Mensagem genérica
    }

    // Se a senha estiver correta, gera o Token
    const payload = {
      id: usuario.id,
      nome: usuario.nome,
      tipo: usuario.tipo
    };
    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: '8h'
    });

    // Envia a resposta de sucesso com o token
    res.status(200).json({
      message: 'Login bem-sucedido!',
      token: token
    });

  } catch (error) {
    console.error("Erro no login:", error);
    res.status(500).json({ error: 'Ocorreu um erro interno no servidor.' });
  }
};

//Busca e retorna os dados completos do perfil do usuário logado.

exports.obterMeuPerfil = async (req, res) => {
  const idUsuarioLogado = req.usuario.id;

  try {
    // Vamos executar várias consultas em paralelo para mais eficiência
    const [infoResult, historicoResult, multasResult] = await Promise.all([
      // Query 1: Busca as informações básicas do usuário
      db.query('SELECT id, nome, email, tipo FROM usuario WHERE id = $1', [idUsuarioLogado]),

      // Query 2: Busca o histórico de empréstimos, com o título do livro
      db.query(`
        SELECT l.titulo, e.data_emprestimo, e.data_prevista_devolucao, e.data_devolucao
        FROM emprestimo e
        JOIN exemplar ex ON e.id_exemplar = ex.id
        JOIN livro l ON ex.id_livro = l.id
        WHERE e.id_usuario = $1
        ORDER BY e.data_emprestimo DESC
      `, [idUsuarioLogado]),

      // Query 3: Busca as multas pendentes e o valor total
      db.query(`
        SELECT m.valor, l.titulo AS livro_titulo
        FROM multa m
        JOIN vencimento v ON m.id_vencimento = v.id
        JOIN emprestimo e ON v.id_emprestimo = e.id
        JOIN exemplar ex ON e.id_exemplar = ex.id
        JOIN livro l ON ex.id_livro = l.id
        WHERE e.id_usuario = $1 AND m.status_pagamento = 'Pendente'
      `, [idUsuarioLogado])
    ]);

    // Verifica se o usuário foi encontrado
    if (infoResult.rows.length === 0) {
      return res.status(404).json({ error: 'Usuário não encontrado.' });
    }

    const infoUsuario = infoResult.rows[0];
    const historicoEmprestimos = historicoResult.rows;
    const multasPendentes = multasResult.rows;

    // Calcula o valor total das multas pendentes
    const totalMultas = multasPendentes.reduce((acc, multa) => acc + parseFloat(multa.valor), 0);

    // Monta o objeto de resposta final
    const perfilCompleto = {
      info: infoUsuario,
      historicoEmprestimos: historicoEmprestimos,
      multas: {
        pendentes: multasPendentes,
        total: totalMultas.toFixed(2) // Formata para duas casas decimais
      }
    };

    res.status(200).json(perfilCompleto);

  } catch (error) {
    console.error("Erro ao obter perfil do usuário:", error);
    res.status(500).json({ error: 'Ocorreu um erro ao buscar os dados do perfil.' });
  }
};