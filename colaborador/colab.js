// ===== RENDERIZAÇÃO DO MENU DE TREINAMENTOS =====

const linkBos = 'https://forms.office.com/pages/responsepage.aspx?id=PK7qOeaHzkiKJsbGa6eA1gV77x91mqBLmOGwcxQgcg1UM1o5TDk5TVRNTzRUQ0xLRVUzMUUzQ1dVSyQlQCN0PWcu&route=shorturl';
const linkQuimicos = 'https://forms.office.com/Pages/ResponsePage.aspx?id=PK7qOeaHzkiKJsbGa6eA1o_55B86hohAt7OU0LY97N9UQjlUSzI0SjJKM1hNVUtMU1lUMEtEVkpaSSQlQCN0PWcu';
const linkInflamaveis = 'https://forms.office.com/pages/responsepage.aspx?id=PK7qOeaHzkiKJsbGa6eA1o_55B86hohAt7OU0LY97N9UNDE0S1VGQUxPRzA0MElXOTJBQVo3TU9YSiQlQCN0PWcu&route=shorturl';
const linkNR12 = 'https://forms.office.com/pages/responsepage.aspx?id=PK7qOeaHzkiKJsbGa6eA1o_55B86hohAt7OU0LY97N9UMTRBNlVJTDhZVVg0VjZVU1pKMjBKS1MzRiQlQCN0PWcu&route=shorturl';
const linkLOTO = 'https://forms.office.com/pages/responsepage.aspx?id=PK7qOeaHzkiKJsbGa6eA1o_55B86hohAt7OU0LY97N9UNVJBTEpYVUpJODIzRDBPWkFKUTFRQUFCNyQlQCN0PWcu&route=shorturl';
const linkApp = 'https://bit.ly/4eHnpDk';

// ✅ Envolvido em DOMContentLoaded
document.addEventListener('DOMContentLoaded', function () {
  const lista = document.getElementById('menu-treinamentos');
  if (!lista) return;

  const menuLinks = `<ul class="links-colab" style="display: flex;">
    <li><a target="_blank" href="${linkBos}">BOS Tour</a></li>
    <li><a target="_blank" href="${linkQuimicos}">Quimícos</a></li>
    <li><a target="_blank" href="${linkInflamaveis}">Inflamáveis</a></li>
    <li><a target="_blank" href="${linkNR12}">NR-12</a></li>
    <li><a target="_blank" href="${linkLOTO}">LOTO</a></li>
  </ul>`;

  lista.insertAdjacentHTML('beforeend', menuLinks);
});

// ===== CONTROLE DE INICIALIZAÇÃO =====

document.addEventListener('DOMContentLoaded', async function () {
  const matricula = localStorage.getItem('matriculaColaborador');
  const nome = localStorage.getItem('nomeColaborador');

  if (matricula && nome) {
    const dispositivoValido = await mostrarConteudoProtegido();
    if (dispositivoValido) {
      atualizarInfoUsuario();
      if (typeof buscarBancoHoras === 'function') {
        buscarBancoHoras();
      }
    }
  } else {
    esconderConteudoProtegido();
  }
});

// ===== FUNÇÕES DE AUTENTICAÇÃO E LOGIN =====

// ✅ Helper seguro (fora do login, reutilizável)
function definirNome(colab) {
  const partes = (colab.nome || '').trim().split(/\s+/);
  const nome1 = partes[0] || '';
  let nome2 = '';

  if (partes.length > 2 && partes[1].length <= 3) {
    nome2 = partes[2];
  } else if (partes.length > 1) {
    nome2 = partes[1];
  }

  return nome2 ? `${nome1} ${nome2}` : nome1;
}

// ✅ Etapa 1: valida matrícula e mostra o form de nome social
async function login() {
  const matriculaColab = document.getElementById('matricula')?.value.trim();
  const msgErro = document.getElementById('mensagemErro');

  if (!matriculaColab) {
    if (msgErro) msgErro.textContent = 'Por favor, insira sua matrícula.';
    return;
  }

  const colabsFilter = colaboradoresCSV.filter(colab => colab.matricula === matriculaColab);

  if (colabsFilter.length === 0) {
    if (msgErro) msgErro.textContent = 'Matrícula não encontrada. Tente novamente.';
    return;
  }

  const colab = colabsFilter[0];

  const setorDescricao = descreverCDC(colab.cdc).split(' - ')[0] || 'Indefinido';
  // Salva dados do colaborador (incluindo setor!)
  localStorage.setItem('nomeColaborador', definirNome(colab));
  localStorage.setItem('matriculaColaborador', colab.matricula);
  localStorage.setItem('setorColaborador', setorDescricao);
  
  

  // Troca o form de login pelo form de nome social
  const formLogin = document.getElementById('login-form');
  const formNome = document.getElementById('nome-social-form');
  if (formLogin) formLogin.style.display = 'none';
  if (formNome) {
    formNome.style.display = 'block';
    document.getElementById('nomeSocial')?.focus();
  }
}

