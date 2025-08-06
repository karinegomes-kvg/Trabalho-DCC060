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
  const tabelaEmprestimosBody = document.querySelector('#tabela-emprestimos-ativos tbody');

  function showMessage(message, type) {
    messageContainer.textContent = message;
    messageContainer.className = type === 'success' ? 'success-message' : 'error-message';
    setTimeout(() => { messageContainer.className = ''; }, 5000); // Mensagem some após 5 segundos
  }

  async function carregarEmprestimosAtivos() {
    try {
      const response = await fetch(`${API_URL}/emprestimos/ativos`, { headers });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Erro ao buscar empréstimos.');

      tabelaEmprestimosBody.innerHTML = ''; // Limpa a tabela
      data.forEach(emprestimo => {
        const tr = document.createElement('tr');
        const dataPrevista = new Date(emprestimo.data_prevista_devolucao).toLocaleDateString('pt-BR');
        tr.innerHTML = `
          <td>${emprestimo.id}</td>
          <td>${emprestimo.livro_titulo}</td>
          <td>${emprestimo.usuario_nome}</td>
          <td>${dataPrevista}</td>
          <td>
            <button class="btn-devolver" data-emprestimo-id="${emprestimo.id}">Devolver</button>
          </td>
        `;
        tabelaEmprestimosBody.appendChild(tr);
      });
    } catch (error) {
      showMessage(error.message, 'error');
    }
  }

  tabelaEmprestimosBody.addEventListener('click', async (event) => {
    if (event.target.classList.contains('btn-devolver')) {
      const botao = event.target;
      const emprestimoId = botao.dataset.emprestimoId;
      
      if (!confirm(`Confirmar a devolução do empréstimo ID ${emprestimoId}?`)) return;

      try {
        const response = await fetch(`${API_URL}/emprestimos/${emprestimoId}/devolver`, {
          method: 'PUT',
          headers
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Erro ao processar devolução.');
        
        showMessage(data.message, 'success');
        botao.closest('tr').remove();

      } catch (error) {
        showMessage(error.message, 'error');
      }
    }
  });

  carregarEmprestimosAtivos();
});