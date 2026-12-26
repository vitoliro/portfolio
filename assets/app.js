// Base fictícia agregada: [empresa, unidade, colaboradores na base, [faixa][realizado, agendado, sem agendamento]]
const BASE = [["Alfa","Administrativo",427,[[12,6,7],[9,0,1],[6,5,7],[1,19,19],[0,3,30]]],["Alfa","Campo",150,[[5,3,0],[4,0,1],[5,4,10],[0,12,9],[0,3,20]]],["Alfa","Engenharia",124,[[4,5,2],[1,0,1],[2,0,3],[1,4,11],[0,2,6]]],["Alfa","Estágio",59,[[3,1,2],[0,0,0],[1,1,1],[2,2,5],[0,0,2]]],["Alfa","Logística",191,[[4,5,2],[3,0,1],[4,2,4],[3,7,9],[0,2,21]]],["Alfa","Manutenção",246,[[5,4,1],[4,1,0],[5,6,7],[1,8,16],[0,5,16]]],["Alfa","Produção",572,[[12,9,9],[6,0,3],[15,9,15],[2,17,23],[0,10,30]]],["Alfa","Qualidade",86,[[3,2,0],[1,0,0],[1,2,0],[0,1,3],[0,1,6]]],["Beta","Administrativo",185,[[2,2,1],[2,0,0],[3,2,6],[0,3,5],[0,1,14]]],["Beta","Campo",72,[[2,1,0],[1,0,3],[3,3,2],[2,2,4],[0,1,8]]],["Beta","Engenharia",46,[[3,2,0],[0,0,0],[1,1,2],[0,0,1],[0,2,3]]],["Beta","Estágio",30,[[0,1,0],[0,0,0],[0,0,0],[0,0,0],[0,2,2]]],["Beta","Logística",109,[[2,3,1],[1,0,0],[4,2,4],[0,4,7],[0,0,11]]],["Beta","Manutenção",145,[[8,4,0],[2,0,2],[2,7,5],[1,2,4],[0,3,13]]],["Beta","Produção",269,[[5,3,1],[7,0,1],[2,3,5],[0,9,14],[0,5,19]]],["Beta","Qualidade",57,[[1,0,0],[1,0,0],[1,2,1],[0,4,1],[0,1,4]]]];
const FAIXAS = ["Vencido", "Até 7 dias", "8 a 30 dias", "31 a 60 dias", "61 a 90 dias"];
const UNIDADES = [...new Set(BASE.map(r => r[1]))];
const nf = new Intl.NumberFormat("pt-BR");
const pf = new Intl.NumberFormat("pt-BR", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
const $ = s => document.querySelector(s);

const V90 = `CALCULATE (
    COUNTROWS ( tblASOS ),
    tblASOS[NA BASE] = TRUE (),
    tblASOS[DIAS PARA VENCER] <= 90
)`;
const KPIS = [
  { id: "v90", nome: "Vencem em até 90 dias", cor: "#122b35", val: t => t.total,
    desc: "ASOs vencidos ou que vencem nos próximos 90 dias, na base de cálculo.", med: "Vencimentos 90d", dax: V90 },
  { id: "venc", nome: "Já vencidos", cor: "#c23b3b", val: t => t.vencidos,
    desc: "Parte dos vencimentos que já passou da data.", med: "ASOs Vencidos",
    dax: `CALCULATE (\n    [Vencimentos 90d],\n    tblASOS[FAIXA 90D] = "Vencido"\n)` },
  { id: "cob", nome: "Cobertura", cor: "#2c9a5b", val: t => t.total ? (t.s[0] + t.s[1]) / t.total : 0, pct: true,
    desc: "Quanto dos vencimentos já tem exame agendado ou realizado.", med: "% Cobertura",
    dax: `DIVIDE (\n    [ASOs Agendados]\n        + [Realizados a Atualizar],\n    [Vencimentos 90d]\n)` },
  { id: "ag", nome: "Agendados", cor: "#8fbcec", val: t => t.s[1],
    desc: "Têm data de exame marcada para depois da data de referência.", med: "ASOs Agendados",
    dax: `CALCULATE (\n    [Vencimentos 90d],\n    tblASOS[SITUAÇÃO AGENDAMENTO]\n        = "Agendado"\n)` },
  { id: "sem", nome: "Sem agendamento", cor: "#ee9a48", val: t => t.s[2],
    desc: "Ainda dependem de ação da equipe.", med: "Sem Agendamento",
    dax: `CALCULATE (\n    [Vencimentos 90d],\n    tblASOS[SITUAÇÃO AGENDAMENTO]\n        = "Sem agendamento"\n)` },
];
const st = { emp: "", uni: "", fx: null, kpi: "cob" };

function soma({ emp = st.emp, uni = st.uni, fx = st.fx } = {}) {
  const f = FAIXAS.map(() => [0, 0, 0]);
  for (const [e, u, , m] of BASE) {
    if ((emp && e !== emp) || (uni && u !== uni)) continue;
    m.forEach((l, i) => l.forEach((v, j) => (f[i][j] += v)));
  }
  const s = [0, 0, 0];
  f.forEach((l, i) => (fx === null || fx === i) && l.forEach((v, j) => (s[j] += v)));
  return { f, s, total: s[0] + s[1] + s[2], vencidos: fx === null || fx === 0 ? f[0].reduce((a, b) => a + b) : 0 };
}

function el(tag, props = {}, ...filhos) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...filhos);
  return n;
}
function linha(nome, valores, max, classes, on, algum, clique) {
  const tot = valores.reduce((a, b) => a + b, 0);
  const barra = el("i");
  valores.forEach((v, j) => {
    if (!v) return;
    const p = el("span", { className: classes[j] });
    p.style.setProperty("--w", (v / max) * 100 + "%");
    barra.append(p);
  });
  const b = el("button", { type: "button", className: "lin" + (algum && !on ? " fraca" : ""), onclick: clique }, el("span", { textContent: nome }), barra, el("b", { textContent: nf.format(tot) }));
  b.dataset.k = nome;
  b.setAttribute("aria-pressed", on);
  if (valores.length === 3) {
    b.title = `Realizado ${valores[0]}, agendado ${valores[1]}, sem agendamento ${valores[2]}`;
    b.setAttribute("aria-label", `${nome}: ${tot}. ${b.title}`);
  }
  return b;
}
function pinta(code, txt) {
  code.textContent = "";
  for (const p of txt.split(/(\b(?:CALCULATE|COUNTROWS|DIVIDE|TRUE)\b|"[^"]*")/)) {
    if (/^[A-Z]+$/.test(p) && p.length > 3) code.append(el("em", { textContent: p }));
    else if (p.startsWith('"')) code.append(el("strong", { textContent: p }));
    else code.append(p);
  }
}

function desenha() {
  const foco = document.activeElement?.dataset?.k;
  const t = soma();
  $("#kpis").replaceChildren(...KPIS.map(k => {
    const v = k.val(t);
    const b = el("button", { type: "button", onclick: () => { st.kpi = k.id; desenha(); } },
      el("b", { textContent: k.pct ? pf.format(v) : nf.format(v) }), el("span", { textContent: k.nome }));
    b.dataset.k = k.id;
    b.style.setProperty("--c", k.cor);
    b.setAttribute("aria-pressed", st.kpi === k.id);
    return b;
  }));
  const fx = soma({ fx: null }).f;
  const maxF = Math.max(1, ...fx.map(l => l.reduce((a, b) => a + b)));
  $("#g-faixa").replaceChildren(...FAIXAS.map((n, i) =>
    linha(n, fx[i], maxF, ["s0", "s1", "s2"], st.fx === i, st.fx !== null, () => { st.fx = st.fx === i ? null : i; desenha(); })));
  const us = UNIDADES.map(u => [u, soma({ uni: u }).s[2]]).sort((a, b) => b[1] - a[1]);
  const maxU = Math.max(1, us[0][1]);
  $("#g-uni").replaceChildren(...us.map(([u, v]) =>
    linha(u, [v], maxU, ["s2"], st.uni === u, !!st.uni, () => { st.uni = st.uni === u ? "" : u; desenha(); })));
  const k = KPIS.find(k => k.id === st.kpi);
  $("#dax-t").textContent = k.med;
  $("#dax-d").textContent = k.desc;
  pinta($("#dax-c"), `${k.med} =\n${k.dax}`);
  document.querySelectorAll("[data-emp]").forEach(b => b.setAttribute("aria-pressed", b.dataset.emp === st.emp));
  $("#limpar").disabled = !st.emp && !st.uni && st.fx === null;
  $("#bi-live").textContent = `${nf.format(t.total)} vencimentos em 90 dias, cobertura de ${pf.format(t.total ? (t.s[0] + t.s[1]) / t.total : 0)}`;
  if (foco) document.querySelector(`#bi [data-k="${foco}"]`)?.focus({ preventScroll: true });
}
document.querySelectorAll("[data-emp]").forEach(b => (b.onclick = () => { st.emp = b.dataset.emp; desenha(); }));
$("#limpar").onclick = () => { Object.assign(st, { emp: "", uni: "", fx: null }); desenha(); };
desenha();

// Projetos em produção
const PROD = [
  ["Painel PCMSO", "68 programas médicos em PDF viraram uma única consulta por unidade, função, risco e exame.",
    [["Entrada", "PDFs do prestador, por escritório, base e embarcação"], ["Extração", "Robô em PowerShell e Node.js, duas vezes por dia, guardando a página de origem de cada dado"], ["Validação", "Quebra de leitura vira pendência de revisão, nunca dado errado"], ["Saída", "Painel em HTML para a equipe e aviso por e-mail quando um documento muda"]],
    "Começou em Power Apps, mas o compartilhamento não foi liberado; o robô passou a gerar o painel em HTML. A versão em Databricks está em teste. São 5 a 6 consultas por dia que levavam cerca de 10 minutos cada.",
    "PowerShell, Node.js, SharePoint, Power Automate, Databricks em teste"],
  ["Robô de liberação de ASO", "Consulta o portal da clínica todo dia e envia quem foi liberado, quem está pendente e quem atrasou.",
    [["Entrada", "Agendamentos com data já passada"], ["Consulta", "PowerShell em navegador dedicado, com limite de fila e pausa"], ["Entrega", "Arquivo de retorno no SharePoint"], ["Saída", "Power Automate e Office Script montam o relatório por e-mail"]],
    "Roda em dois computadores: se um não executar, o outro assume, sem relatório duplicado. Substituiu mais de 2 horas por dia de consulta manual.",
    "PowerShell, JavaScript, Power Automate, Office Scripts"],
  ["Checagem do exame demissional", "Quando chega um aviso de desligamento, verifica se o último ASO dispensa o exame e prepara a resposta.",
    [["Entrada", "E-mail de aviso de desligamento"], ["Consulta", "Robô busca o último ASO no portal da clínica"], ["Regra", "Conta os dias até a data do desligamento, com limite de 90"], ["Saída", "Resposta enviada só depois de aprovação, ou alerta para agendar"]],
    "Nenhuma resposta sai sem uma pessoa aprovar. Antes de entrar em uso, o robô foi comparado com 11 avisos reais e acertou os 11.",
    "PowerShell, JavaScript, Power Automate com aprovação"],
  ["Lembretes semanais de vencimento", "E-mail e Teams individuais para mais de 400 pessoas, com texto conforme a faixa de vencimento.",
    [["Entrada", "Base de ASOs sem agendamento"], ["Trava", "Não envia nada se a base estiver desatualizada"], ["Envio", "Mensagem individual, com o gestor em cópia"], ["Saída", "Relatório da execução com contagens e falhas"]],
    "Cada pessoa recebe só a própria situação, para não expor dado de saúde de colegas.",
    "Power Automate, PowerShell, Power Query"],
  ["Carga das bases do sistema de RH", "As bases chegam por e-mail, são validadas e alimentam o controle sem copiar e colar.",
    [["Entrada", "TOTVS RM envia as bases programadas por e-mail"], ["Validação", "PowerShell confere e salva na pasta de carga"], ["Tratamento", "Power Query escolhe o arquivo mais recente e aceita dois padrões de cabeçalho"], ["Restauração", "Office Script devolve o que foi digitado à mão, por CPF e matrícula"]],
    "O que a equipe digita é salvo antes de cada atualização e volta pela chave, não pela posição da linha. O arquivo ainda ganha três cópias de segurança por dia útil.",
    "TOTVS RM, PowerShell, Power Query, Office Scripts, Power Automate"],
  ["Alerta de agendamentos", "Cruza o portal da clínica com o controle e avisa quem foi agendado e ainda não está registrado.",
    [["Entrada", "Relatório de atendimentos do portal"], ["Cruzamento", "Por CPF, contra a base de controle"], ["Regra", "Aponta data ausente ou divergente"], ["Saída", "Um e-mail por dia para a equipe, ou a confirmação de que está tudo certo"]],
    "Se não há nada a corrigir, só eu recebo a confirmação de que rodou. Silêncio nunca é confundido com sucesso.",
    "PowerShell, Power Query, Power Automate"],
  ["Desligamentos na base", "Lê o comunicado no Outlook e move o colaborador da base ativa para a de desligados.",
    [["Entrada", "Comunicado de desligamento no Outlook"], ["Leitura", "Power Automate extrai nome e data"], ["Atualização", "Office Script move o registro"], ["Saída", "Base atualizada, ou alerta quando o caso é ambíguo"]],
    "São cerca de 5 por dia. Homônimo ou nome não encontrado vira alerta, nunca baixa automática.",
    "Power Automate, Office Scripts"],
  ["Arquivamento e busca de documentos", "Um robô guarda cada PDF na pasta do colaborador; uma janela simples encontra tudo de volta para auditorias.",
    [["Guardar", "Robô diário distribui atestados e ordens de serviço"], ["Separar", "Homônimo e nome fora do padrão vão para conferência"], ["Buscar", "A equipe cola os nomes e recebe cópia dos documentos"], ["Registrar", "Log de cada execução e de cada busca"]],
    "Nada é apagado nem sobrescrito, e a busca só lê e copia. Em outubro foram 365 PDFs arquivados, medidos pelo log.",
    "PowerShell, WinForms, Agendador de Tarefas"],
  ["Conferência de novos funcionários", "Compara cadastro, portal e ASO emitido e aponta o que diverge.",
    [["Entrada", "Funcionários novos sem ASO registrado"], ["Leitura", "O PDF é lido em memória, sem ser salvo"], ["Comparação", "CNPJ, grupo de exposição, função e assinatura"], ["Saída", "OK, verificar ou divergente, com o motivo"]],
    "A planilha principal nunca é escrita pelo robô. Quem decide a correção é a equipe.",
    "PowerShell, JavaScript, Power Query"],
];
$("#prod").append(...PROD.map(([nome, resumo, fluxo, cuidado, tec]) =>
  el("details", {}, el("summary", {}, el("b", { textContent: nome }), el("span", { textContent: resumo })),
    el("ol", { className: "fluxo" }, ...fluxo.map(([a, b]) => el("li", {}, el("b", { textContent: a }), b))),
    el("div", { className: "cuid" }, el("p", { textContent: cuidado }), el("p", { textContent: tec })))));

// Galerias
const zoom = $("#zoom");
document.querySelectorAll(".gal").forEach(g => {
  const img = g.querySelector("img");
  g.querySelectorAll(".gal-m button").forEach(b => (b.onclick = () => {
    img.src = `/assets/img/${b.dataset.src}.webp`;
    img.alt = b.dataset.alt;
    g.querySelectorAll(".gal-m button").forEach(x => x.setAttribute("aria-pressed", x === b));
  }));
  g.querySelector(".gal-g").onclick = () => { const z = zoom.querySelector("img"); z.src = img.src; z.alt = img.alt; zoom.showModal(); };
});
$("#fechar").onclick = () => zoom.close();
zoom.onclick = e => e.target === zoom && zoom.close();

// Seção atual no menu
const links = [...document.querySelectorAll(".topo nav a")];
const obs = new IntersectionObserver(es => es.forEach(e => {
  const a = links.find(l => l.hash === "#" + e.target.id);
  if (a) e.isIntersecting ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
}), { rootMargin: "-40% 0px -55% 0px" });
document.querySelectorAll("main section[id]").forEach(s => obs.observe(s));
