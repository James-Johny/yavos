// 1. Inicialização
const { createClient } = supabase;
const db = createClient(
  'https://vrzdgwzzqxdinnijydhg.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZyemRnd3p6cXhkaW5uaWp5ZGhnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYzMDE1OTAsImV4cCI6MjA5MTg3NzU5MH0.64kRIoCtJDtT8svA9lsXBCSHs_PQEcNRNTEe8EbVGmc'
);

// 2. Funções de Interface (Declaradas antes para garantir que existam)
function exibirConteudo() {
  console.log("Exibindo conteúdo protegido...");
  const loginContainer = document.getElementById('login-container');
  const conteudoProtegido = document.getElementById('conteudo-protegido');
  const loader = document.getElementById('loader');

  if (loginContainer) loginContainer.style.display = 'none';
  if (conteudoProtegido) conteudoProtegido.style.display = 'block';
  if (loader) loader.style.display = 'none';
}

async function logout() {
  await db.auth.signOut();
  window.location.reload();
}

// 3. Função de Login
async function login() {
  const emailInput = document.getElementById('email');
  const senhaInput = document.getElementById('senha');
  const erroTxt = document.getElementById('login-erro');

  if (!emailInput || !senhaInput) {
    console.error("Elementos de input não encontrados!");
    return;
  }

  const email = emailInput.value.trim();
  const password = senhaInput.value;

  console.log("Tentando login...");

  try {
    const { data, error } = await db.auth.signInWithPassword({
      email: email,
      password: password,
    });

    if (error) {
      erroTxt.style.display = 'block';
      erroTxt.innerText = "Acesso negado: " + error.message;
    } else if (data.user) {
      console.log("Sucesso!");
      exibirConteudo();
    }
  } catch (err) {
    console.error("Erro no processo de login:", err);
  }
}

// 4. Verificação ao carregar a página
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const { data: { session } } = await db.auth.getSession();

    if (session) {
      exibirConteudo();
    } else {
      const loader = document.getElementById('loader');
      const loginContainer = document.getElementById('login-container');
      if (loader) loader.style.display = 'none';
      if (loginContainer) loginContainer.style.display = 'flex';
    }
  } catch (e) {
    console.error("Erro ao verificar sessão:", e);
  }
});


let textoPDF = "";
let colaboradoresPDF = [];
let colaboradoresCSV = [];
let listaEPIs = [];
let chamadaEsmalte = [];
let chamadaRapidas = [];
let chamadaColoracao = [];



fetch("listanomes.csv")
  .then(response => response.text())
  .then(texto => {
    const linhas = texto.split("\n").map(l => l.trim()).filter(l => l);
    colaboradoresCSV = linhas.slice(3).map(linha => {
      const [matricula, nome, cdc, funcao] = linha.split(";").map(v => v.trim());
      return { matricula, nome, cdc, funcao };
    });
    console.log("Colaboradores CSV carregados:", (colaboradoresCSV))
  })
  .catch(err => {
    console.error("Erro ao carregar listanomes.csv:", err);
  });







fetch("bancodehoras.pdf")
  .then(res => res.arrayBuffer())
  .then(data => pdfjsLib.getDocument({ data }).promise)
  .then(pdf => {
    const total = pdf.numPages;
    const promises = [];
    for (let i = 1; i <= total; i++) {
      promises.push(
        pdf.getPage(i).then(page =>
          page.getTextContent().then(content =>
            content.items.map(item => item.str).join(" ")
          )
        )
      );
    }
    return Promise.all(promises);
  })

  .then(paginas => {
    version = paginas.join("\n");
    const regexVersion = /\s*(\d{2}\/\d{2}\/\d{4})/;
    const matchVersion = version.match(regexVersion);
    if (matchVersion) {
      const dataExtraida = matchVersion[1];
      document.getElementById("versao").textContent = `Última atualização: ${dataExtraida}`;
    } else {
      document.getElementById("versao").textContent = "Data de atualização não encontrada";
    }
  })





