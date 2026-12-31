// Testes puros do relatório modelo (Fase 3), com dados fictícios.
// Transpila os módulos lib/ para /tmp e roda as asserções em Node,
// sem dados reais de paciente e sem rede.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-relatorio-modelo";
mkdirSync(`${destino}/lib`, { recursive: true });
mkdirSync(`${destino}/data`, { recursive: true });
cpSync(`${raiz}data/banco-marcadores-camadas.json`, `${destino}/data/banco-marcadores-camadas.json`);
cpSync(`${raiz}data/ativos.json`, `${destino}/data/ativos.json`);

const ts = createRequire(import.meta.url)("typescript");
for (const nome of [
  "texto",
  "quartis",
  "marcadores",
  "ativos",
  "anamnese",
  "paciente-area",
  "ciclo",
  "fase-b",
  "comparativo",
  "plano-alimentar",
  "meus-protocolos", "modelo-murilo-intestinal", "modelos-gabriel-carvalho", "matriz-sistemas", "qrm", "relatorio-modelo",
]) {
  const fonte = readFileSync(`${raiz}lib/${nome}.ts`, "utf8");
  const saida = ts
    .transpileModule(fonte, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    })
    .outputText.replace(/require\("@\/lib\/([a-z-]+)"\)/g, 'require("./$1")')
    .replace(/require\("@\/data\/([a-z-]+)\.json"\)/g, 'require("../data/$1.json")');
  writeFileSync(`${destino}/lib/${nome}.js`, saida);
}

const {
  gerarRelatorioModelo,
  limparTextoParaPdf,
  limparTextoRelatorio,
  SECOES_RELATORIO_MODELO,
  preencherSecoesRelatorio,
  mesclarRegeneracao,
  montarMensagemCompartilhamento,
  normalizarConfigDocumento,
  secoesEditadasManualmente,
} = createRequire(import.meta.url)(`${destino}/lib/relatorio-modelo.js`);

let falhas = 0;
function conferir(rotulo, condicao, detalhe = "") {
  if (condicao) console.log(`ok - ${rotulo}`);
  else {
    falhas++;
    console.error(`FALHOU - ${rotulo} ${detalhe}`);
  }
}

