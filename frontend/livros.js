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
  window.location.href = 'login.html';
}

const usuario = decodificarToken(token);
if (!usuario || usuario.tipo !== 'Administrador') {
  alert('Acesso negado. Esta página é restrita para administradores.');
  window.location.href = 'index.html'; // Redireciona para a página principal
}

const API_URL = 'http://localhost:3001/api';
const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${token}` // Usa o token para todas as requisições
};

const livroForm = document.getElementById('form-livro');
const selectGenero = document.getElementById('select-genero');
const selectEditora = document.getElementById('select-editora');


async function carregarDados(endpoint) {
  const response = await fetch(`${API_URL}/${endpoint}`);
  if (!response.ok) throw new Error(`Erro ao buscar ${endpoint}`);
  return response.json();
}

function popularSelect(element, items, propValue, propText) {
  element.innerHTML = '<option value="" disabled selected>Selecione uma opção...</option>';
  items.forEach(item => {
    const option = document.createElement('option');
    option.value = item[propValue];
    option.textContent = item[propText];
    element.appendChild(option);
  });
}


livroForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const dados = {
    titulo: document.getElementById('titulo').value,
    ano_publicacao: document.getElementById('ano_publicacao').value || null, // Envia nulo se vazio
    isbn: document.getElementById('isbn').value,
    id_genero: selectGenero.value,
    id_editora: selectEditora.value
  };

  try {
    const response = await fetch(`${API_URL}/livros`, { method: 'POST', headers, body: JSON.stringify(dados) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Erro ao criar livro');
    
    alert('Livro criado com sucesso!');
    livroForm.reset();
    
  } catch (error) {
    alert(error.message);
  }
});
async function inicializarPaginaGestaoLivros() {
  try {
    const [generos, editoras] = await Promise.all([
      carregarDados('genero'),
      carregarDados('editora')
    ]);
    popularSelect(selectGenero, generos, 'id', 'nome');
    popularSelect(selectEditora, editoras, 'id', 'nome_fantasia');
  } catch (error) {
    console.error("Erro ao inicializar a página de gestão de livros:", error);
    alert('Não foi possível carregar os dados para os menus de seleção.');
  }
}

document.addEventListener('DOMContentLoaded', inicializarPaginaGestaoLivros);