fetch("bancodehoras.pdf")
  .then(res => res.arrayBuffer())
  .then(data => pdfjsLib.getDocument({ data }).promise)
  .then(pdf => {
    const total = pdf.numPages;
    const promises = [];
    for (let i = 1; i <= total; i++) {
      promises.push(
        pdf.getPage(i).then(page =>
          page.getTextContent().then(content =>
            content.items.map(item => item.str).join(" ")
          )
        )
      );
    }
    return Promise.all(promises);
  })

  .then(paginas => {
    textoPDF = paginas.join("\n");

    // Extrai colaboradores
    const regexUnica = /(\d{7,}) - ([A-Z\sÇÃÕÂÊÁÉÍÓÚà-ú\-']+)\s+([-\d:]+)\s+([-\d:]+)\s+([-\d:]+)\s+([-\d:]+)|(\d{12,}) - ([A-Z\sÇÃÕÂÊÁÉÍÓÚà-ú\']+)/g;

    let match;
    let dadosSetor = { cdc: "Não Identificado", setor: "Não Identificado" };
    colaboradoresPDF = [];

    function formatarCDC(cdc) {
      if (cdc.startsWith("60006005000")) {
        return cdc.slice(11);
      }
      return cdc;
    }

    function formatarMatricula(matricula) {
      if (matricula.startsWith("6005") || matricula.startsWith("2009")) {
        return matricula.slice(4);
      }
      return matricula;
    }

    while ((match = regexUnica.exec(textoPDF)) !== null) {
      // 1. Identificação do Setor (Header do grupo no PDF)
      if (match[7]) {
        dadosSetor = {
          cdc: match[7].trim(),
          setor: match[8].trim()
        };
      }

      // 2. Identificação do Colaborador
      else if (match[1]) {
        const matriculaLimpa = formatarMatricula(match[1].trim());

        // BUSCA A FUNÇÃO NO CSV:
        // Procuramos no array colaboradoresCSV alguém que tenha a mesma matrícula
        const dadosNoCSV = colaboradoresCSV.find(c => formatarMatricula(c.matricula) === matriculaLimpa);

        const nomeCurto = match[2].trim().split(" ")[0]+" "+match[2].trim().split(" ").reverse()[0];
        colaboradoresPDF.push({
          cdc: formatarCDC(dadosSetor.cdc),
          setor: dadosSetor.setor,
          matricula: matriculaLimpa,
          nome: nomeCurto,
          // Se achar no CSV, usa a função de lá. Se não, usa um texto padrão.
          funcao: dadosNoCSV ? dadosNoCSV.funcao : "Função não encontrada",
          saldoAnterior: match[3].trim(),
          horasCredito: match[4].trim(),
          horasDebito: match[5].trim(),
          saldoAtual: match[6].trim()
        });
      }
    }

    console.log(colaboradoresPDF);

    document.getElementById("resultado").innerHTML = "<p>PDF carregado com sucesso. Digite uma matrícula para buscar.</p>";
  })
  .catch(err => {
    document.getElementById("resultado").innerHTML = `<p class="negativo">Erro ao carregar o PDF.</p>`;
    console.error(err);
  });



const menuCheckbox = document.getElementById('menuCheckbox');
const menuLinks = document.querySelectorAll('#menu a');

fetch("MOD.pdf")
.then(res => res.arrayBuffer())
.then(data => pdfjsLib.getDocument({ data }).promise)
.then(pdf => {
  const total = pdf.numPages;
  const promises = [];
  for (let i = 1; i <= total; i++) {
    promises.push(
      pdf.getPage(i).then(page => {
        return page.getTextContent();
      })
    );
  }
  return Promise.all(promises);
})

.then(paginas => {
  const textoMOD = paginas.map(content => content.items.map(item => item.str).join(" ")).join("\n");
console.log("Texto do MOD extraído:", textoMOD);
})

// Fecha menu ao clicar em uma opção
menuLinks.forEach(link => {
  link.addEventListener('click', () => {
    menuCheckbox.checked = false;
  });
});



function mostrarSecao(secaoId) {
  document.querySelectorAll(".secao").forEach(div => div.style.display = "none");
  document.getElementById(secaoId).style.display = "flex";
}


// Carrega CSV da chamada

fetch("esmalte.csv")
  .then(response => response.text())
  .then(texto => {
    const linhas = texto.split("\n").map(l => l.trim());
    chamadaEsmalte = linhas.slice(1).map(linha => {
      const colabs = linha.split(";");
      return colabs.map(c => c.trim());
    });
    console.log("Chamada de esmalte carregada:", chamadaEsmalte);
    const tabelaEsmalte = chamadaEsmalte.map(colabs => {
      return `<li><input type="checkbox" id="${colabs.map(c => c)}"><label for="${colabs.map(c => c)}"> ${colabs.map(c => c).join("")}</label></li>`;
    }).join("");
    document.getElementById("tabelaChamadaEsmalte").innerHTML += tabelaEsmalte;
  })

fetch("rapidas.csv")
  .then(response => response.text())
  .then(texto => {
    const linhas = texto.split("\n").map(l => l.trim());
    chamadaRapidas = linhas.slice(1).map(linha => {
      const colabs = linha.split(";");
      return colabs.map(c => c.trim());
    });
    console.log("Chamada de rápidas carregada:", chamadaRapidas);
    const tabelaRapidas = chamadaRapidas.map(colabs => {
      return `<li><input type="checkbox" id="${colabs.map(c => c)}"><label for="${colabs.map(c => c)}"> ${colabs.map(c => c).join("")}</label></li>`;
    }).join("");
    document.getElementById("tabelaChamadaRapidas").innerHTML += tabelaRapidas;
  })


fetch("coloracao.csv")
  .then(response => response.text())
  .then(texto => {
    const linhas = texto.split("\n").map(l => l.trim());
    chamadaColoracao = linhas.slice(1).map(linha => {
      const colabs = linha.split(";");
      return colabs.map(c => c.trim());
    });
    console.log("Chamada de coloração carregada:", chamadaColoracao);
    const tabelaColoracao = chamadaColoracao.map(colabs => {
      return `<li><input type="checkbox" id="${colabs.map(c => c)}"><label for="${colabs.map(c => c)}"> ${colabs.map(c => c).join("")}</label></li>`;
    }).join("");
    document.getElementById("tabelaChamadaColoracao").innerHTML += tabelaColoracao;
  })




// Carrega CSV de EPIs
fetch("listaepis.csv")
  .then(response => response.text())
  .then(texto => {
    const linhas = texto.split("\n").map(l => l.trim());
    listaEPIs = linhas.slice(1).map(linha => {
      const partes = linha.split(";");
      return { codigo: partes[0]?.trim(), descricao: partes[1]?.trim() };
    });
    console.log("EPIs carregados:", listaEPIs);
  });

function corHora(valor) {
  if (!valor || valor === "0:00") return "neutro";
  if (valor.startsWith("-")) return "negativo";
  return "positivo";
}
function corSaldo(valor) {
  if (!valor || valor === "0:00") return "#a0a0a0";
  if (valor.startsWith("-")) return "#fff19b";
  return "#a2d492";
}
function corDebito(valor) {
  if (!valor || valor === "0:00") return "neutro";
  return "negativo";
}

function descreverCDC(cdc) {

  let setor = ''
  switch (cdc) {
    case '76526': setor = 'ADM PESSOAL'
      break
    case '76521': setor = 'ALMOX. NÃO PRODUTIVO - SVY'
      break
    case '76512': setor = 'ALMOXARIFADO MP/EM - SVY'
      break
    case '76532': setor = 'APOIO E MOV. LINHAS-COSMET. - SVY'
      break
    case '76536': setor = 'CALDEIRA - SVY'
      break
    case '76506': setor = 'CONTROLADORIA - SVY'
      break
    case '76511': setor = 'CONTROLE DE QUALIDADE - SVY'
      break
    case '76507': setor = 'DIR. INDUSTRIAL - SVY'
      break
    case '76504': setor = 'DIRETORIA MANUFATURA'
      break
    case '76514': setor = 'ENGENHARIA - SVY'
      break
    case '76528': setor = 'ENGENHARIA DE PROCESSO - SVY'
      break
    case '76554': setor = 'ENTUFAMENTO/MONT.TAMPA ESM-SVY'
      break
    case '76587': setor = 'ENVASE AEROSÓIS - SVY'
      break
    case '76581': setor = 'ENVASE COLORAÇÃO - SVY'
      break
    case '76590': setor = 'ENVASE COLORACAO WELLA - SVY'
      break
    case '76582': setor = 'ENVASE ESMALTES - SVY'
      break
    case '76585': setor = 'ENVASE LINHAS RÁPIDAS - SVY'
      break
    case '76591': setor = 'ENVASE PROFESSIONAL WELLA - SNC'
      break
    case '76505': setor = 'EXCELENCIA OPERACIONAL'
      break
    case '76573': setor = 'FABRICAÇÃO ALCOOLICOS - SVY'
      break
    case '76571': setor = 'FABRICAÇÃO COLORAÇÃO - SVY'
      break
    case '76570': setor = 'FABRICACAO COLORACAO WELLA - SVY'
      break
    case '76574': setor = 'FABRICAÇÃO COSMÉTICOS - SVY'
      break
    case '76572': setor = 'FABRICAÇÃO ESMALTES - SVY'
      break
    case '76560': setor = 'GER. EMBALAGENS PLÁSTICAS - SVY'
      break
    case '76510': setor = 'GERÊNCIA COSMÉTICO - SVY'
      break
    case '76518': setor = 'GERÊNCIA DE UTILIDADES - SVY'
      break
    case '76509': setor = 'GERÊNCIA LOGÍSTICA - SVY'
      break
    case '76564': setor = 'INJEÇÃO TAMPAS - SVY'
      break
    case '76530': setor = 'INSPECAO DE QUALIDADE - SNC'
      break
    case '76565': setor = 'MANUT. INDUST. EMB PLÁSTICAS - SVY'
      break
    case '76520': setor = 'MANUT. INDUSTRIAL COSMÉTICO - SVY'
      break
    case '76592': setor = 'MANUTENCAO HAIR COLOR - SNC'
      break
    case '76537': setor = 'MANUTENÇÃO UTILIDADES - SVY'
      break
    case '76517': setor = 'MEIO AMBIENTE - SVY'
      break
    case '76540': setor = 'OPERACAO CUSTOMIZACAO - SNC'
      break
    case '76531': setor = 'PATIO DE INFLAMAVEIS - SNC'
      break
    case '76523': setor = 'PCP COSMÉTICO - SNC'
      break
    case '76524': setor = 'PESAGEM COSMÉTICOS - SVY'
      break
    case '76525': setor = 'PESAGEM SOPRO/INJEÇÃO - SVY'
      break
    case '76589': setor = 'PROJETOS ESTRATEGICOS SNC'
      break
    case '76515': setor = 'RECEBIMENTO FISCAL FABRIL'
      break
    case '76527': setor = 'RH - SEN CANEDO'
      break
    case '76538': setor = 'SEGURANÇA DO TRABALHO - SNC'
      break
    case '76563': setor = 'SERIGRAFIA FRASCOS - SVY'
      break
    case '76513': setor = 'SERVIÇOS ADMINISTRATIVOS - SVY'
      break
    case '76562': setor = 'SOPRO - SNC - SVY'
      break

    default:
      setor = 'INDEFINIDO'
  }
  return setor;
}

function sugerirEPIs(inputId = "epiInput", sugestoesId = "sugestoesEPI") {
  const input = document.getElementById(inputId);
  const sugestoesDiv = document.getElementById(sugestoesId);
  const qtd = document.getElementById("quantidade").value;
  const desc = document.getElementById("descricao").value || "TROCA/DESGASTE NATURAL";


  if (!input || !sugestoesDiv) return;

  const termo = input.value.toLowerCase().trim();
  sugestoesDiv.innerHTML = "";
  sugestoesDiv.style.display = "none";

  if (!termo || termo.length < 2) return;

  const encontrados = listaEPIs.filter(epi =>
    (epi.descricao || "").toLowerCase().includes(termo) ||
    (epi.codigo || "").toLowerCase().includes(termo)
  );

  if (encontrados.length === 0) return;

  sugestoesDiv.style.display = "block";

  encontrados.forEach(epi => {
    const btn = document.createElement("button");
    const qtdCode = `<input type="number" id="quantidade" onfocus="this.value='';" class="quantidade" placeholder="Quantidade"
                min="1" value="1">`;
    const descCode = `<select id="descricao" name="descricao" class="descricao">
                <option value="TROCA/DESGASTE NATURAL" class="desc">Troca/Desgaste Natural</option>
                <option value="NECESSIDADE" class="desc necessidade">Necessidade</option>
                <option value="PERDA" class="desc perda">Perda</option>
                <option value="USO COLETIVO" class="desc coletivo">Uso Coletivo</option>
            </select>`;


    btn.type = "button";
    btn.textContent = `${qtd} ${epi.codigo} - ${epi.descricao} #${desc}`;
    btn.onclick = () => {
      if (inputId === "epiInput") {
        adicionarItemEPI(epi);
      } else {
        const requisicaoId = inputId.replace("novoItem-", "");
        adicionarItemComValor(requisicaoId, `${qtd} ${epi.codigo} - ${epi.descricao} #${desc}`);
      }

      input.value = "";
      sugestoesDiv.innerHTML = "";
      sugestoesDiv.style.display = "none";
    };
    sugestoesDiv.appendChild(btn);
  });
}

function adicionarItemEPI(epi) {
  const lista = document.getElementById("itensRequisicao");
  const li = document.createElement("li");
  const qtd = document.getElementById("quantidade").value || "1";
  const desc = document.getElementById("descricao").value || "TROCA/DESGASTE";
  console.log(epi);

  switch (desc) {
    case "TROCA/DESGASTE":
      li.innerHTML = `<label class="new-item"><span class="item-quantidade">${qtd}</span> ${epi.codigo} - ${epi.descricao} <span class="desc">${desc}</span></label>`;
      break;
    case "PERDA":
      li.innerHTML = `<label class="new-item"><span class="item-quantidade">${qtd}</span> ${epi.codigo} - ${epi.descricao} <span class="desc perda">${desc}</span></label>`;
      break;
    case "NECESSIDADE":
      li.innerHTML = `<label class="new-item"><span class="item-quantidade">${qtd}</span> ${epi.codigo} - ${epi.descricao} <span class="desc necessidade">${desc}</span></label>`;
      break;
    case "USO COLETIVO":
      li.innerHTML = `<label class="new-item"><span class="item-quantidade">${qtd}</span> ${epi.codigo} - ${epi.descricao} <span class="desc coletivo">${desc}</span></label>`;
      break;
    default:
      li.innerHTML = `<label class="new-item"><span class="item-quantidade">${qtd}</span> ${epi.codigo} - ${epi.descricao} <span class="desc">${desc}</span></label>`;
  }
  lista.appendChild(li);
}

function criarRequisicao() {
  const entrada = document.getElementById("buscaRequisicao").value.trim().toLowerCase();
  const todos = [...colaboradoresCSV, ...colaboradoresPDF];
  let colaborador = null;
  let colaboradorManual = entrada.toUpperCase().split(",").map(item => item.trim());

  if (colaboradorManual.length === 2) {
    const [nome, matricula] = colaboradorManual;
    colaborador = { nome, matricula };
  } else {
    colaborador = todos.find(c => c.nome?.toLowerCase() === entrada?.toLowerCase());
  }


  if (!colaborador) {
    alert("Colaborador não encontrado.");
    return;
  }



  const titulo = `${colaborador.matricula} - ${colaborador.nome}`;
  const id = `req-${colaborador.matricula}`;
  const itens = Array.from(document.querySelectorAll("#itensRequisicao li")).map(li => li.outerHTML);
  const editar = `<button onclick="toggleEditor('${id}')">Editar</button>`;
  const apagar = `<button onclick="removerRequisicao('${id}')">Remover</button>`;



  const html = `
  <div id="${id}" class="tarefa">
    <h3>${titulo}</h3>
    <ul id="itens-${id}">
    ${itens.map(item => `<li><label>${item}</label></li>`).join("")}
    </ul>
    <p class="editar">${editar} ${apagar}</p>
    <div id="editor-${id}" style="display:none;">
      <input type="text" id="novoItem-${id}" placeholder="Adicionar novo item" oninput="sugerirEPIs('novoItem-${id}','sugestoes-${id}')">
      <div id="sugestoes-${id}" class="sugestoes" style="display:none;"></div>
      <button onclick="adicionarItem('${id}')">Adicionar</button>
      <ul id="remover-${id}">
        ${itens.map((item, index) => `
          <li>
            <label>${item}</label>
            <span class="spanButton" onclick="removerItem('${id}', ${index})">🗑️ Excluir</span>
          </li>
        `).join("")}
      </ul>
    </div>
    
    
  </div>
`;

  document.getElementById("listaRequisicoes").innerHTML += html;
  salvarRequisicaoLocal(id, titulo, itens);
  document.getElementById("itensRequisicao").innerHTML = "";
  document.getElementById("buscaRequisicao").value = "";
}

function buscarRequisicoes() {
  const entrada = document.getElementById("buscaRequisicao2").value.trim().toLowerCase();
  const resultadoDiv = document.getElementById("resultadoBusca");
  const pesquisaDiv = document.getElementById('pesquisaReq');
  const buscaDiv = document.getElementById('exibePesqReq');

  pesquisaDiv.style.display = "none";
  buscaDiv.style.display = "flex";

  resultadoDiv.innerHTML = "";
  const requisicoes = JSON.parse(localStorage.getItem("requisicoes") || "[]");
  const filtradas = requisicoes.filter(req => req.titulo.toLowerCase().includes(entrada));
  if (filtradas.length === 0) {
    resultadoDiv.innerHTML = `<p class="negativo" style="justify-items: left; font-size: 2.3rem;">Nenhuma requisição encontrada para <span style="color: var(--cor-neutro)">"${entrada}"</span>.</p>`;
    return;
  }
  filtradas.forEach(req => {
    const html = `<a href="#${req.id}" style="justify-content: left; text-decoration: none; display:block; margin-bottom:10px; margin-top: 10px; color: var(--purple1); font-size: 2.3rem;">${req.titulo}</a>`;
    resultadoDiv.innerHTML += html;
  });
}

function toggleEditor(id) {
  const editor = document.getElementById(`editor-${id}`);
  const btnEdt = document.getElementById(`btnEditar-${id}`);

  editor.style.display = editor.style.display === "none" ? "block" : "none";

  if (editor.style.display === "none") {
    btnEdt.innerText = "Editar";
    btnEdt.style.backgroundColor = "var(--primary)";
  }
  if (editor.style.display === "block") {
    btnEdt.innerText = "Salvar";
    btnEdt.style.backgroundColor = "var(--verde1)";
    btnEdt.blur();
  }
}

function removerItem(requisicaoId, index) {
  const listaVisual = document.getElementById(`itens-${requisicaoId}`);
  const listaRemover = document.getElementById(`remover-${requisicaoId}`);

  const itens = Array.from(listaVisual.querySelectorAll("li"));
  const itensRemover = Array.from(listaRemover.querySelectorAll("li"));

  if (itens[index]) itens[index].remove();
  if (itensRemover[index]) itensRemover[index].remove();

  const requisicoes = JSON.parse(localStorage.getItem("requisicoes") || "[]");
  const atualizadas = requisicoes.map(req => {
    if (req.id === requisicaoId) {
      req.itens.splice(index, 1);
    }
    return req;
  });

  localStorage.setItem("requisicoes", JSON.stringify(atualizadas));
}

function adicionarItemComValor(requisicaoId, valor) {
  const v = (valor || "").trim();
  if (!v) return;

  const listaVisual = document.getElementById(`itens-${requisicaoId}`);
  const listaRemover = document.getElementById(`remover-${requisicaoId}`);
  if (!listaVisual || !listaRemover) return;


  const requisicoes = JSON.parse(localStorage.getItem("requisicoes") || "[]");
  const atualizadas = requisicoes.map(req => {
    if (req.id === requisicaoId) {
      req.itens.push(v);
    }
    return req;
  });

  localStorage.setItem("requisicoes", JSON.stringify(atualizadas));
}

async function adicionarItem(reqId) {
  const input = document.getElementById(`novoItem-${reqId}`);
  const novoItem = input.value.trim();
  if (!novoItem) return;

  // Busca os itens atuais do banco
  const { data, error } = await db
    .from('requisicoes')
    .select('itens')
    .eq('id', reqId)
    .single();

  if (error) { console.error(error); return; }

  const itensAtualizados = [...data.itens, novoItem];

  // Atualiza no banco
  await db.from('requisicoes').update({ itens: itensAtualizados }).eq('id', reqId);

  // Atualiza o DOM (comportamento original)
  const ul = document.getElementById(`itens-${reqId}`);
  ul.insertAdjacentHTML('beforeend', `<li><label>${novoItem}</label></li>`);
  input.value = '';
}




function sugerirColaboradorUnificado(inputId, sugestaoId) {
  // Verificar se as variáveis existem
  if (typeof colaboradoresPDF === 'undefined' || typeof colaboradoresCSV === 'undefined') {
    console.error('Listas de colaboradores não carregadas');
    return;
  }

  const input = document.getElementById(inputId);
  const sugestoesDiv = document.getElementById(sugestaoId);

  if (!input || !sugestoesDiv) {
    console.error('Elementos não encontrados:', inputId, sugestaoId);
    return;
  }

  const termo = input.value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  sugestoesDiv.innerHTML = "";
  sugestoesDiv.style.display = "none";

  if (termo.length < 3) return;

  const encontradosPDF = colaboradoresPDF.filter(c => {
    const nome = c.nome?.normalize("NFD").replace(/[\u0300-\u036f]/g, "") || '';
    return nome.includes(termo) || c.matricula?.includes(termo) || false;
  });

  let encontrados = encontradosPDF;

  if (encontrados.length === 0) {
    encontrados = colaboradoresCSV.filter(c => {
      const nome = c.nome?.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "") || '';
      return nome.includes(termo) || c.matricula?.includes(termo) || c.funcao?.includes(termo) || false;
    });
  }

  if (encontrados.length === 0) return;

  sugestoesDiv.style.display = "block";
  encontrados.forEach(c => {
    const btn = document.createElement("button");
    btn.type = "button";


    const cdcDesc = c.cdc ? descreverCDC(c.cdc) : 'CDC não definido';

    btn.innerHTML = `${c.nome} - ${c.matricula || 'Sem matrícula'} <br> ${cdcDesc}`;

    btn.onclick = () => {
      input.value = c.nome || '';
      sugestoesDiv.innerHTML = "";
      sugestoesDiv.style.display = "none";
    };
    sugestoesDiv.appendChild(btn);
  });
}



function fecharDetalhesColaborador() {
  const detalhesDiv = document.getElementById("detalhesColaborador");
  detalhesDiv.style.display = "none";

}

function detalharColaborador(matricula) {
  const colaborador = colaboradoresPDF.find(c => c.matricula === matricula);
  const detalherDiv = document.getElementById("detalhesColaborador");
  detalherDiv.style.display = "block";
  if (!colaborador) return;

  detalherDiv.innerHTML = `
  <span  id="botaoFecharDetalhes" onclick="fecharDetalhesColaborador()"> &times;</span>
    <h3>Detalhes do Colaborador</h3>
    <p><strong style="color: var(--white2);">Nome:</strong> ${colaborador.nome}</p>
    <p><strong style="color: var(--white2);">Matrícula:</strong> ${colaborador.matricula}</p>
    <p><strong style="color: var(--white2);">Setor:</strong> ${descreverCDC(colaborador.cdc)}</p>
    <p><strong style="color: var(--white2);">Função:</strong> ${colaborador.funcao}</p>
  `;
}



function listarCDC() {
  const cdcInput = document.querySelector("#cdc input");
  const cdcValor = cdcInput.value.trim();
  const resultadoDiv = document.getElementById("resultadoCDC");
  resultadoDiv.innerHTML = "";
  if (!cdcValor) {
    resultadoDiv.innerHTML = `<p class="negativo">Por favor, insira um CDC para buscar.</p>`;
    return;
  }
  const colaboradoresFiltrados = colaboradoresPDF.filter(c => c.cdc === cdcValor);
  if (colaboradoresFiltrados.length === 0) {
    resultadoDiv.innerHTML = `<p class="negativo">Nenhum colaborador encontrado para o CDC ${cdcValor}.</p>`;
    return;
  }
  resultadoDiv.innerHTML = `
  <div class="container-scroll">
    <table class="tabela-cdc">
      <thead>
        <tr>
          <th>Matrícula</th>
          <th>Colaborador</th>
        </tr>
      </thead>
      <tbody>
        ${colaboradoresFiltrados.map(c => `
          <tr onclick="detalharColaborador('${c.matricula}')">
            <td>${c.matricula}</td>
            <td>${c.nome}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  </div>
`;
}

function buscarBancoHoras() {
  const entrada = document.getElementById("buscaColaborador").value.trim().toLowerCase();
  const resultadoDiv = document.getElementById("resultado");
  resultadoDiv.innerHTML = "";




  const todos = [...colaboradoresPDF];
  let colaborador = null;

  if (/^\d+$/.test(entrada)) {
    colaborador = todos.find(c => c.matricula.includes(entrada));
  } else {
    colaborador = todos.find(c => c.nome.toLowerCase() === entrada);
  }


  if (!colaborador) {
    resultadoDiv.innerHTML = `<p class="negativo">Colaborador não encontrado.</p>`;
    return;
  }


  resultadoDiv.innerHTML = `
    <table>
      <tr><td><strong>Colaborador:</strong></td> <td>${colaborador.nome}</td></tr>
      <tr><td><strong>Setor:</strong></td><td>${descreverCDC(colaborador.cdc) || "Local"}</td></tr>
      <tr><td><strong>Função:</strong></td> <td>${colaborador.funcao || "Cargo"}</td></tr>
      <tr><td><strong>Matrícula:</strong> </td> <td>${colaborador.matricula}</td></tr>
      <tr><td><strong>Saldo Anterior:</strong> </td> <td><span class="${corHora(colaborador.saldoAnterior)}">${colaborador.saldoAnterior}</span></td></tr>
      <tr><td><strong>Horas Crédito:</strong> </td> <td><span class="${corHora(colaborador.horasCredito)}">${colaborador.horasCredito}</span></td></tr>
      <tr><td><strong>Horas Débito:</strong> </td> <td><span class="${corDebito(colaborador.horasDebito)}">${colaborador.horasDebito}</span></td></tr>
      <tr class="${corHora(colaborador.saldoAtual)}" style="background-color: ${corSaldo(colaborador.saldoAtual)};"><td><strong>Saldo Atual:</strong> </td> <td><span class="${corHora(colaborador.saldoAtual)}">${colaborador.saldoAtual}</span></td></tr>
      </table>
  `;
}



// ─── Salvar requisição no banco ───────────────────────────────────────────────
async function salvarRequisicaoLocal(id, titulo, itens) {
  const { error } = await db
    .from('requisicoes')
    .insert({ id, titulo, itens });

  if (error) {
    console.error('Erro ao salvar requisição:', error.message);
    alert('Não foi possível salvar a requisição. Verifique a conexão.');
  }
}

// ─── Remover requisição do banco ──────────────────────────────────────────────
async function removerRequisicao(id) {
  const div = document.getElementById(id);

  if (div) {
    if (!confirm('Tem certeza que deseja remover esta requisição?')) return;
    div.remove();
  }

  const { error } = await db
    .from('requisicoes')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Erro ao remover requisição:', error.message);
  }
}

// ─── Pesquisar requisições (sem alteração, mantém comportamento original) ─────
function pesquisarRequisicoes() {
  const pesquisaDiv = document.getElementById('pesquisaReq');
  const exibirDiv = document.getElementById('exibePesqReq');

  exibirDiv.style.display = 'none';
  pesquisaDiv.style.display = 'flex';
}

// ─── Carregar requisições do banco ────────────────────────────────────────────
async function carregarRequisicoes() {
  console.log('Executando carregarRequisicoes()');

  const { data: requisicoes, error } = await db
    .from('requisicoes')
    .select('*')
    .order('criado_em', { ascending: true });

  if (error) {
    console.error('Erro ao carregar requisições:', error.message);
    return;
  }

  const container = document.getElementById('listaRequisicoes');

  requisicoes.forEach(req => {
    console.log('Renderizando:', req);

    // itens vem como array do JSONB — garante compatibilidade
    const itens = Array.isArray(req.itens) ? req.itens : JSON.parse(req.itens || '[]');
    const dataCriacao = req.criado_em.split('T')[0]; // Formata a data para YYYY-MM-DD
    const dataFormatada = dataCriacao.split('-').reverse().join('/'); // Converte para DD/MM/YYYY

    const html = `
      <div id="${req.id}" class="tarefa">
        <h3>${req.titulo} - <span class="data-criacao">${dataFormatada}</span></h3>
        <ul id="itens-${req.id}">
          ${itens.map(item => `<li><label>${item}</label></li>`).join('')}
        </ul>
        
        <div id="conteudo-protegido">
          <div id="editor-${req.id}" style="display:none;">
            <input class="adicionar" type="text" id="novoItem-${req.id}" placeholder="Adicionar novo item"
              oninput="sugerirEPIs('novoItem-${req.id}','sugestoes-${req.id}')">
            <div id="sugestoes-${req.id}" class="sugestoes" style="display:none;"></div>
            <button class="adicionar" onclick="adicionarItem('${req.id}')">Adicionar</button>
            <ul id="remover-${req.id}">
              ${itens.map((item, index) => `
                <li>
                  <label>${item}</label>
                  <span onclick="removerItem('${req.id}', ${index})" style="cursor: pointer; color: var(--cor-negativo);">🗑️ Remover</span>
                </li>
              `).join('')}
            </ul>
          </div>
          <div class="editar">
            <button style="background-color: var(--primary); color: var(--white1);" onclick="toggleEditor('${req.id}')" id="btnEditar-${req.id}">Editar</button>
            <button style="background-color: var(--danger); color: var(--white1);" onclick="removerRequisicao('${req.id}')">Remover</button>
          </div>
        </div>
      </div>`;

    container.insertAdjacentHTML('beforeend', html);
  });
}

// ==============  parte do QR Code/Código de barras e Câmera








const output = document.getElementById("output");
let html5QrCode;

/////////////////////////////////////////////////////////////////




const FORMATOS = {
  // ETIQUETA UD
  ETIQUETA_UD: {
    check: (partes) => partes.length === 6,
    formatar: (partes) => {
      const qtd = Number(partes[4].slice(1, -3)).toString();
      return `PALLET: ${partes[0].slice(-10)}\n` +
        `SKU: ${partes[1].slice(2)}\n` +
        `Lote: ${partes[2].slice(2)}\n` +
        `Validade: ${partes[3].slice(2)}\n` +
        `Qtd: ${qtd}\n` +
        `Ordem: ${partes[5].slice(7)}`;
    }
  },
  // ETIQUETA DE EMBARQUE
  ETIQUETA_EMBARQUE: {
    check: (partes) => partes.length === 4,
    formatar: (partes) => {
      const v = partes[1].slice(2, -2);
      const vf = v.replace(/(\d{4})(\d{2})/, "$2.$1")
      return `LOTE: ${partes[0].slice(2)}\n` +
        `VALIDADE: ${vf}\n` +
        `VOLUME: ${partes[2].slice(2)}\n` +
        `SKU: ${partes[3].slice(2)}`;
    }
  },
  // ETIQUETA DE IDENTIFICAÇÃO
  ETIQUETA_IDENTIFICACAO: {
    check: (partes) => partes.length === 5,
    formatar: (partes) => {
      const v = partes[3].slice(2);
      const vf = v.replace(/(\d{2})(\d{2})(\d{4})/, "$1.$2.$3")
      return `PALLET: ${Number(partes[0].slice(2))}\n` +
        `PRODUTO: ${partes[1].slice(2)}\n` +
        `LOTE SAP: ${partes[2].slice(2)}\n` +
        `VALIDADE: ${vf}\n` +
        `QUANTIDADE: ${Number(partes[4].slice(1, -3))}`;
    }
  },
  // ORDEM DE PRODUÇAO
  ORDEM_PRODUCAO: {
    check: (partes) => partes.length === 8,
    formatar: (partes) => {
      const val = partes[3].slice(2);
      const v = val.split("/");
      const vf = v[1] + "." + v[0];
      const di = partes[7].slice(2);
      const dif = di.replace(/(\d{4})(\d{2})(\d{2})/, "$3.$2.$1")
      return `SKU: ${partes[0].slice(-10)}\n` +
        `PRODUTO: ${partes[1].slice(2)}\n` +
        `LOTE: ${partes[2].slice(2)}\n` +
        `VALIDADE: ${vf}\n` +
        `UN: ${partes[4].slice(2)}\n` +
        `CX: ${partes[5].slice(2)}\n` +
        `QUANTIDADE/CAIXA: ${partes[6].slice(2)}\n` +
        `DATA DE IMPRESSÃO: ${dif}`;
    }
  },
  // ORDEM PRODUÇAO ESMALTE
  ORDEM_ESMALTE: {
    check: (partes) => partes.length === 10,
    formatar: (partes) => {
      const v = partes[3].slice(2);
      const va = v.split("/");
      const vf = va[1] + "." + va[0];
      const di = partes[8].slice(2);
      const dif = di.replace(/(\d{4})(\d{2})(\d{2})/, "$3.$2.$1")
      return `SKU: ${partes[0].slice(2)}\n` +
        `PRODUTO: ${partes[1].slice(2)}\n` +
        `LOTE: ${partes[2].slice(2)}\n` +
        `VALIDADE: ${vf}\n` +
        `UN: ${partes[4].slice(2)}\n` +
        `ZUI: ${partes[5].slice(2)}\n` +
        `CX: ${partes[6].slice(2)}\n` +
        `QTD/CAIXA: ${partes[7].slice(2)}\n` +
        `DATA DE IMPRESSÃO: ${dif}\n` +
        `DESCRIÇÃO: ${partes[9].slice(2)}\n`;
    }
  }
};
function processarDados(decodedText) {
  if (!decodedText.includes("]")) return "Código: " + decodedText;

  const partes = decodedText.split("]");

  // Procura no mapa qual formato satisfaz a condição (check)
  const formatoEncontrado = Object.values(FORMATOS).find(f => f.check(partes));

  if (formatoEncontrado) {
    try {
      return formatoEncontrado.formatar(partes);
    } catch (e) {
      return "Erro ao formatar padrão conhecido: " + e.message;
    }
  }

  return "Padrão desconhecido: " + decodedText;

}




/////////////////////////////////////////////////////////////////

async function iniciarScanner() {
  html5QrCode = new Html5Qrcode("reader");

  const config = {
    fps: 15,
    qrbox: { width: 250, height: 250 },
    aspectRatio: 1.0
  };

  try {
    await html5QrCode.start(
      { facingMode: "environment" },
      config,
      (decodedText) => {
        output.textContent = "LIDO COM SUCESSO:\n" + processarDados(decodedText);
        console.log(decodedText);
        pararScanner();
        if (navigator.vibrate) navigator.vibrate(200);
      }
    );
    output.textContent = "Escaneando... Aponte para o código.";
  } catch (err) {
    output.textContent = "Erro ao iniciar: " + err;
  }
}

function pararScanner() {
  if (html5QrCode) {
    html5QrCode.stop().then(() => {
      output.textContent += "\nCâmera encerrada.";
    }).catch(err => console.error("Erro ao parar:", err));
  }
}

document.getElementById("btnAcessar").onclick = iniciarScanner;
document.getElementById("btnFechar").onclick = pararScanner;




// ************ PARTE DO CÓDIGO PARA IMAGENS DO HORA-A-HORA ************* //

let streamAtivo = null;

// Nome do bucket no Supabase
const BUCKET = "fotos";

// 1. Inicialização
async function inicializar() {
  await renderizarEstruturaEFotos();
}

// 2. Controle da Câmera
async function iniciarCamera() {
  const video = document.getElementById('video');
  try {
    streamAtivo = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }
    });
    video.srcObject = streamAtivo;
    document.getElementById('area-camera').style.display = 'block';
    document.getElementById('btnAbrir').style.display = 'none';
    document.getElementById('btnFecharCam').style.display = 'block';
  } catch (err) { alert("Câmera não disponível: " + err); }
}

function pararCamera() {
  if (streamAtivo) { streamAtivo.getTracks().forEach(t => t.stop()); streamAtivo = null; }
  document.getElementById('area-camera').style.display = 'none';
  document.getElementById('btnAbrir').style.display = 'block';
  document.getElementById('btnFecharCam').style.display = 'none';
}

// 3. Captura e Upload para Supabase Storage (com limpeza prévia e bypass de cache)
function tirarFoto() {
  const video = document.getElementById('video');
  const canvas = document.getElementById('canvas');
  const linhaEl = document.querySelector('input[name="linha"]:checked');
  const tipoEl = document.querySelector('input[name="tipo"]:checked');

  if (!linhaEl || !tipoEl) {
    alert("Selecione a linha e o tipo antes de tirar a foto.");
    return;
  }

  const linha = linhaEl.value;
  const tipo = tipoEl.value;

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0);

  if (confirm(`Capturar imagem de ${tipo} da linha ${linha}?`)) {
    canvas.toBlob(async blob => {
      
      // 1. Apaga imagens do Bucket e do Banco para o mesmo tipo e linha (exceto 'os')
      if (tipo !== 'os') {
        const prefixo = `${linha}-${tipo}`;

        // A. Listar e excluir arquivos existentes diretamente do Bucket
        const { data: arquivosBucket } = await db.storage.from(BUCKET).list('', {
          search: prefixo
        });

        if (arquivosBucket && arquivosBucket.length > 0) {
          const arquivosParaDeletar = arquivosBucket
            .filter(f => f.name.startsWith(prefixo))
            .map(f => f.name);

          if (arquivosParaDeletar.length > 0) {
            await db.storage.from(BUCKET).remove(arquivosParaDeletar);
          }
        }

        // B. Excluir registros do Banco de Dados
        await db.from("fotos").delete().eq("linha", linha).eq("tipo", tipo);
      }

      // 2. Define a nova chave
      const chave = (tipo === 'os') ? `${linha}-os-${Date.now()}` : `${linha}-${tipo}`;
      const nomeArquivo = `${chave}.jpg`;

      // 3. Upload para o Supabase enviando parâmetro de Cache Control (no-cache)
      const { error: uploadError } = await db.storage
        .from(BUCKET)
        .upload(nomeArquivo, blob, { 
          contentType: 'image/jpeg', 
          upsert: true,
          cacheControl: '0' 
        });

      if (uploadError) {
        alert("Erro ao salvar imagem no bucket: " + uploadError.message);
        return;
      }

      // 4. Obter URL pública com timestamp para evitar cache no navegador
      const { data: publicUrlData } = db.storage.from(BUCKET).getPublicUrl(nomeArquivo);
      const urlBase = publicUrlData.publicUrl;
      const urlComCacheBust = `${urlBase}?v=${Date.now()}`;

      // 5. Inserir/Atualizar metadados na tabela
      const { error: insertError } = await db
        .from("fotos")
        .upsert([{ chave, linha, tipo, url: urlComCacheBust }]);

      if (insertError) {
        alert("Erro ao salvar metadados: " + insertError.message);
      } else {
        await renderizarEstruturaEFotos();
      }
    }, 'image/jpeg', 0.85);
  }
}

// 4. Renderização Dinâmica
async function renderizarEstruturaEFotos() {
  const container = document.getElementById('container-linhas');
  container.innerHTML = "";

  const { data: fotos, error } = await db.from("fotos").select("*");
  if (error) {
    alert("Erro ao carregar fotos: " + error.message);
    return;
  }

  const fotosMap = new Map();
  fotos.forEach(foto => {
    if (!fotosMap.has(foto.linha)) fotosMap.set(foto.linha, []);
    fotosMap.get(foto.linha).push(foto);
  });

  Array.from(fotosMap.keys()).sort().forEach(linhaKey => {
    const card = criarCardHTML(linhaKey);
    container.appendChild(card);

    fotosMap.get(linhaKey).forEach(foto => {
      exibirFotoNoCard(foto);
    });
  });
}

function criarCardHTML(l) {
  const sec = document.createElement('section');
  sec.className = 'linha-card';
  sec.innerHTML = `
    <h2 style="text-align: right;">${l.replace('L', 'LINHA ')}</h2>
    <div class="sub-secao">
      <div class="box" id="box-${l}-caderno"><h4>CADERNO</h4></div>
      <div class="box" id="box-${l}-quadro"><h4>QUADRO</h4></div>
    </div>
    <div id="grid-${l}-os" style="display:grid; grid-template-columns: 1fr 1fr 1fr; justify-content:center; gap:5px; margin-top:15px;"></div>
  `;
  return sec;
}

function exibirFotoNoCard(foto) {
  // Garantir que a URL da imagem force a recarga bypassando cache
  const urlFinal = foto.url.includes('?v=') ? foto.url : `${foto.url}?v=${Date.now()}`;
  
  const btn = `<button class="btn-del" onclick="apagarFoto('${foto.chave}')">🗑️</button>`;
  const imgHtml = `${btn}<img src="${urlFinal}" onclick="abrirZoom('${urlFinal}')" style="width:100%; height:100%; object-fit:cover; cursor:pointer;">`;

  if (foto.tipo === 'os') {
    const div = document.createElement('div');
    div.className = 'box'; div.style.width = '180px'; div.style.height = '180px';
    div.innerHTML = imgHtml;
    const grid = document.getElementById(`grid-${foto.linha}-os`);
    if (grid) grid.appendChild(div);
  } else {
    const box = document.getElementById(`box-${foto.linha}-${foto.tipo}`);
    if (box) box.innerHTML = imgHtml;
  }
}

// 5. Exclusão
async function apagarTudo() {
  if (confirm("Deseja apagar todas as fotos?")) {
    const { data: fotos } = await db.from("fotos").select("chave");
    if (fotos && fotos.length > 0) {
      const arquivos = fotos.map(f => `${f.chave}.jpg`);
      await db.storage.from(BUCKET).remove(arquivos);
      await db.from("fotos").delete().neq("chave", "");
    }
    renderizarEstruturaEFotos();
  }
}

async function apagarFoto(chave) {
  if (confirm("Apagar foto?")) {
    // Apaga do storage primeiro e depois da tabela
    await db.storage.from(BUCKET).remove([`${chave}.jpg`]);
    await db.from("fotos").delete().eq("chave", chave);
    renderizarEstruturaEFotos();
  }
}

// 6. Zoom
function abrirZoom(url) {
  document.getElementById('imgZoom').src = url;
  document.getElementById('modalZoom').style.display = "flex";
}

function mostrarSecao(id) {
  document.querySelectorAll('.secao').forEach(s => s.style.display = 'none');
  document.getElementById(id).style.display = 'flex';
  if (id !== 'hora-a-hora') pararCamera();
  if (id === 'hora-a-hora') renderizarEstruturaEFotos();
}


// ****************** CARREGA REQUISIÇOES *************** //

window.onload = async () => {
  mostrarSecao('requisicoes');
  await carregarRequisicoes();
  console.log("Requisições carregadas do Supabase.");
};

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").then(() => {
    console.log("Service Worker registrado com sucesso.");
  });
}


window.addEventListener("load", () => {
  const loader = document.getElementById('loader');
  loader.classList.add('hidden');
});
