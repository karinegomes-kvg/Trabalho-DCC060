const messageContainer = document.getElementById('message-container');

function showMessage(message, type) {
  messageContainer.textContent = message;
  messageContainer.className = type === 'success' ? 'success-message' : 'error-message';
  setTimeout(() => { messageContainer.className = ''; }, 4000);
}

document.addEventListener('DOMContentLoaded', async () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const livroId = params.get('id');

    if (!livroId) {
        document.body.innerHTML = '<h1>Erro: ID do livro não fornecido.</h1>';
        return;
    }

    const listaExemplares = document.getElementById('lista-exemplares');

    try {
        const response = await fetch(`http://localhost:3001/api/livros/${livroId}`);
        if (!response.ok) throw new Error('Livro não encontrado.');
        
        const livro = await response.json();

        document.getElementById('livro-titulo').textContent = livro.titulo;
        document.getElementById('livro-genero').textContent = livro.genero || 'Não informado';
        document.getElementById('livro-editora').textContent = livro.editora || 'Não informada';
        document.getElementById('livro-isbn').textContent = livro.isbn;
        const autoresTexto = livro.autores ? livro.autores.map(a => a.nome).join(', ') : 'Autor desconhecido';
        document.getElementById('livro-autores').textContent = autoresTexto;

        popularListaExemplares(livro.exemplares || []);

    } catch (error) {
        showMessage(error.message, 'error');
    }

    listaExemplares.addEventListener('click', async (event) => {
        if (event.target.classList.contains('btn-emprestar') && !event.target.disabled) {
            const botao = event.target;
            const exemplarId = botao.dataset.exemplarId;

            if (!confirm(`Você confirma o empréstimo do exemplar de código ${botao.dataset.codigoBarras}?`)) return;

            try {
                const response = await fetch('http://localhost:3001/api/emprestimos', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                    body: JSON.stringify({ id_exemplar: exemplarId })
                });
                const data = await response.json();
                if (!response.ok) throw new Error(data.error || 'Não foi possível processar o empréstimo.');
                
                showMessage(data.message, 'success');
                botao.textContent = 'Emprestado';
                botao.disabled = true;
                const statusSpan = botao.previousElementSibling;
                statusSpan.textContent = 'Emprestado';
                statusSpan.className = 'status-emprestado';

            } catch (error) {
                showMessage(`Erro: ${error.message}`, 'error');
            }
        }
    });
});

function popularListaExemplares(exemplares) {
    const listaExemplares = document.getElementById('lista-exemplares');
    listaExemplares.innerHTML = '';
    if (exemplares.length > 0) {
        exemplares.forEach(exemplar => {
            const li = document.createElement('li');
            const statusDisponivel = exemplar.status.toLowerCase() === 'disponível';
            const statusClass = statusDisponivel ? 'status-disponivel' : 'status-emprestado';
            
            // --- MUDANÇA PRINCIPAL AQUI ---
            // Adicionamos a class="btn-emprestar" ao botão
            li.innerHTML = `
                <span>Código: ${exemplar.codigo_barras}</span>
                <span class="${statusClass}">${exemplar.status}</span>
                <button 
                    class="btn-emprestar" 
                    data-exemplar-id="${exemplar.id}" 
                    data-codigo-barras="${exemplar.codigo_barras}"
                    ${!statusDisponivel ? 'disabled' : ''}
                >
                    ${statusDisponivel ? 'Emprestar' : 'Indisponível'}
                </button>
            `;
            listaExemplares.appendChild(li);
        });
    } else {
        listaExemplares.innerHTML = '<li>Nenhum exemplar cadastrado para este livro.</li>';
    }
}