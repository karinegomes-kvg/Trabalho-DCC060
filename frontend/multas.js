document.addEventListener('DOMContentLoaded', () => {

  function decodificarToken(token) { try { return JSON.parse(atob(token.split('.')[1])); } catch (e) { return null; } }
  
  const token = localStorage.getItem('token');
  if (!token) { window.location.href = 'login.html'; return; }
  
  const usuario = decodificarToken(token);
  if (!usuario || usuario.tipo !== 'Administrador') {
    alert('Acesso negado. Esta página é restrita para administradores.');
    window.location.href = 'index.html';
    return;
  }
  
  const API_URL = 'http://localhost:3001/api';
  const headers = { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` };
  const messageContainer = document.getElementById('message-container');
  const tabelaMultasBody = document.querySelector('#tabela-multas-pendentes tbody');

  function showMessage(message, type) {
    messageContainer.textContent = message;
    messageContainer.className = type === 'success' ? 'success-message' : 'error-message';
    setTimeout(() => { messageContainer.className = ''; }, 5000);
  }


  async function carregarMultasPendentes() {
    try {
      const response = await fetch(`${API_URL}/multas/pendentes`, { headers });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Erro ao buscar multas.');

      tabelaMultasBody.innerHTML = '';
      if (data.length === 0) {
          tabelaMultasBody.innerHTML = '<tr><td colspan="5" style="text-align:center;">Nenhuma multa pendente no momento.</td></tr>';
          return;
      }

      data.forEach(multa => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${multa.id}</td>
          <td>${multa.usuario_nome}</td>
          <td>${multa.livro_titulo}</td>
          <td>${parseFloat(multa.valor).toFixed(2)}</td>
          <td>
            <button class="btn-pagar" data-multa-id="${multa.id}">Marcar como Paga</button>
          </td>
        `;
        tabelaMultasBody.appendChild(tr);
      });
    } catch (error) {
      showMessage(error.message, 'error');
    }
  }

  tabelaMultasBody.addEventListener('click', async (event) => {
    if (event.target.classList.contains('btn-pagar')) {
      const botao = event.target;
      const multaId = botao.dataset.multaId;
      
      if (!confirm(`Confirmar o pagamento da multa ID ${multaId}?`)) return;

      try {
        const response = await fetch(`${API_URL}/multas/${multaId}/pagar`, {
          method: 'PUT',
          headers
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Erro ao processar pagamento.');
        
        showMessage(data.message, 'success');
        botao.closest('tr').remove(); 
        
        if(tabelaMultasBody.children.length === 0) {
            carregarMultasPendentes();
        }

      } catch (error) {
        showMessage(error.message, 'error');
      }
    }
  });

  carregarMultasPendentes();
});