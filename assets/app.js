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
  { id: "venc", nome: "Já vencidos", cor: "#b53434", val: t => t.vencidos,
    desc: "Parte dos vencimentos que já passou da data.", med: "ASOs Vencidos",
    dax: `CALCULATE (\n    [Vencimentos 90d],\n    tblASOS[FAIXA 90D] = "Vencido"\n)` },
  { id: "cob", nome: "Cobertura", cor: "#1f7d47", val: t => t.total ? (t.s[0] + t.s[1]) / t.total : 0, pct: true,
    desc: "Quanto dos vencimentos já tem exame agendado ou realizado.", med: "% Cobertura",
    dax: `DIVIDE (\n    [ASOs Agendados]\n        + [Realizados a Atualizar],\n    [Vencimentos 90d]\n)` },
  { id: "ag", nome: "Agendados", cor: "#1f62ae", val: t => t.s[1],
    desc: "Têm data de exame marcada para depois da data de referência.", med: "ASOs Agendados",
    dax: `CALCULATE (\n    [Vencimentos 90d],\n    tblASOS[SITUAÇÃO AGENDAMENTO]\n        = "Agendado"\n)` },
  { id: "sem", nome: "Sem agendamento", cor: "#a85a0c", val: t => t.s[2],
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
const ANTES = [
 "A equipe abria PDF por PDF até achar a unidade certa, conferia a revisão vigente e só então procurava a função.",
 "Alguém consultava o portal pessoa por pessoa, todos os dias, e montava o e-mail da equipe.",
 "A cada aviso, alguém procurava o último exame no portal e contava os dias antes de responder.",
 "Cobrar centenas de pessoas uma a uma tomava cerca de um dia de trabalho por envio.",
 "Três bases eram exportadas e salvas à mão, com risco de desalinhar o que a equipe tinha digitado.",
 "Exame marcado no portal sem registro no controle: a pessoa continuava aparecendo como pendente.",
 "Cada comunicado exigia cerca de 12 minutos de atualização manual da base.",
 "Cada PDF levava de 2 a 3 minutos até chegar à pasta certa, e encontrar de volta era outra busca.",
 "Mais de 2 horas por semana comparando cadastro, portal e documento."
];
const REL = {"hist":[["10/08",312,0.2685],["17/08",294,0.2829],["24/08",280,0.3052],["31/08",270,0.3177],["07/09",249,0.3372],["14/09",238,0.3621],["21/09",221,0.3702],["28/09",203,0.3962],["05/10",189,0.4081],["12/10",177,0.4495],["19/10",166,0.474],["26/10",148,0.4826]],"ant":{"n":1947,"med":28.3,"pv":0.1361,"fx":[["Já vencido",265],["Até 7 dias",311],["8 a 30 dias",481],["31 a 60 dias",640],["61 a 90 dias",174],["91 a 120 dias",76]],"mes":[["07",455,21.1],["08",540,22.2],["09",690,39.1],["10",262,24.6]]},"fal":{"n":353,"p":300,"re":46,"uni":[["Produção",116],["Administrativo",67],["Logística",49],["Manutenção",44],["Engenharia",28],["Campo",21],["Qualidade",18],["Estágio",10]],"mes":[["08",133],["09",135],["10",85]],"tipo":[["Periódico",252],["Demissional",57],["Periódico semestral",28],["Retorno ao trabalho",16]]},"des":{"n":255,"uni":[["Produção",84],["Administrativo",62],["Logística",27],["Manutenção",27],["Campo",23],["Engenharia",14],["Qualidade",10],["Estágio",8]],"mes":[["07",4],["08",86],["09",82],["10",83]],"emp":[["Alfa",170],["Beta",85]]},"ex":[["Exame clínico ocupacional",96,54,64.35,64.41,58.87],["Audiometria tonal",61,33,35.74,32.54,28.52],["Audiometria vocal",61,0,23.23,0,22.1],["Acuidade visual",70,38,17.44,17.56,15.15],["Avaliação oftalmológica",14,9,92.24,113.45,85.52],["Hemograma completo",82,46,14.64,15.36,14.64],["Glicemia de jejum",82,46,6.67,6.88,6.06],["Gama GT",40,22,11.71,10.51,10.51],["TGO / TGP",40,22,12.74,13.73,11.3],["Creatinina",35,0,8.82,0,8.45],["Colesterol total e frações",0,24,0,18.75,16.92],["Triglicerídeos",0,24,0,10.39,9.1],["Urina tipo I (EAS)",30,18,8.71,9.8,8.32],["Parasitológico de fezes",12,7,11.92,12.78,10.35],["Grupo sanguíneo e fator Rh",9,5,13.83,15.9,12.28],["Ácido hipúrico",0,6,0,51.01,45.26],["Chumbo sérico",8,0,57.97,0,54.8],["Eletrocardiograma",44,25,39.49,45.1,38.04],["Teste ergométrico",6,4,153.22,159.89,132.19],["Eletroencefalograma",22,13,98.21,106.42,86.8],["Raio-X de tórax PA",18,11,48.34,51.88,42.08],["Raio-X de coluna lombar",7,0,67.37,0,62.47],["Espirometria",26,15,42.54,49.31,37.43],["Avaliação psicossocial",21,12,103.76,106.23,96.12],["Exame toxicológico",15,8,142.93,139.95,139.95],["Vacina antitetânica",0,9,0,42.93,40.57],["Vacina hepatite B",11,0,54.63,0,49.64],["Avaliação de trabalho em altura",17,10,74.23,68.75,62.55],["Avaliação de espaço confinado",9,0,67.07,0,61.02]]};

/* ---------- utilitários ---------- */
const perto = s => innerWidth <= 820 && $(s).scrollIntoView({ block: "nearest" });
const rs = v => "R$ " + nf.format(Math.round(v));
const seta = (n, o) => { for (const k in o) n.style.setProperty(k, o[k]); return n; };
const h = (tag, txt, cls) => el(tag, { textContent: txt, className: cls || "" });
const barra = (nome, v, max, txt, cor, ini = 0) => {
  const b = el("div", { className: "bh" }, h("span", nome),
    el("i", {}, seta(el("span"), { "--w": Math.max(v / max * 100, .4) + "%", "--o": ini / max * 100 + "%", "--s": cor || "#1f62ae" })), h("b", txt));
  return b;
};
const caixa = (titulo, ...x) => el("div", {}, h("h5", titulo), ...x);
const colunas = (rows, max, cor, denso) => el("div", { className: "col" + (denso ? " denso" : "") },
  ...rows.map(([n, v, t]) => seta(el("div", { className: "c" }, el("i"), h("b", t ?? nf.format(v)), h("span", n)), { "--h": v / max * 100 + "%", "--s": cor || "#1f62ae" })));
function linhaH(vals, fmt, min, max) {
  const x = i => (i + .5) / vals.length * 100, y = v => 100 - (v - min) / (max - min) * 100;
  const d = el("div", { className: "lh" });
  d.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline fill="none" stroke="#c96f17" stroke-width="2.5" vector-effect="non-scaling-stroke" points="${vals.map((v, i) => x(i) + "," + y(v)).join(" ")}"/></svg>`;
  vals.forEach((v, i) => {
    const p = { left: x(i) + "%", top: y(v) + "%" };
    d.append(Object.assign(el("u"), {}), h("b", fmt(v)));
    Object.assign(d.children[d.children.length - 2].style, p); Object.assign(d.lastChild.style, p);
  });
  return d;
}
const tabela = (cab, linhas) => el("div", { className: "rol" }, el("table", { className: "tb" },
  el("thead", {}, el("tr", {}, ...cab.map(c => h("th", c)))),
  el("tbody", {}, ...linhas.map(l => el("tr", {}, ...l.map((c, i) => {
    const o = typeof c === "object" ? c : { t: c };
    return seta(h(i ? "td" : "th", o.t, o.f ? "t" : ""), { "--k": o.k || 0 });
  }))))));
const seg = (rotulo, opcoes, atual, muda) => {
  const g = el("div", { className: "seg" }, ...opcoes.map(([v, t]) => {
    const b = el("button", { type: "button", textContent: t, onclick: () => muda(v) });
    b.setAttribute("aria-pressed", v === atual); b.dataset.f = rotulo + v; return b;
  }));
  g.setAttribute("role", "group"); g.setAttribute("aria-label", rotulo); return g;
};
const pc = v => pf.format(v);

/* ---------- relatórios ---------- */
const MES = { "07": "jul.", "08": "ago.", "09": "set.", "10": "out." };
const uniTot = UNIDADES.map(u => {
  const f = FAIXAS.map(() => 0); let cob = 0;
  BASE.filter(r => r[1] === u).forEach(r => r[3].forEach((l, i) => { f[i] += l[0] + l[1] + l[2]; cob += l[0] + l[1]; }));
  const tot = f.reduce((a, b) => a + b); return { u, f, tot, cob: cob / tot };
});
const criticos = BASE.reduce((a, r) => a + r[3][0][2] + r[3][1][2] + r[3][2][2], 0);
const PAG_ASOS = [
  { nome: "Evolução", tit: "Os vencidos caem enquanto a cobertura sobe", txt: "Doze semanas lado a lado: quantos ASOs estavam vencidos e quanto dos vencimentos já tinha exame marcado ou feito.",
    num: () => [["312", "Vencidos em 10/08"], ["148", "Vencidos em 26/10", "bom"], ["48,3%", "Cobertura em 26/10", "bom"]],
    g: "1fr 1fr", corpo: () => [caixa("ASOs vencidos por semana", colunas(REL.hist.map(r => [r[0], r[1]]), 312, "#1f62ae", true)), caixa("Cobertura por semana", linhaHist())],
    ler: "Olhe as duas curvas juntas. Se os vencidos caem e a cobertura não sobe, a equipe só está reagindo ao atraso. Aqui as duas melhoram.",
    med: "% Cobertura (semanal) =\nDIVIDE (\n    SUM ( tblHistorico[AGENDADOS] )\n        + SUM ( tblHistorico[REALIZADOS] ),\n    SUM ( tblHistorico[VENCIMENTOS 90 DIAS] )\n)" },
  { nome: "Onde agir", tit: "Produção concentra volume, Logística tem a pior cobertura", txt: "O mapa mostra onde os vencimentos se acumulam. A lista ao lado mostra quem está mais descoberto.",
    num: () => [["2.768", "Colaboradores na base"], ["864", "Vencem em até 90 dias"], [nf.format(criticos), "Críticos: até 30 dias, sem agendamento", "ruim"]],
    g: "1.6fr 1fr", corpo: () => {
      const mx = Math.max(...uniTot.flatMap(r => r.f));
      return [caixa("Vencimentos por unidade e faixa", tabela(["Unidade", ...FAIXAS, "Total"], [...uniTot].sort((a, b) => b.tot - a.tot).map(r => [r.u, ...r.f.map(v => ({ t: v || "", k: v / mx * 85 })), { t: r.tot, f: 1 }]))),
        caixa("Cobertura por unidade", ...[...uniTot].sort((a, b) => a.cob - b.cob).map(r => barra(r.u, r.cob, .65, pc(r.cob), r.cob < uniTotal ? "#c96f17" : "#1f62ae")))];
    },
    ler: "Quanto mais escura a célula, mais ASOs vencem ali. Em laranja, as unidades abaixo da cobertura geral, de 48,3%.",
    med: "Pendentes Críticos =\nCALCULATE (\n    COUNTROWS ( tblASOS ),\n    tblASOS[NA BASE] = TRUE (),\n    tblASOS[SITUAÇÃO AGENDAMENTO]\n        = \"Sem agendamento\",\n    tblASOS[DIAS PARA VENCER] <= 30\n)" },
  { nome: "Antecipação", tit: "Um terço dos exames sai de 31 a 60 dias antes do prazo", txt: "Quanto antes do vencimento o exame foi feito, de julho a outubro.",
    num: () => [["1.947", "ASOs realizados"], ["28 dias", "Antecipação média"], ["13,6%", "Feitos depois de vencer", "ruim"]],
    corpo: () => [caixa("Realizados por faixa de antecipação", ...REL.ant.fx.map(([n, v]) => barra(n, v, 640, nf.format(v), n === "Já vencido" ? "#b53434" : ""))),
      caixa("Antecipação média por mês, em dias", colunas(REL.ant.mes.map(([m, , d]) => [MES[m], d, nf.format(Math.round(d))]), 40))],
    ler: "A barra vermelha é o que se quer zerar: exame feito quando o ASO já tinha vencido. A média de setembro foi a melhor do período.",
    med: "% Realizado Já Vencido =\nDIVIDE (\n    [Realizados Já Vencidos],\n    [ASOs Realizados]\n)" },
  { nome: "Faltas", tit: "Cerca de uma em cada sete pessoas que faltam volta a faltar", txt: "Quem não compareceu ao exame agendado, por unidade, mês e tipo.",
    num: () => [["353", "Faltas"], ["300", "Pessoas que faltaram"], ["46", "Faltaram 2 vezes ou mais", "ruim"], ["57", "Faltas em demissional"]],
    corpo: () => [caixa("Faltas por unidade", ...REL.fal.uni.map(([n, v]) => barra(n, v, 116, v))),
      caixa("Faltas por tipo de exame", ...REL.fal.tipo.map(([n, v]) => barra(n, v, 252, v)), h("h5", "Faltas por mês"), ...REL.fal.mes.map(([m, v]) => barra(MES[m], v, 252, v)))],
    ler: "Falta em demissional pesa mais, porque pode atrasar a rescisão. A reincidência aponta para quem o lembrete sozinho não resolve.",
    med: "% Reincidentes =\nDIVIDE (\n    [Reincidentes 2+],\n    [Pessoas que Faltaram]\n)" },
  { nome: "Desligamentos", tit: "Cerca de 4 desligamentos por dia útil, registrados sem digitação", txt: "O fluxo lê o comunicado e move a pessoa para a base de desligados.",
    num: () => [["255", "Desligamentos registrados"], ["4,2", "Média por dia útil"], ["51 h", "Trabalho manual evitado (estimativa)", "bom"]],
    corpo: () => [caixa("Por unidade", ...REL.des.uni.map(([n, v]) => barra(n, v, 84, v))), caixa("Por mês", colunas(REL.des.mes.map(([m, v]) => [MES[m], v]), 90))],
    ler: "Julho aparece baixo porque o registro começou no fim do mês. As horas são o número de desligamentos vezes 12 minutos.",
    med: "Horas Manuais Evitadas =\n[Desligamentos Registrados] * 12 / 60" },
];
const uniTotal = uniTot.reduce((a, r) => a + r.cob * r.tot, 0) / uniTot.reduce((a, r) => a + r.tot, 0);
function linhaHist() { const d = el("div", {}, linhaH(REL.hist.map(r => r[2] * 100), v => "", 20, 52));
  const c = d.firstChild; c.style.height = "178px"; c.style.marginTop = "26px";
  const bs = c.querySelectorAll("b"); bs[0].textContent = "26,9%"; bs[11].textContent = "48,3%";
  const e = el("div", { className: "bh" }, h("span", "10/08"), h("span", ""), h("b", "26/10")); e.style.fontSize = ".85rem"; d.append(e); return d; }

const VIDAS = { a: 1180, b: 640 }, PCA = { a: 4.9, b: 6.4, n: 4.2 };
const cst = { per: 1, pc: 1, top: 5 };
function custos() {
  const { per: P, pc: C } = cst, X = REL.ex, s = f => X.reduce((a, e) => a + f(e), 0);
  const aA = s(e => e[1] * e[3]), aB = s(e => e[2] * e[4]), nA = s(e => e[1] * e[5]), nB = s(e => e[2] * e[5]);
  const p = (a, b) => [VIDAS.a * a * C, VIDAS.b * b * C];
  const cen = (n, ea, eb, [pa, pb]) => ({ n, a: (ea + pa) * P, b: (eb + pb) * P, t: (ea + eb + pa + pb) * P });
  const menor = e => Math.min(e[3] || 1e9, e[4] || 1e9);
  const cs = [cen("Atual, contratos separados", aA, aB, p(PCA.a, PCA.b)),
    cen("Tabela da Alfa para todos", s(e => e[1] * (e[3] || e[4])), s(e => e[2] * (e[3] || e[4])), p(PCA.a, PCA.a)),
    cen("Tabela da Beta para todos", s(e => e[1] * (e[4] || e[3])), s(e => e[2] * (e[4] || e[3])), p(PCA.b, PCA.b)),
    cen("Menor preço entre as duas", s(e => e[1] * menor(e)), s(e => e[2] * menor(e)), p(PCA.a, PCA.a)),
    cen("Novo preço negociado", nA, nB, p(PCA.n, PCA.n))];
  const eco = f => X.filter(f).reduce((a, e) => a + e[1] * (e[3] - e[5]) * !!e[1] + e[2] * (e[4] - e[5]) * !!e[2], 0) * P;
  return { cs, at: cs[0], nv: cs[4], comum: eco(e => e[1] && e[2]), soA: eco(e => !e[2]), soB: eco(e => !e[1]), pcE: (VIDAS.a * (PCA.a - PCA.n) + VIDAS.b * (PCA.b - PCA.n)) * C * P,
    rank: X.map(e => [e[0], (e[1] + e[2]) * e[5] * P]).sort((a, b) => b[1] - a[1]), exN: (nA + nB) * P };
}
const quando = () => cst.per === 1 ? "por mês" : "por ano";
const PAG_CUSTOS = [
  { nome: "Resumo", filtros: ["per", "pc"], tit: () => { const k = custos(); return `A tabela única reduz o custo em ${pc(1 - k.nv.t / k.at.t)}`; }, txt: "Do custo atual ao negociado, com cada parcela da economia.",
    num: () => { const k = custos(); return [[rs(k.at.t), "Custo atual " + quando()], [rs(k.nv.t), "Com a tabela única"], [rs(k.at.t - k.nv.t), "Economia " + quando(), "bom"]]; },
    g: "1.5fr 1fr", corpo: () => { const k = custos(), m = k.at.t; let y = m;
      const cai = (n, v) => { y -= v; return barra(n, v, m, "−" + rs(v), "#2c9a5b", y); };
      const A = caixa("De onde vem a economia", barra("Custo atual", m, m, rs(m), "#7b95a1"), cai("Exames em comum", k.comum), cai("Só da Alfa", k.soA), cai("Só da Beta", k.soB), cai("Valor por vida", k.pcE), barra("Custo negociado", k.nv.t, m, rs(k.nv.t)));
      seta(A, { "--v": "92px" });
      const B = caixa("Atual e negociado, por empresa", ...[["Alfa", "a"], ["Beta", "b"]].flatMap(([n, q]) => [barra(n + ", atual", k.at[q], k.at.a, rs(k.at[q]), "#7b95a1"), barra(n + ", novo", k.nv[q], k.at.a, rs(k.nv[q]))]));
      return [A, seta(B, { "--v": "92px", "--r": "96px" })]; },
    ler: "Cada barra verde começa onde a anterior terminou, então dá para seguir a queda do custo atual até o negociado. A maior parte vem dos exames que as duas empresas já fazem.",
    med: "Economia % =\nDIVIDE ( [Economia], [Custo Atual] )" },
  { nome: "Cenários", filtros: ["per", "pc"], tit: () => "Copiar a tabela de uma empresa para a outra quase não resolve", txt: "Cinco alternativas de preço, aplicadas exame a exame ao mesmo volume.",
    num: () => { const k = custos(), v = i => { const d = k.cs[i].t / k.at.t - 1; return (d > 0 ? "+" : "−") + pc(Math.abs(d)); }; return [[v(1), "Tabela da Alfa"], [v(2), "Tabela da Beta", "ruim"], [v(3), "Menor preço entre as duas"], [v(4), "Negociado", "bom"]]; },
    g: "1fr", corpo: () => { const k = custos(), m = Math.max(...k.cs.map(c => c.t));
      const linhas = k.cs.map(c => { const b = barra(c.n, c.a, m, rs(c.t)); b.children[1].append(seta(el("span"), { "--w": c.b / m * 100 + "%", "--s": "#ee9a48" })); return b; });
      const leg = el("ul", { className: "leg" }, h("li", "Alfa", "s0"), h("li", "Beta", "s2"));
      return [seta(caixa("Custo total por cenário", leg, ...linhas), { "--r": "min(210px,36%)", "--v": "92px" })]; },
    ler: "O cenário da Beta sai mais caro que o atual. Até o menor preço entre as duas tabelas economiza menos que negociar uma tabela nova.",
    med: "Variação vs Atual % =\nDIVIDE (\n    [Custo Cenário] - [Custo Atual],\n    [Custo Atual]\n)" },
  { nome: "Maiores custos", filtros: ["per", "top"], tit: () => { const k = custos(); return `Os ${cst.top} maiores exames somam ${pc(k.rank.slice(0, cst.top).reduce((a, r) => a + r[1], 0) / k.exN)} do custo`; }, txt: "Ranking dos exames na tabela negociada, com a participação acumulada.",
    num: () => { const k = custos(); return [[rs(k.exN), "Custo de exames " + quando()], ["29", "Exames na tabela"], [rs(k.rank[0][1]), k.rank[0][0]]]; },
    g: "1fr", corpo: () => { const k = custos(); let ac = 0; return [seta(caixa("Custo por exame e percentual acumulado", ...k.rank.slice(0, cst.top).map(([n, v]) => { ac += v; return barra(n, v, k.rank[0][1], `${rs(v)}, ${pc(ac / k.exN)}`); })), { "--r": "min(230px,36%)", "--v": "130px" })]; },
    ler: "Comece a negociação por cima. Mude o número de exames para ver quanto do custo cada corte alcança.",
    med: "Custo Novo Top N =\nIF (\n    [Ranking Custo Novo] <= [Top N],\n    [Custo Exames Novo]\n)" },
];
const FILTROS = { per: ["Período", [[1, "Mensal"], [12, "Anual"]]], pc: ["Valor por vida", [[1, "Com valor por vida"], [0, "Sem"]]], top: ["Quantidade de exames", [[5, "5"], [10, "10"], [15, "15"]]] };
const val = x => typeof x === "function" ? x() : x;
function relatorio(raiz, pags) {
  const alvo = raiz.querySelector(".painel"), abas = el("div", { className: "abas" }), pg = el("div", { className: "pg" });
  abas.setAttribute("role", "tablist"); pg.setAttribute("role", "tabpanel"); pg.id = raiz.id + "-pg";
  let at = 0;
  const mostra = () => {
    const p = pags[at], foco = document.activeElement?.dataset?.f;
    [...abas.children].forEach((b, i) => { b.setAttribute("aria-selected", i === at); b.tabIndex = i === at ? 0 : -1; });
    const code = el("code"); pinta(code, p.med);
    pg.replaceChildren(
      el("div", { className: "pg-cab" }, el("div", {}, h("h4", val(p.tit)), h("p", p.txt)),
        el("div", { className: "pg-f" }, ...(p.filtros || []).map(f => seg(FILTROS[f][0], FILTROS[f][1], cst[f], v => { cst[f] = v; mostra(); })))),
      el("div", { className: "num" }, ...p.num().map(([a, b, c]) => el("div", { className: c || "" }, h("b", a), h("span", b)))),
      seta(el("div", { className: "gr" }, ...p.corpo()), innerWidth > 820 && p.g ? { "--g": p.g } : {}),
      el("div", { className: "leia" }, el("div", {}, h("h5", "Como ler"), h("p", p.ler)), el("div", { className: "dax" }, h("h5", "A medida DAX por trás"), el("pre", { tabIndex: 0 }, code))));
    if (foco) pg.querySelector(`[data-f="${foco}"]`)?.focus({ preventScroll: true });
  };
  pags.forEach((p, i) => {
    const b = el("button", { type: "button", textContent: p.nome, onclick: () => { at = i; mostra(); } });
    b.setAttribute("role", "tab"); b.setAttribute("aria-controls", pg.id); abas.append(b);
  });
  abas.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { at = (at + d + pags.length) % pags.length; mostra(); abas.children[at].focus(); } };
  alvo.append(abas, pg); mostra();
}
relatorio($("#rel-asos"), PAG_ASOS);
relatorio($("#rel-custos"), PAG_CUSTOS);

/* ---------- método ---------- */
const MET = [
  { n: "Consulta de liberação no portal", h: "42 h ou mais", v: 42, a: ["21", "dias úteis no mês"], b: ["2 h ou mais", "de consulta por dia"], antes: "Uma pessoa abria o portal da clínica e procurava, um a um, quem tinha exame marcado.", depois: "O robô consulta a fila inteira e o relatório chega pronto por e-mail.", selo: "Tempo estimado pela equipe" },
  { n: "Lembretes por e-mail e Teams", h: "35 h", v: 35, a: ["4,3", "envios no mês, um por semana"], b: ["1 dia de trabalho", "por envio, para 400+ pessoas"], antes: "Cada pessoa era cobrada à mão, com o texto certo para a sua situação.", depois: "O fluxo escolhe o texto pela faixa de vencimento e envia um a um.", selo: "Tempo estimado pela equipe" },
  { n: "Desligamentos na base", h: "21 h", v: 21, a: ["105", "por mês, cerca de 5 por dia útil"], b: ["12 min", "para atualizar cada um"], antes: "Ler o comunicado, achar a pessoa na planilha e mover o registro.", depois: "O comunicado chega e a base se atualiza. Caso ambíguo vira alerta.", selo: "Volume e tempo estimados pela equipe" },
  { n: "PDFs arquivados na pasta certa", h: "12 a 18 h", v: 15, a: ["365", "PDFs em outubro de 2026"], b: ["2 a 3 min", "por arquivo"], antes: "Abrir o PDF, achar a pasta do colaborador e salvar com o nome certo.", depois: "O robô distribui os arquivos e separa o que não reconhece.", selo: "Volume medido no log, tempo estimado",
    log: [["Julho", 95, 68], ["Agosto", 357, 262], ["Setembro", 577, 256], ["Outubro, até dia 28", 765, 365]] },
  { n: "Conferência de novos funcionários", h: "9 h ou mais", v: 9, a: ["4,3", "semanas no mês"], b: ["2 h ou mais", "de conferência por semana"], antes: "Comparar cadastro, portal e documento emitido, campo por campo.", depois: "O robô aponta só o que diverge e diz o motivo.", selo: "Tempo estimado pela equipe" },
];
let mAt = 0;
const mB = MET.map((m, i) => { const b = el("button", { type: "button", onclick: () => { mAt = i; metodo(); perto("#met-d"); } }, h("span", m.n), h("b", m.h), el("i", {}, seta(el("span"), { "--w": m.v / 42 * 100 + "%" }))); return b; });
$("#met-l").append(...mB);
function metodo() {
  const m = MET[mAt]; mB.forEach((b, i) => b.setAttribute("aria-pressed", i === mAt));
  const par = ([a, b]) => el("div", {}, h("b", a), h("span", b));
  $("#met-d").replaceChildren(h("h3", m.n),
    el("div", { className: "conta" }, par(m.a), h("em", "×"), par(m.b), h("em", "="), par([m.h, "devolvidas por mês"])),
    el("div", { className: "ad" }, el("div", {}, h("b", "Antes"), h("p", m.antes)), el("div", {}, h("b", "Agora"), h("p", m.depois))),
    ...(m.log ? [el("div", { className: "logm" }, el("table", {}, h("caption", "O que o log registrou em 2026"), el("thead", {}, el("tr", {}, ...["Mês", "Processados", "Arquivados", "Para conferir"].map(x => h("th", x)))),
      el("tbody", {}, ...m.log.map(([a, b, c]) => el("tr", {}, h("th", a), h("td", b), h("td", c), h("td", b - c))))), h("p", "A conta usa só os arquivados. Os separados subiram porque muitos PDFs chegaram com o nome fora do padrão, e o log foi o que mostrou isso.", "nota"))] : []),
    h("span", m.selo, "selo"));
}
metodo();

/* ---------- automações ---------- */
const pr = $("#prod"), det = el("div", { className: "det" });
let pAt = 0, passo = 0;
const pB = PROD.map((p, i) => el("button", { type: "button", textContent: p[0], onclick: () => { pAt = i; passo = 0; automacao(); } }));
pr.append(...pB);
function automacao() {
  const [nome, resumo, fluxo, cuidado, tec] = PROD[pAt];
  pB.forEach((b, i) => b.setAttribute("aria-expanded", i === pAt));
  if (det.previousElementSibling !== pB[pAt]) pB[pAt].after(det);
  const foco = document.activeElement?.dataset?.p;
  const ps = fluxo.map(([a], i) => { const b = el("button", { type: "button", textContent: a, className: i < passo ? "ok" : "", onclick: () => { passo = i; automacao(); } }); b.dataset.p = i; b.setAttribute("aria-pressed", i === passo); return b; });
  const fim = passo === fluxo.length - 1;
  const prox = el("button", { type: "button", className: "bt", textContent: fim ? "Voltar ao início" : "Próximo passo", onclick: () => { passo = fim ? 0 : passo + 1; automacao(); } }); prox.dataset.p = "prox";
  const txt = h("p", fluxo[passo][1] + "."); txt.setAttribute("aria-live", "polite");
  det.replaceChildren(h("h4", nome), h("p", resumo), el("div", { className: "passos" }, ...ps), el("div", { className: "passo" }, txt, prox),
    el("div", { className: "ad" }, el("div", {}, h("b", "Como era antes"), h("p", ANTES[pAt])), el("div", {}, h("b", "O cuidado que exigiu"), h("p", cuidado))),
    el("ul", { className: "tecs" }, ...tec.split(", ").map(t => h("li", t))));
  termos(det);
  if (foco !== undefined) det.querySelector(`[data-p="${foco}"]`)?.focus({ preventScroll: true });
}

/* ---------- ferramentas ---------- */
const FERR = {
  "Análise e BI": {
    "Power BI": ["Relatórios para a diretoria, com vencimentos, faltas, desligamentos e custos, e atualização agendada.", ["#rel-asos", "#rel-custos"]],
    "DAX": ["As medidas dos relatórios: cobertura, cenários de preço, ranking e Pareto. São 73 nos dois relatórios públicos.", ["#rel-asos", "#rel-custos"]],
    "Power Query": ["Tratamento das bases: junta fontes, corrige tipos e escolhe sozinho o arquivo mais recente.", /Power Query/],
    "Excel avançado": ["Planilha de controle usada pela equipe todos os dias, alimentada por Power Query e protegida por histórico.", [4]],
  },
  "Automação": {
    "PowerShell": ["Robôs agendados no Windows: leem PDF, organizam pastas, consultam portais e registram tudo em log.", /PowerShell/],
    "Power Automate": ["Fluxos na nuvem que reagem a e-mail e arquivo novo, enviam lembretes e pedem aprovação.", /Power Automate/],
    "Office Scripts": ["Atualizações dentro do Excel na nuvem, como mover registros e restaurar dados por chave.", /Office Script/],
    "JavaScript": ["Automação de portais sem API, no navegador, e o painel interativo deste site.", /JavaScript/],
  },
  "Dados e plataforma": {
    "SharePoint": ["Onde ficam as bases e a ponte entre os robôs locais e os fluxos na nuvem.", [0, 1, 2]],
    "TOTVS RM": ["Origem das bases de pessoas, cargos e hierarquia, com envio programado por e-mail.", [4]],
    "Power Apps": ["Primeira versão do Painel PCMSO, com busca por função e exame.", [0]],
    "Databricks": ["Em teste: a base e o painel de PCMSO na plataforma de dados da empresa.", [0]],
  },
  "Estudando": {
    "SQL": ["Curso da FGV concluído, com consultas, junções, agregações e subconsultas em SQLite.", ["#estudos"]],
    "Python": ["Algoritmos e exercícios da faculdade. Também gerei com ele os dados fictícios dos relatórios.", ["#estudos", "#rel-asos"]],
  },
};
const NOMES = { "#rel-asos": "Controle de ASOs e vencimentos", "#rel-custos": "Custos de exames e tabela unificada", "#estudos": "Formação e cursos" };
const fB = [];
for (const [g, fs] of Object.entries(FERR)) $("#ferr-l").append(el("div", {}, h("h3", g), el("div", {}, ...Object.keys(fs).map(n => { const b = el("button", { type: "button", textContent: n, onclick: () => { ferramenta(g, n); perto("#ferr-d"); } }); fB.push(b); return b; }))));
function ferramenta(g, n) {
  fB.forEach(b => b.setAttribute("aria-pressed", b.textContent === n));
  const [txt, onde] = FERR[g][n];
  const lista = onde instanceof RegExp ? PROD.map((p, i) => onde.test(p[4]) ? i : -1).filter(i => i >= 0) : onde;
  $("#ferr-d").replaceChildren(h("h3", n), h("p", txt), h("h4", "Onde aparece"), el("ul", {}, ...lista.map(x => el("li", {}, el("button", { type: "button", textContent: NOMES[x] || PROD[x][0],
    onclick: () => { if (typeof x === "number") { pAt = x; passo = 0; automacao(); } (typeof x === "number" ? (innerWidth > 820 ? pr : pB[x]) : $(x)).scrollIntoView(); } })))));
}
ferramenta("Análise e BI", "Power BI");

/* ---------- glossário ---------- */
const GLOS = {
  ASO: "Atestado de Saúde Ocupacional. Diz se a pessoa está apta para a função. Tem validade e precisa ser renovado.",
  ASOs: "Atestados de Saúde Ocupacional. Dizem se a pessoa está apta para a função. Têm validade e precisam ser renovados.",
  PCMSO: "Programa de Controle Médico de Saúde Ocupacional. Define quais exames cada função precisa fazer.",
  DAX: "Linguagem de fórmulas do Power BI, usada para calcular os indicadores.",
  "PL-300": "Certificação da Microsoft para analista de dados em Power BI.",
  log: "Registro automático do que a automação fez, quando e com qual resultado.",
  demissional: "Exame feito na saída da empresa. Pode ser dispensado se o último for recente.",
};
const dica = el("div", { id: "dica", hidden: true }); dica.setAttribute("role", "tooltip"); document.body.append(dica);
function abreDica(b) {
  dica.replaceChildren(h("b", b.textContent), GLOS[b.textContent]); dica.hidden = false; b.setAttribute("aria-describedby", "dica");
  const r = b.getBoundingClientRect(), w = dica.offsetWidth;
  dica.style.left = Math.max(12, Math.min(r.left, document.documentElement.clientWidth - w - 12)) + scrollX + "px";
  dica.style.top = (r.bottom + dica.offsetHeight + 16 > innerHeight ? r.top - dica.offsetHeight - 8 : r.bottom + 8) + scrollY + "px";
}
const fechaDica = () => { dica.hidden = true; };
function termos(raiz) {
  const vistos = new Set();
  raiz.querySelectorAll("p").forEach(p => {
    if (p.closest("button,.dax")) return;
    [...p.childNodes].filter(n => n.nodeType === 3).forEach(n => {
      const m = n.data.match(/(?<![\wÀ-ÿ])(ASOs|ASO|PCMSO|DAX|PL-300|log|demissional)(?![\wÀ-ÿ])/);
      if (!m || vistos.has(m[1])) return; vistos.add(m[1]);
      const meio = n.splitText(m.index); meio.splitText(m[1].length);
      const b = el("button", { type: "button", className: "termo", textContent: m[1] });
      b.onmouseenter = b.onfocus = b.onclick = () => abreDica(b); b.onmouseleave = b.onblur = fechaDica; meio.replaceWith(b);
    });
  });
}
document.addEventListener("keydown", e => e.key === "Escape" && fechaDica());
automacao();
["#sobre", "#estudos"].forEach(s => termos($(s)));

/* ---------- contato ---------- */
const MAIL = "victorsants1015@gmail.com";
function simula() {
  const v = +$("#s-v").value, m = +$("#s-m").value, p = +$("#s-p").value, hs = v * m * p * 21 / 60, H = nf.format(Math.round(hs));
  $("#o-v").textContent = v; $("#o-m").textContent = m; $("#o-p").textContent = p; $("#r-h").textContent = H + " h";
  $("#r-c").textContent = `${v} × ${m} min × ${p} ${p > 1 ? "pessoas" : "pessoa"} × 21 dias úteis. O quanto disso dá para automatizar depende da rotina.`;
  $("#mail").href = `mailto:${MAIL}?subject=${encodeURIComponent("Quero automatizar uma rotina")}&body=${encodeURIComponent(`Olá, Victor.\n\nTenho uma rotina que consome cerca de ${H} horas por mês (${v} vezes por dia, ${m} minutos cada, ${p} ${p > 1 ? "pessoas" : "pessoa"}).\n\nO que ela faz:\nSistemas usados:\n`)}`;
}
$("#sim").oninput = simula; $("#sim").onsubmit = e => e.preventDefault(); simula();
$("#copiar").onclick = async () => { try { await navigator.clipboard.writeText(MAIL); $("#email").textContent = "E-mail copiado: " + MAIL; } catch { $("#email").textContent = MAIL; } };

/* ---------- seção atual no menu ---------- */
const links = [...document.querySelectorAll(".topo nav a")];
const obs = new IntersectionObserver(es => es.forEach(e => {
  const a = links.find(l => l.hash === "#" + e.target.id);
  if (a) e.isIntersecting ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current");
}), { rootMargin: "-40% 0px -55% 0px" });
document.querySelectorAll("main section[id]").forEach(s => obs.observe(s));
