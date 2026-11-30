// ===== RENDERIZAÇÃO DO MENU DE TREINAMENTOS =====

const linkBos = 'https://forms.office.com/pages/responsepage.aspx?id=PK7qOeaHzkiKJsbGa6eA1gV77x91mqBLmOGwcxQgcg1UM1o5TDk5TVRNTzRUQ0xLRVUzMUUzQ1dVSyQlQCN0PWcu&route=shorturl';
const linkQuimicos = 'https://forms.office.com/Pages/ResponsePage.aspx?id=PK7qOeaHzkiKJsbGa6eA1o_55B86hohAt7OU0LY97N9UQjlUSzI0SjJKM1hNVUtMU1lUMEtEVkpaSSQlQCN0PWcu';
const linkInflamaveis = 'https://forms.office.com/pages/responsepage.aspx?id=PK7qOeaHzkiKJsbGa6eA1o_55B86hohAt7OU0LY97N9UNDE0S1VGQUxPRzA0MElXOTJBQVo3TU9YSiQlQCN0PWcu&route=shorturl';
const linkNR12 = 'https://forms.office.com/pages/responsepage.aspx?id=PK7qOeaHzkiKJsbGa6eA1o_55B86hohAt7OU0LY97N9UMTRBNlVJTDhZVVg0VjZVU1pKMjBKS1MzRiQlQCN0PWcu&route=shorturl';
const linkLOTO = 'https://forms.office.com/pages/responsepage.aspx?id=PK7qOeaHzkiKJsbGa6eA1o_55B86hohAt7OU0LY97N9UNVJBTEpYVUpJODIzRDBPWkFKUTFRQUFCNyQlQCN0PWcu&route=shorturl';
const linkApp = 'https://bit.ly/4eHnpDk';

const lista = document.getElementById('menu-treinamentos');
if (lista) {
  const menuLinks = `<ul class="links-colab" style="display: flex;">
    <li><a target="_blank" href="${linkBos}">BOS Tour</a></li>
    <li><a target="_blank" href="${linkQuimicos}">Quimícos</a></li>
    <li><a target="_blank" href="${linkInflamaveis}">Inflamáveis</a></li>
    <li><a target="_blank" href="${linkNR12}">NR-12</a></li>
    <li><a target="_blank" href="${linkLOTO}">LOTO</a></li>
  </ul>`;

  lista.insertAdjacentHTML('beforeend', menuLinks);
}

// ===== CONTROLE DE INICIALIZAÇÃO =====

document.addEventListener('DOMContentLoaded', async function () {
  const matricula = localStorage.getItem('matriculaColaborador');
  const nome = localStorage.getItem('nomeColaborador');

  if (matricula && nome) {
    // Se já está logado, valida se o dispositivo atual ainda é válido no banco
    const dispositivoValido = await mostrarConteudoProtegido();
    if (dispositivoValido) {
      atualizarInfoUsuario();
    }
  } else {
    esconderConteudoProtegido();
  }
});

// ===== FUNÇÕES DE AUTENTICAÇÃO E LOGIN =====

async function login() {
  const matriculaColab = document.getElementById('matricula')?.value.trim();

  if (!matriculaColab) {
    const msgErro = document.getElementById('mensagemErro');
    if (msgErro) msgErro.textContent = 'Por favor, insira sua matrícula.';
    return;
  }

  const colabsFilter = colaboradoresCSV.filter(colab => colab.matricula === matriculaColab);

  if (colabsFilter.length === 0) {
    const msgErro = document.getElementById('mensagemErro');
    if (msgErro) msgErro.textContent = 'Matrícula não encontrada. Tente novamente.';
    return;
  }

  const colab = colabsFilter[0];
  
  // Salva os dados do colaborador
  function definirNome(colab){
    const nome1 = colab.nome.split(" ")[0];
    let nome2 

    if(colab.nome.split(" ")[1].length <= 3){
      nome2 = colab.nome.split(" ")[2];
    }else{
      nome2 = colab.nome.split(" ")[1];
    }
    return `${nome1} ${nome2}`
  }



function buscarSaldo(matricula) {
    const todos = [...colaboradoresPDF];
    const colaborador = todos.find(c => c.matricula === matricula);

    return colaborador.saldoAtual
  }




const saldoBanco = buscarSaldo(colab.matricula);


  localStorage.removeItem('saldoBancoHoras');
  localStorage.setItem('saldoBancoHoras', saldoBanco)

  localStorage.removeItem('nomeColaborador');
  localStorage.setItem('nomeColaborador', definirNome(colab));

  localStorage.removeItem('matriculaColaborador');
  localStorage.setItem('matriculaColaborador', colab.matricula);

  // 🔥 AGORA SIM: Cadastra o dispositivo no Supabase apenas após o login ser validado
  const idDispositivo = await obterIdentificadorCelular();

  if (idDispositivo) {
    // Se o dispositivo foi registrado/validado com sucesso, vai para a página principal
    window.location.href = 'index.html';
  } else {
    // Se falhou (ex: erro no Supabase), limpa a sessão e avisa
    const msgErro = document.getElementById('mensagemErro');
    if (msgErro) msgErro.textContent = 'Erro ao registrar dispositivo. Tente novamente.';
    
  }
}

function logout() {
  localStorage.removeItem('nomeColaborador');
  localStorage.removeItem('matriculaColaborador');
  localStorage.removeItem('identificador_dispositivo');
  localStorage.removeItem('saldoBancoHoras');
  window.location.href = 'index.html';
}