// ✅ Etapa 2: chamada pelo botão "Salvar" do form de nome social
async function salvarNomeSocial() {
  const nomeSocialInput = document.getElementById('nomeSocial');
  const msgErro = document.getElementById('mensagemErro');
  const nomeSocial = nomeSocialInput?.value.trim();

  if (!nomeSocial) {
    if (msgErro) msgErro.textContent = 'Por favor, insira seu nome social.';
    return;
  }

  localStorage.setItem('nomeSocial', nomeSocial);

  // Agora sim cadastra/valida o dispositivo
  const idDispositivo = await obterIdentificadorCelular();

  if (!idDispositivo) {
    if (msgErro) msgErro.textContent = 'Erro ao registrar dispositivo. Tente novamente.';
    return;
  }

  window.location.href = 'index.html';
}

function logout() {
  localStorage.removeItem('nomeColaborador');
  localStorage.removeItem('matriculaColaborador');
  localStorage.removeItem('identificador_dispositivo');
  localStorage.removeItem('nomeSocial');
  localStorage.removeItem('cookiesAccepted');
  localStorage.removeItem('setorColaborador');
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

  const loginElem = document.getElementById('login');
  if (loginElem) {
    loginElem.style.display = 'none';
    loginElem.classList.add('hidden');
  }

  const chatWindow = document.getElementById('chat-window');
  if (chatWindow) chatWindow.classList.remove('hidden');

  if (typeof Chatbot !== 'undefined' && Chatbot.init) {
    Chatbot.init();
  }

  return true;
}

function esconderConteudoProtegido() {
  const loginElem = document.getElementById('login');
  if (loginElem) {
    loginElem.style.display = 'flex';
    loginElem.classList.remove('hidden');
  }

  const chatWindow = document.getElementById('chat-window');
  if (chatWindow) chatWindow.classList.add('hidden');
}

function atualizarInfoUsuario() {
  const nomeSalvo = localStorage.getItem('nomeColaborador') || '';
  const partesNome = nomeSalvo.trim().split(/\s+/);
  

  const primeiroNome = partesNome[0] || '';
  const sobrenome = partesNome.length > 1 ? ` ${partesNome[partesNome.length - 1]}` : '';
  const nomeExibicao = localStorage.getItem('nomeSocial')?.toUpperCase() || `${primeiroNome}${sobrenome}`;

  const matricula = localStorage.getItem('matriculaColaborador');

  const colabName = document.getElementById('userName');
  const colabMatricula = document.getElementById('userMatricula');

  const colabSetor = document.getElementById('userSetor');
  const setorColaborador = localStorage.getItem('setorColaborador') || 'Indefinido';



  if (colabName) colabName.textContent = nomeExibicao || 'Nome do Colaborador';
  if (colabMatricula) colabMatricula.textContent = matricula || 'Matrícula do Colaborador';
  if (colabSetor) colabSetor.textContent = setorColaborador || 'Setor do Colaborador';
}

// ===== GERENCIAMENTO E CONSULTA DE DISPOSITIVOS =====

function gerarIdentificadorDispositivo() {
  const colabMatricula = localStorage.getItem('matriculaColaborador') || 'anon';
  return 'colab-' + colabMatricula + '-' + Date.now();
}

async function validarDispositivoNoBanco(dispositivoId, colabID) {
  try {
    const { data, error } = await db
      .from('dispositivos')
      .select('*')
      .eq('dispositivo_id', dispositivoId)
      .eq('user_id', colabID);

    if (error) {
      console.error("Erro ao consultar dispositivo no Supabase:", error.message);
      return false;
    }

    return Array.isArray(data) && data.length > 0;
  } catch (err) {
    console.error("Exceção ao verificar o dispositivo:", err);
    return false;
  }
}

async function obterIdentificadorCelular() {
  // ✅ NÃO remove mais o identificador! Era o bug do recadastro.
  const matricula = localStorage.getItem('matriculaColaborador') || '';
  const setor = localStorage.getItem('setorColaborador') || '';
  const nome = localStorage.getItem('nomeColaborador') || 'Colaborador';

  const colabID = `${matricula}${setor}`;
  const primeiroNome = nome.trim().split(/\s+/)[0] || 'Colaborador';
  const deviceName = `${primeiroNome}-${Date.now()}`;

  let dispositivoId = localStorage.getItem('identificador_dispositivo');

  if (!dispositivoId) {
    // 1. PRIMEIRO ACESSO: gera e cadastra
    dispositivoId = gerarIdentificadorDispositivo();
    console.log("Primeiro acesso neste aparelho. Cadastrando no banco:", dispositivoId);

    try {
      const { error } = await db
        .from('dispositivos')
        .insert([{
          matricula,
          user_id: colabID,
          dispositivo_id: dispositivoId,
          nome_dispositivo: deviceName
        }]);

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
  }

  // 2. DISPOSITIVO JÁ REGISTRADO: valida no Supabase
  console.log("Validando dispositivo no banco de dados...");
  const ehValido = await validarDispositivoNoBanco(dispositivoId, colabID);

  if (ehValido) {
    console.log("Dispositivo autenticado com sucesso!");
    return dispositivoId;
  }

  console.warn("Dispositivo não encontrado no banco de dados. Encerrando sessão.");
  const msgErro = document.getElementById('mensagemErro');
  if (msgErro) msgErro.textContent = 'Aparelho não reconhecido. Faça login novamente.';
  logout();
  return null;
}