const paciente = {
  id: "paciente-ficticia",
  user_id: "usuario-ficticio",
  nome: "Paciente Fictícia",
  data_nascimento: "1980-01-15",
  sexo: "Feminino",
  telefone: null,
  email: null,
  observacoes: null,
  anamnese: {
    queixas_principais: "cansaço fictício",
    historia_clinica: "história fictícia sigilosa",
    medicamentos_em_uso: "medicamento fictício",
    suplementos_em_uso: "suplemento fictício sigiloso",
    alergias: "alergia fictícia sigilosa",
    habitos_sono_intestino: "sono irregular fictício",
    objetivo: "mais energia fictícia",
    ciclos_analises: [
      {
        analise_id: "coleta-1",
        situacao: "dum",
        dum: "2026-01-01",
        data_coleta: "2026-01-20",
        dia_ciclo: 20,
        fase: "lutea",
      },
      {
        analise_id: "coleta-2",
        situacao: "dum",
        dum: "2026-06-01",
        data_coleta: "2026-06-20",
        dia_ciclo: 20,
        fase: "lutea",
      },
    ],
  },
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

function analise(id, data) {
  return {
    id,
    user_id: "usuario-ficticio",
    paciente_id: paciente.id,
    data_coleta: data,
    laboratorio: "Laboratório Fictício",
    servicos: ["exame"],
    status: "rascunho",
    relatorio_texto: "",
    created_at: `${data}T10:00:00Z`,
    updated_at: `${data}T10:00:00Z`,
  };
}

function resultado(analiseId, marcadorId, valor, unidade) {
  return {
    id: `${analiseId}-${marcadorId}`,
    user_id: "usuario-ficticio",
    analise_id: analiseId,
    marcador_id: marcadorId,
    valor,
    valor_texto: null,
    unidade,
    created_at: "2026-06-20T10:00:00Z",
  };
}

const analises = [analise("coleta-1", "2026-01-20"), analise("coleta-2", "2026-06-20")];
const resultados = [
  resultado("coleta-1", "vitamina-d3-25-hidroxi", 62, "ng/mL"),
  resultado("coleta-2", "vitamina-d3-25-hidroxi", 38, "ng/mL"),
  resultado("coleta-1", "ferritina-serica", 40, "ng/mL"),
  resultado("coleta-2", "ferritina-serica", 85, "ng/mL"),
  resultado("coleta-1", "triglicerideos", 150, "mg/dL"),
  resultado("coleta-2", "triglicerideos", 90, "mg/dL"),
  resultado("coleta-1", "hdl-colesterol", 50, "mg/dL"),
  resultado("coleta-2", "hdl-colesterol", 60, "mg/dL"),
  resultado("coleta-2", "estradiol", 120, "pg/mL"),
];

const modelo = gerarRelatorioModelo({
  paciente,
  analise: analises[1],
  analises,
  resultados,
});

conferir("período com as duas coletas", modelo.periodoTexto.includes("2 coletas"), modelo.periodoTexto);
conferir(
  "alerta da vitamina D limpo, sem critério nem fonte",
  modelo.secoesBase.alertas.includes("Vitamina D") &&
    !modelo.secoesBase.alertas.includes("Critério"),
  modelo.secoesBase.alertas,
);
const proibidos = /provisóri|pendente|pendência|candidata|conferência|a confirmar|aguardando sua revisão|critério:|fonte:|sem fonte|referência impressa|faixa governando|ryuza|sara health|quartil/i;
conferir(
  "PDF limpo: nenhum termo técnico nas seções geradas",
  !proibidos.test(JSON.stringify(modelo.secoesBase)),
  JSON.stringify(modelo.secoesBase),
);
conferir(
  "limparTextoParaPdf barra linha técnica e mantém a limpa",
  limparTextoParaPdf("- Hemoglobina abaixo da faixa.\nCritério: fonte: Ryuza, provisória pendente.\n- Ferritina dentro.") ===
    "- Hemoglobina abaixo da faixa.\n- Ferritina dentro.",
);
conferir(
  "sem diagnóstico automático",
  !/diagnóstico de|doença de/i.test(JSON.stringify(modelo.secoesBase)),
);
conferir(
  "análise integrada só correlaciona queixas com alterados",
  modelo.secoesBase.analise_integrada.includes("cansaço fictício") &&
    modelo.secoesBase.analise_integrada.includes("Vitamina D"),
  modelo.secoesBase.analise_integrada,
);
conferir(
  "alterados agrupados por sistema funcional na análise integrada",
  modelo.secoesBase.analise_integrada.includes("Leitura por sistemas funcionais:") &&
    modelo.secoesBase.analise_integrada.includes("**Estrutural:**") &&
    modelo.secoesBase.analise_integrada.includes("Vitamina D"),
  modelo.secoesBase.analise_integrada,
);
conferir(
  "sem dump de anamnese no relatório/PDF",
  !/história fictícia|medicamento fictício|suplemento fictício|alergia fictícia|sono irregular|mais energia|Queixas principais:|História clínica|Medicamentos em uso:|Objetivo:/i.test(
    JSON.stringify(modelo.secoesBase),
  ),
  JSON.stringify(modelo.secoesBase),
);
conferir(
  "conduta pronta para avaliação dela, sem deixar para o médico",
  modelo.secoesBase.pontos_medica.includes("Suportes do banco") && !/reduzir em direção|elevar em direção/.test(modelo.secoesBase.pontos_medica) &&
    modelo.secoesBase.pontos_medica.includes("Vitamina D") &&
    !/alinhar conduta|equipe médica|encaminhamento/i.test(JSON.stringify(modelo.secoesBase)) &&
    SECOES_RELATORIO_MODELO.find((secao) => secao.id === "pontos_medica").titulo ===
      "Pontos de atenção e conduta",
  modelo.secoesBase.pontos_medica,
);
conferir(
  "palavra anamnese não aparece no relatório gerado",
  !/anamnese/i.test(JSON.stringify(modelo.secoesBase)),
  JSON.stringify(modelo.secoesBase),
);
const textoAntigoManual = [
  "Texto manual dela, preservar.",
  "Anamnese resumida:",
  "Queixas principais: dump antigo",
  "História clínica: dump antigo",
  "Medicamentos em uso: dump antigo",
  "",
  "- **Vitamina D:** 32 ng/mL (faixa 50–70 ng/mL) — alinhar conduta com a equipe médica.",
  "As queixas relatadas (cansaço fictício) conversam com os marcadores alterados.",
].join("\n");
const textoAntigoLimpo = limparTextoRelatorio(textoAntigoManual);
conferir(
  "relatório antigo: dump e frase saem, manual e correlação ficam",
  textoAntigoLimpo.includes("Texto manual dela, preservar.") &&
    textoAntigoLimpo.includes("conduta proposta para sua avaliação") &&
    textoAntigoLimpo.includes("queixas relatadas") &&
    !/anamnese|dump antigo|alinhar conduta|equipe médica/i.test(textoAntigoLimpo),
  textoAntigoLimpo,
);
const antigoAberto = preencherSecoesRelatorio(
  { ...modelo.secoesBase, analise_integrada: textoAntigoManual },
  modelo.secoesBase,
  modelo.secoesBase,
);
conferir(
  "abrir antigo limpa seção editada sem apagar o resto dela",
  antigoAberto.analise_integrada === textoAntigoLimpo,
  antigoAberto.analise_integrada,
);
const antigoRegenerado = mesclarRegeneracao(
  { ...modelo.secoesBase, analise_integrada: textoAntigoManual },
  modelo.secoesBase,
  modelo.secoesBase,
);
conferir(
  "regenerar não reintroduz dump nem frase, preservando manual",
  antigoRegenerado.secoes.analise_integrada === textoAntigoLimpo &&
    antigoRegenerado.preservadas.includes("analise_integrada"),
  antigoRegenerado.secoes.analise_integrada,
);
conferir(
  "sugestões limpas, sem texto de sistema",
  !/dose é gerada|prescrição automática/i.test(modelo.secoesBase.sugestoes_suplementacao),
  modelo.secoesBase.sugestoes_suplementacao,
);
conferir(
  "reavaliação editável sem prazo automático",
  modelo.secoesBase.reavaliacao.includes("próxima coleta"),
);

const linhas = modelo.gruposTabela.flatMap((g) => g.linhas);
const vitaminaD = linhas.find((l) => l.marcadorId === "vitamina-d3-25-hidroxi");
conferir(
  "tabela evolutiva com números travados dos dados",
  vitaminaD?.valores["coleta-1"].texto.includes("62") &&
    vitaminaD?.valores["coleta-2"].texto.includes("38") &&
    vitaminaD.leitura.includes("Piorou"),
  JSON.stringify(vitaminaD),
);
const estradiol = linhas.find((l) => l.marcadorId === "estradiol");
conferir(
  "marcador de uma coleta não some da tabela",
  Boolean(estradiol?.valores["coleta-2"]) && !estradiol?.valores["coleta-1"],
);
conferir(
  "tabela limpa: faixa só números, valor com classe de cor",
  Boolean(vitaminaD) &&
    !proibidos.test(vitaminaD.faixaTexto + vitaminaD.leitura) &&
    vitaminaD.valores["coleta-2"].classe === "fora" &&
    vitaminaD.valores["coleta-1"].classe === "dentro",
  JSON.stringify(vitaminaD),
);
conferir(
  "razão TG/HDL evoluindo",
  modelo.comparativo.razoes.some((r) => r.nome.includes("triglicerídeos/HDL")),
);

// Regeneração preserva edição manual e atualiza o resto.
const editadas = {
  ...modelo.secoesBase,
  plano_alimentar: "Plano escrito por ela, fictício.",
};
conferir(
  "edição manual detectada",
  secoesEditadasManualmente({ secoes: editadas, secoes_base: modelo.secoesBase }).join() ===
    "plano_alimentar",
);
const novaBase = { ...modelo.secoesBase, plano_alimentar: "Base nova", alertas: "Alerta novo" };
const mesclado = mesclarRegeneracao(editadas, modelo.secoesBase, novaBase);
conferir(
  "regenerar preserva edição e atualiza seção não editada",
  mesclado.secoes.plano_alimentar === "Plano escrito por ela, fictício." &&
    mesclado.secoes.alertas === "Alerta novo" &&
    mesclado.preservadas.join() === "plano_alimentar",
);

const baseAntiga = { ...modelo.secoesBase, alertas: "texto antigo poluído" };
const migradas = preencherSecoesRelatorio(
  { ...baseAntiga, plano_alimentar: "edição dela" },
  { ...modelo.secoesBase, alertas: "resumo limpo novo" },
  baseAntiga,
);
conferir(
  "relatório antigo não editado ganha texto limpo; edição dela fica",
  migradas.alertas === "resumo limpo novo" && migradas.plano_alimentar === "edição dela",
  JSON.stringify(migradas.alertas),
);

const mensagem = montarMensagemCompartilhamento({
  pacienteNome: paciente.nome,
  periodoTexto: modelo.periodoTexto,
});
conferir(
  "mensagem de compartilhamento sem valores de exame",
  !/\b(62|38|85)\b/.test(mensagem.texto) && mensagem.texto.includes("anexar o PDF"),
  mensagem.texto,
);

const config = normalizarConfigDocumento({ profissional_nome: "  Nome Fictício  " });
conferir(
  "configuração com padrão verde e nome aparado",
  config.cabecalho_nome.includes("NutriExpert") && config.profissional_nome === "Nome Fictício",
);

if (falhas) {
  console.error(`${falhas} teste(s) falharam`);
  process.exit(1);
}
console.log("Todos os testes do relatório modelo passaram.");
