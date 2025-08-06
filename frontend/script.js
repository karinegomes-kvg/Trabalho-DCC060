/**
 * Decodifica um token JWT para extrair o payload (dados do usuário).
 * @param {string} token - O token JWT.
 * @returns {object|null} - O objeto com os dados do usuário ou nulo se o token for inválido.
 */
function decodificarToken(token) {
  try {
    const payloadBase64 = token.split('.')[1];
    const payloadDecodificado = atob(payloadBase64);
    return JSON.parse(payloadDecodificado);
  } catch (error) {
    console.error("Erro ao decodificar token:", error);
    return null;
  }
}

const token = localStorage.getItem('token');
if (!token) {
  alert('Você precisa estar logado para acessar esta página.');
  window.location.href = 'login.html';
}

const usuario = decodificarToken(token);
if (!usuario) {
  localStorage.removeItem('token');
  alert('Sessão inválida. Por favor, faça login novamente.');
  window.location.href = 'login.html';
}


/**
 * Mostra ou esconde elementos da página com base no tipo de usuário.
 * @param {string} tipo - O tipo do usuário (ex: 'Aluno', 'Administrador').
 */
function configurarUIPorTipo(tipo) {
  const elementosAdmin = document.querySelectorAll('.admin-only');
  if (tipo === 'Administrador') {
    elementosAdmin.forEach(el => el.style.display = 'block');
  }
}

const API_URL = 'http://localhost:3001/api';

const tabelaLivrosBody = document.querySelector('#tabela-livros tbody');
const tabelaAutoresBody = document.querySelector('#tabela-autores tbody');
const formPesquisa = document.getElementById('form-pesquisa');

/**
 * Função genérica para buscar dados de qualquer endpoint.
 */
async function carregarDados(endpoint) {
  const response = await fetch(`${API_URL}/${endpoint}`);
  if (!response.ok) throw new Error(`Erro ao buscar ${endpoint}`);
  return response.json();
}

/**
 * Preenche a tabela de livros com os dados recebidos.
 * @param {Array} livros - A lista de livros a ser exibida.
 */
function popularTabelaLivros(livros) {
  tabelaLivrosBody.innerHTML = '';
  livros.forEach(livro => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${livro.id}</td>
      <td>${livro.titulo}</td>
      <td>${livro.genero || 'N/A'}</td>
      <td>${livro.editora || 'N/A'}</td>
      <td>${livro.isbn}</td>
    `;
    tabelaLivrosBody.appendChild(tr);
  });
}

/**
 * Preenche a tabela de autores com os dados recebidos.
 * @param {Array} autores - A lista de autores a ser exibida.
 */
function popularTabelaLivros(livros) {
  tabelaLivrosBody.innerHTML = '';
  livros.forEach(livro => {
    const tr = document.createElement('tr');
    // --- LINHA MODIFICADA ---
    tr.innerHTML = `
      <td>${livro.id}</td>
      <td><a href="detalhes-livro.html?id=${livro.id}">${livro.titulo}</a></td> 
      <td>${livro.genero || 'N/A'}</td>
      <td>${livro.editora || 'N/A'}</td>
      <td>${livro.isbn}</td>
    `;
    tabelaLivrosBody.appendChild(tr);
  });
}


formPesquisa.addEventListener('submit', async (event) => {
    event.preventDefault();

    const termo = document.getElementById('termo-pesquisa').value;
    const tipo = document.getElementById('tipo-pesquisa').value;

    if (!termo) {
        carregarDados('livros').then(popularTabelaLivros);
        return;
    }

    try {
        const urlPesquisa = `${API_URL}/livros/pesquisar?tipo=${tipo}&termo=${encodeURIComponent(termo)}`;
        const response = await fetch(urlPesquisa);
        if (!response.ok) {
            throw new Error('Erro ao realizar a pesquisa.');
        }
        const livrosEncontrados = await response.json();
        popularTabelaLivros(livrosEncontrados);
    } catch (error) {
        console.error(error);
        alert(error.message);
    }
});


async function inicializarPaginaPrincipal() {
  try {
    // Carrega a lista de livros assim que a página abre.
    const livros = await carregarDados('livros');
    popularTabelaLivros(livros);
    // Se a tabela de autores ainda existir na página, podemos carregá-los também.
    if(tabelaAutoresBody){
        const autores = await carregarDados('autores');
        popularTabelaAutores(autores);
    }
  } catch (error) {
    console.error("Erro ao inicializar página:", error);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  configurarUIPorTipo(usuario.tipo);
  inicializarPaginaPrincipal();
});