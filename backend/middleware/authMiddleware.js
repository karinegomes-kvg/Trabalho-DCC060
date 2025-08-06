const jwt = require('jsonwebtoken');

/**
 * Middleware de AUTENTICAÇÃO.
 * Verifica se o usuário enviou um token JWT válido.
 * Responde à pergunta: "Quem é você?".
 */
const protegerRota = (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];
      const decodificado = jwt.verify(token, process.env.JWT_SECRET);
      req.usuario = decodificado; // Anexa os dados do usuário (id, nome, tipo) na requisição
      next();
    } catch (error) {
      res.status(401).json({ error: 'Não autorizado, token falhou.' }); // 401 Unauthorized
    }
  }

  if (!token) {
    res.status(401).json({ error: 'Não autorizado, nenhum token enviado.' }); // 401 Unauthorized
  }
};

/**
 * Middleware de AUTORIZAÇÃO.
 * Verifica se o tipo do usuário logado tem permissão para acessar a rota.
 * Responde à pergunta: "Você tem permissão para fazer isso?".
 * @param {...string} tiposPermitidos - Lista de tipos de usuário permitidos (ex: 'Administrador', 'Professor').
 */
const autorizar = (...tiposPermitidos) => {
  return (req, res, next) => {
    // Primeiro, verifica se o usuário foi autenticado pelo middleware 'protegerRota'
    if (!req.usuario || !req.usuario.tipo) {
        return res.status(401).json({ error: 'Não autorizado.' });
    }

    // Verifica se o tipo do usuário está na lista de tipos permitidos
    if (!tiposPermitidos.includes(req.usuario.tipo)) {
      // 403 Forbidden - O usuário está autenticado, mas não tem permissão.
      return res.status(403).json({ error: 'Acesso negado. Você não tem permissão para realizar esta ação.' });
    }
    
    // Se tiver permissão, pode prosseguir
    next();
  };
};

module.exports = { protegerRota, autorizar }; 