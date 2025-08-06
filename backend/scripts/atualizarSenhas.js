const db = require('../database'); 
const bcrypt = require('bcryptjs'); 

async function atualizarSenhas() {
  console.log("Iniciando script de atualização de senhas...");
  const client = await db.pool.connect();

  try {
    // 1. Encontra todos os usuários cuja senha NÃO parece ser um hash do bcrypt.
    console.log("Buscando usuários com senhas em texto puro...");
    const usersResult = await client.query("SELECT id, senha FROM usuario WHERE senha NOT LIKE '$2b$%' AND senha NOT LIKE '$2a$%' AND senha NOT LIKE '$2y$%'");
    
    const usuariosParaAtualizar = usersResult.rows;

    if (usuariosParaAtualizar.length === 0) {
      console.log("Nenhuma senha para atualizar. Todas já parecem estar criptografadas.");
      return;
    }

    console.log(`Encontrado(s) ${usuariosParaAtualizar.length} usuário(s) para atualizar.`);

    // 2. Itera sobre cada usuário encontrado e atualiza sua senha
    for (const usuario of usuariosParaAtualizar) {
      const senhaTextoPuro = usuario.senha;
      const idUsuario = usuario.id;

      console.log(`Criptografando senha para o usuário ID: ${idUsuario}...`);

      const salt = await bcrypt.genSalt(10);
      const senhaCriptografada = await bcrypt.hash(senhaTextoPuro, salt);

      // 3. Salva a nova senha criptografada no banco de dados
      await client.query('UPDATE usuario SET senha = $1 WHERE id = $2', [senhaCriptografada, idUsuario]);
      
      console.log(`Senha do usuário ID: ${idUsuario} atualizada com sucesso!`);
    }

    console.log("\nAtualização de senhas concluída com sucesso!");

  } catch (error) {
    console.error("Ocorreu um erro durante o script:", error);
  } finally {
    // 4. Garante que a conexão com o banco seja fechada
    await client.release();
    console.log("Conexão com o banco de dados fechada.");
  }
}

atualizarSenhas();