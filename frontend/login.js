
const API_URL = 'http://localhost:3001/api';

const formLogin = document.getElementById('form-login');
const messageContainer = document.getElementById('message-container');

/**
 * Mostra uma mensagem na tela para o usuário.
 * @param {string} message - A mensagem a ser exibida.
 * @param {string} type - O tipo da mensagem ('success' ou 'error').
 */
function showMessage(message, type) {
  messageContainer.textContent = message;
  messageContainer.className = type === 'success' ? 'success-message' : 'error-message';
}

formLogin.addEventListener('submit', async (event) => {
  event.preventDefault();
  
  messageContainer.className = '';
  messageContainer.textContent = '';

  const email = document.getElementById('email').value;
  const senha = document.getElementById('senha').value;

  try {
    const response = await fetch(`${API_URL}/usuarios/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, senha }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Erro ao fazer login.');
    }

    
    showMessage('Login realizado com sucesso! Redirecionando...', 'success');

    localStorage.setItem('token', data.token);

    setTimeout(() => {
      window.location.href = 'index.html';
    }, 1500); 

  } catch (error) {
    console.error('Erro no login:', error);
    showMessage(error.message, 'error');
  }
});