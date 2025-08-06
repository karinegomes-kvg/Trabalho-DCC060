const API_URL = 'http://localhost:3001/api';
const formCadastro = document.getElementById('form-cadastro');
const messageContainer = document.getElementById('message-container');

function showMessage(message, type) {
  messageContainer.textContent = message;
  messageContainer.className = type === 'success' ? 'success-message' : 'error-message';
}

formCadastro.addEventListener('submit', async (event) => {
  event.preventDefault();
  messageContainer.className = '';

  const nome = document.getElementById('nome').value;
  const email = document.getElementById('email').value;
  const senha = document.getElementById('senha').value;
  const confirmacaoSenha = document.getElementById('confirmacao-senha').value;
  const tipo = document.getElementById('tipo').value;

  if (senha !== confirmacaoSenha) {
    showMessage('As senhas não coincidem!', 'error');
    return;
  }

  const dadosUsuario = { nome, email, senha, tipo };

  try {
    const response = await fetch(`${API_URL}/usuarios/cadastro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dadosUsuario),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Ocorreu um erro ao cadastrar.');

    showMessage('Usuário cadastrado com sucesso! Redirecionando para o login...', 'success');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 2000);

  } catch (error) {
    showMessage(error.message, 'error');
  }
});