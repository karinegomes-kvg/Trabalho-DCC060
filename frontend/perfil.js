document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('token');
  if (!token) {
    window.location.href = 'login.html';
    return;
  }

  try {
    const response = await fetch('http://localhost:3001/api/usuarios/meu-perfil', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.ok) {
      throw new Error('Não foi possível carregar os dados do perfil.');
    }

    const perfil = await response.json();

    document.getElementById('usuario-nome').textContent = perfil.info.nome;
    document.getElementById('usuario-email').textContent = perfil.info.email;
    document.getElementById('usuario-tipo').textContent = perfil.info.tipo;

    document.getElementById('multas-total').textContent = perfil.multas.total;
    const multasLista = document.getElementById('multas-lista');
    if (perfil.multas.pendentes.length > 0) {
      perfil.multas.pendentes.forEach(multa => {
        const li = document.createElement('li');
        li.textContent = `R$ ${multa.valor} - Referente ao livro "${multa.livro_titulo}"`;
        multasLista.appendChild(li);
      });
    } else {
      multasLista.innerHTML = '<li>Nenhuma multa pendente.</li>';
    }

    const historicoTabela = document.querySelector('#historico-emprestimos tbody');
    if(perfil.historicoEmprestimos.length > 0) {
        perfil.historicoEmprestimos.forEach(emp => {
            const tr = document.createElement('tr');
            const dataEmp = new Date(emp.data_emprestimo).toLocaleDateString('pt-BR');
            const dataPrev = new Date(emp.data_prevista_devolucao).toLocaleDateString('pt-BR');
            const dataDev = emp.data_devolucao ? new Date(emp.data_devolucao).toLocaleDateString('pt-BR') : 'Ainda não devolvido';

            tr.innerHTML = `
                <td>${emp.titulo}</td>
                <td>${dataEmp}</td>
                <td>${dataPrev}</td>
                <td>${dataDev}</td>
            `;
            historicoTabela.appendChild(tr);
        });
    }

  } catch (error) {
    console.error('Erro:', error);
    alert(error.message);
  }
});