function isLogado() {
  return localStorage.getItem('nomeColaborador') !== null &&
         localStorage.getItem('matriculaColaborador') !== null;
}

// ===== FUNÇÕES DE EXIBIÇÃO =====

async function mostrarConteudoProtegido() {
  const idDoCelular = await obterIdentificadorCelular();

  if (!idDoCelular) {
    esconderConteudoProtegido();
    return false;
  }

  // Esconde o login
  const loginElem = document.getElementById('login');
  if (loginElem) {
    loginElem.style.display = 'none';
    loginElem.classList.add('hidden');
  }

  // Mostra o chat
  const chatWindow = document.getElementById('chat-window');
  if (chatWindow) chatWindow.classList.remove('hidden');

  // ✅ INICIALIZA O CHATBOT APÓS O CHAT ESTAR VISÍVEL
  if (typeof Chatbot !== 'undefined' && Chatbot.init) {
    Chatbot.init();
  }

  return true;
}

function esconderConteudoProtegido() {
  const loginElem = document.getElementById('login');
  if (loginElem) loginElem.style.display = 'flex';
  if (loginElem) loginElem.classList.remove('hidden');

  const chatWindow = document.getElementById('chat-window');
  if (chatWindow) chatWindow.classList.add('hidden');
}

function atualizarInfoUsuario() {
  const nomeSalvo = localStorage.getItem('nomeColaborador') || '';
  const partesNome = nomeSalvo.trim().split(' ');
  
  const primeiroNome = partesNome[0] || '';
  const sobrenome = partesNome.length > 1 ? ` ${partesNome[partesNome.length - 1]}` : '';
  const nomeExibicao = `${primeiroNome}${sobrenome}`;

  const matricula = localStorage.getItem('matriculaColaborador');
  const saldoBh = localStorage.getItem('saldoBancoHoras');

  const colabName = document.getElementById('userName');
  const colabMatricula = document.getElementById('userMatricula');
  const colabHoras = document.getElementById('saldoAtualBH');

  if (colabName) colabName.textContent = nomeExibicao || 'Nome do Colaborador';
  if (colabMatricula) colabMatricula.textContent = matricula || 'Matrícula do Colaborador';
  if (colabHoras) colabHoras.textContent = saldoBh || 'TERCEIRO'
}

// ===== GERENCIAMENTO E CONSULTA DE DISPOSITIVOS =====

function gerarIdentificadorDispositivo() {
  const colabMatricula = localStorage.getItem('matriculaColaborador') || 'anon';
  return 'colab-' + colabMatricula + '-' + Date.now();
}

/**
 * Realiza a consulta no Supabase para validar se o dispositivo está cadastrado
 */
async function validarDispositivoNoBanco(dispositivoId, colabID) {
  try {
    const { data, error } = await db
      .from('dispositivos') // ⚠️ Corrigido: estava 'colaboradores', mas o correto é a tabela 'dispositivos'
      .select('*')
      .eq('dispositivo_id', dispositivoId)
      .eq('user_id', colabID);

    if (error) {
      console.error("Erro ao consultar dispositivo no Supabase:", error.message);
      return false;
    }

    return data && data.length > 0;
  } catch (err) {
    console.error("Exceção ao verificar o dispositivo:", err);
    return false;
  }
}

/**
 * Obtém ou registra o identificador do celular, efetuando o cadastro ou a consulta no Supabase
 */
async function obterIdentificadorCelular() {
  localStorage.removeItem('identificador_dispositivo');
  const matricula = localStorage.getItem('matriculaColaborador') || '';
  const setor = localStorage.getItem('setorColaborador') || '';
  const nome = localStorage.getItem('nomeColaborador') || 'Colaborador';

  const colabID = `${matricula}${setor}`;
  const primeiroNome = nome.trim().split(' ')[0];
  const deviceName = `${primeiroNome}-${Date.now()}`;

  let dispositivoId = localStorage.getItem('identificador_dispositivo');

  if (!dispositivoId) {
    // 1. PRIMEIRO ACESSO: Gera o ID e realiza o registro no banco
    dispositivoId = gerarIdentificadorDispositivo();
    console.log("Primeiro acesso neste aparelho. Cadastrando no banco:", dispositivoId);

    try {
      const { data, error } = await db
        .from('dispositivos')
        .insert([
          {
            matricula: matricula,
            user_id: colabID,
            dispositivo_id: dispositivoId,
            nome_dispositivo: deviceName
          }
        ]);

      if (error) {
        console.error("Erro ao cadastrar dispositivo no Supabase:", error.message);
        return null;
      }

      localStorage.setItem('identificador_dispositivo', dispositivoId);
      console.log("Dispositivo cadastrado com sucesso!");
      return dispositivoId;

    } catch (err) {
      console.error("Exceção ao inserir no Supabase:", err);
      return null;
    }

  } else {
    // 2. DISPOSITIVO JÁ REGISTRADO NO NAVEGADOR: Valida no Supabase
    console.log("Validando dispositivo no banco de dados...");
    
    const ehValido = await validarDispositivoNoBanco(dispositivoId, colabID);

    if (ehValido) {
      console.log("Dispositivo autenticado com sucesso!");
      return dispositivoId;
    } else {
      console.warn("Dispositivo não encontrado no banco de dados. Encerrando sessão.");
      
      const msgErro = document.getElementById('mensagemErro');
      if (msgErro) {
        msgErro.textContent = 'Aparelho não reconhecido. Faça login novamente.';
      }

      logout();
      return null;
    }
  }
}