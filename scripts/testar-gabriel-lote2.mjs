// Testes puros do lote 2 do curso Gabriel de Carvalho (anamnese):
// QRM pontuado por seção com destaque e faixas de referência do
// curso, questionários dirigidos opcionais (sono, síndrome
// fúngica, hiperpermeabilidade, toxinas, Bristol), compatibilidade
// com as 78 perguntas e com o link público (validação, mescla só
// ao aplicar, revisão), correlação queixa × marcador alterado e
// foto funcional por sistemas. Sem rede, sem paciente.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-gabriel-lote2";
mkdirSync(`${destino}/lib`, { recursive: true });
mkdirSync(`${destino}/data`, { recursive: true });
cpSync(`${raiz}data/banco-marcadores-camadas.json`, `${destino}/data/banco-marcadores-camadas.json`);
cpSync(`${raiz}data/ativos.json`, `${destino}/data/ativos.json`);

const ts = createRequire(import.meta.url)("typescript");
for (const nome of [
  "texto", "quartis", "marcadores", "ativos", "anamnese", "paciente-area",
  "ciclo", "fase-b", "comparativo", "plano-alimentar", "meus-protocolos",
  "modelo-murilo-intestinal", "modelos-gabriel-carvalho", "matriz-sistemas", "qrm", "anamnese-link",
  "relatorio-modelo",
]) {
  const fonte = readFileSync(`${raiz}lib/${nome}.ts`, "utf8");
  const saida = ts
    .transpileModule(fonte, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    })
    .outputText.replace(/require\("@\/lib\/([a-z-]+)"\)/g, 'require("./$1")')
    .replace(/require\("@\/data\/([a-z-]+)\.json"\)/g, 'require("../data/$1.json")');
  writeFileSync(`${destino}/lib/${nome}.js`, saida);
}

const req = createRequire(import.meta.url);
const { SECOES_ANAMNESE, TOTAL_PERGUNTAS_ANAMNESE, progressoAnamnese } =
  req(`${destino}/lib/anamnese.js`);
const {
  SECOES_QRM, TOTAL_ITENS_QRM, QUESTIONARIOS_DIRIGIDOS, pontuarQrm,
  leituraTotalQrm, pontuarDirigidos, limparRespostasQuestionario,
  linhasCorrelacaoQrm, montarFotoFuncional,
} = req(`${destino}/lib/qrm.js`);
const { validarRespostasPublicas, mesclarRespostasAnamnese, respostasPorSecao } =
  req(`${destino}/lib/anamnese-link.js`);
const { buscarMarcador } = req(`${destino}/lib/marcadores.js`);
const { TERMOS_FORA_DO_PDF } = req(`${destino}/lib/relatorio-modelo.js`);

let falhas = 0;
function conferir(rotulo, condicao, detalhe = "") {
  if (condicao) console.log(`ok - ${rotulo}`);
  else { falhas++; console.error(`FALHOU - ${rotulo} ${detalhe}`); }
}

// Estrutura e compatibilidade com a anamnese existente.
conferir("anamnese de 78 perguntas intacta", TOTAL_PERGUNTAS_ANAMNESE === 78);
conferir("QRM com 15 seções por sistema corporal e itens 0–4",
  SECOES_QRM.length === 15 && TOTAL_ITENS_QRM >= 60 &&
  SECOES_QRM.every((s) => s.perguntas.every((p) => p.tipo === "pontuacao_qrm" && p.id.startsWith("qrm_"))));
const idsTodos = [
  ...SECOES_ANAMNESE.flatMap((s) => s.perguntas.map((p) => p.id)),
  ...SECOES_QRM.flatMap((s) => s.perguntas.map((p) => p.id)),
  ...QUESTIONARIOS_DIRIGIDOS.flatMap((s) => s.perguntas.map((p) => p.id)),
];
conferir("ids únicos entre anamnese, QRM e dirigidos",
  new Set(idsTodos).size === idsTodos.length);
conferir("5 questionários dirigidos opcionais",
  QUESTIONARIOS_DIRIGIDOS.map((q) => q.id).join(",") ===
    "dir-sono,dir-fungica,dir-permeabilidade,dir-toxinas,dir-bristol");
conferir("progresso das 78 não conta QRM/dirigidos",
  progressoAnamnese({ versao: 1, respostas: { qrm_digestao_gases: "4", dir_bristol_tipo: "Tipo 4 — formato de salsicha ou cobra, liso e macio" } }).respondidas === 0);

// Pontuação do QRM: seção, destaque do curso e faixas do total.
const respostasQrm = {
  qrm_digestao_distensao: "4", qrm_digestao_gases: "3",
  qrm_digestao_azia_refluxo: "3", qrm_digestao_prisao_ventre: "2",
  qrm_energia_fadiga: "4", qrm_energia_sonolencia: "1",
  qrm_cabeca_dor_cabeca: "1", qrm_cabeca_tontura: "1",
  qrm_cabeca_pressao_cabeca: "1", qrm_cabeca_enxaqueca: "1",
};
const qrm = pontuarQrm(respostasQrm);
const digestao = qrm.secoes.find((s) => s.id === "qrm-digestao");
const cabeca = qrm.secoes.find((s) => s.id === "qrm-cabeca");
conferir("pontuação por seção soma os itens 0–4",
  digestao.pontos === 12 && digestao.maximo === 32 && qrm.total === 21);
conferir("destaque: ≥10 pontos na seção ou 4 itens marcados",
  digestao.destaque === true && cabeca.pontos === 4 && cabeca.marcados === 4 && cabeca.destaque === true);
conferir("maior carga ordenada da maior para a menor",
  qrm.maiorCarga[0].id === "qrm-digestao" && qrm.maiorCarga[1].id === "qrm-energia");
conferir("faixas do total seguem a referência do curso, sem diagnóstico",
  leituraTotalQrm(19).includes("baixa") && leituraTotalQrm(25).includes("moderada") &&
  leituraTotalQrm(31).includes("alta") && leituraTotalQrm(41).includes("muito alta") &&
  leituraTotalQrm(101).includes("extrema") &&
  !/certeza|diagnóstico de|hipersensibilidade confirmada/i.test(leituraTotalQrm(101)));
conferir("QRM vazio não pontua nem destaca",
  pontuarQrm({}).respondido === false && pontuarQrm(null).total === 0);
conferir("valor fora de 0–4 é ignorado na pontuação",
  pontuarQrm({ qrm_digestao_gases: "9", qrm_digestao_distensao: "x" }).respondido === false);

// Dirigidos: soma, contagem, Bristol e toxinas separados.
const dirigidos = pontuarDirigidos({
  dir_sono_demora_pegar: "4", dir_sono_acorda_noite: "3", dir_sono_acorda_cansado: "2",
  dir_fungica_candidiase_recorrente: "Sim", dir_fungica_vontade_doce: "Sim",
  dir_fungica_micose: "Não",
  dir_toxinas_sinal_cheiros: "Sim", dir_toxinas_sinal_gosto_metalico: "Sim",
  dir_toxinas_exp_mofo: "Sim",
  dir_bristol_tipo: "Tipo 2 — formato de salsicha, mas irregular e duro",
});
const sono = dirigidos.find((d) => d.id === "dir-sono");
const fungica = dirigidos.find((d) => d.id === "dir-fungica");
const toxinas = dirigidos.find((d) => d.id === "dir-toxinas");
const bristol = dirigidos.find((d) => d.id === "dir-bristol");
const permeabilidade = dirigidos.find((d) => d.id === "dir-permeabilidade");
conferir("sono soma 0–4 e destaca itens 3–4",
  sono.pontos === 9 && sono.maximo === 12 && sono.destaques.length === 2);
conferir("fúngica conta sinais presentes, sem diagnóstico",
  fungica.pontos === 2 && fungica.destaques.length === 2);
conferir("toxinas separa sinais de exposições",
  toxinas.toxinas.sinais === 2 && toxinas.toxinas.exposicoes === 1 &&
  toxinas.toxinas.sinaisTotal === 6);
conferir("Bristol lê o tipo escolhido",
  bristol.bristol.tipo === 2 && bristol.bristol.leitura.includes("ressecadas"));
conferir("dirigido não respondido fica opcional e zerado",
  permeabilidade.respondido === false && permeabilidade.pontos === 0);

// Limpeza/validação: dados antigos preservados, inválidos fora.
const limpas = limparRespostasQuestionario({
  queixa_principal: "Cansaço",
  qrm_digestao_gases: "3",
  qrm_digestao_distensao: "9",
  dir_bristol_tipo: "Tipo 9 — inventado",
  dir_fungica_micose: "Talvez",
  id_desconhecido: "x",
});
conferir("limpeza mantém 78 + blocos válidos e descarta inválidos",
  limpas.queixa_principal === "Cansaço" && limpas.qrm_digestao_gases === "3" &&
  !("qrm_digestao_distensao" in limpas) && !("dir_bristol_tipo" in limpas) &&
  !("dir_fungica_micose" in limpas) && !("id_desconhecido" in limpas));

const envioPublico = validarRespostasPublicas({
  queixa_principal: "Intestino preso",
  qrm_digestao_prisao_ventre: "4",
  dir_bristol_tipo: "Tipo 1 — bolinhas duras e separadas, difíceis de eliminar",
});
conferir("link público aceita QRM e dirigidos válidos",
  envioPublico.ok && envioPublico.respostas.qrm_digestao_prisao_ventre === "4");
conferir("link público rejeita pontuação fora de 0–4 e id desconhecido",
  validarRespostasPublicas({ qrm_digestao_gases: "5" }).ok === false &&
  validarRespostasPublicas({ qrm_inventado: "1" }).ok === false);
const mescladas = mesclarRespostasAnamnese(
  { queixa_principal: "Antiga", qrm_energia_fadiga: "2" },
  envioPublico.respostas,
);
conferir("aplicar mescla sem apagar o que já estava na ficha",
  mescladas.queixa_principal === "Intestino preso" &&
  mescladas.qrm_energia_fadiga === "2" &&
  mescladas.qrm_digestao_prisao_ventre === "4");
const revisao = respostasPorSecao(envioPublico.respostas);
conferir("revisão do link mostra QRM com pontuação legível",
  revisao.some((s) => s.titulo === "Digestão e intestino" &&
    s.itens.some((i) => i.texto.startsWith("4 — "))));

// Correlação queixa × marcador alterado e foto funcional.
const marcadorAssimilacao = buscarMarcador("akkermansia-muciniphila");
const linhas = linhasCorrelacaoQrm(respostasQrm, [{ marcador: marcadorAssimilacao }]);
conferir("correlação cruza seção em destaque com alterado do mesmo sistema",
  linhas.length === 1 && linhas[0].includes("Assimilação") &&
  linhas[0].includes("digestão e intestino (12 pontos)") &&
  linhas[0].includes(marcadorAssimilacao.nome));
conferir("correlação é texto limpo para o PDF baixado",
  !TERMOS_FORA_DO_PDF.some((termo) => linhas.join(" ").toLowerCase().includes(termo)));
conferir("sem QRM ou sem alterados, correlação vazia",
  linhasCorrelacaoQrm({}, [{ marcador: marcadorAssimilacao }]).length === 0 &&
  linhasCorrelacaoQrm(respostasQrm, []).length === 0);

const foto = montarFotoFuncional(
  { ...respostasQrm, dir_bristol_tipo: "Tipo 2 — formato de salsicha, mas irregular e duro" },
  [{ marcador: marcadorAssimilacao }],
);
const assimilacao = foto.find((l) => l.sistemaId === "assimilacao");
const mental = foto.find((l) => l.sistemaId === "mental-emocional");
conferir("foto funcional junta QRM, dirigido e alterados por sistema",
  foto.length === 8 && assimilacao.qrmPontos === 12 &&
  assimilacao.dirigidos.some((d) => d.resumo.includes("Bristol tipo 2")) &&
  assimilacao.alterados.includes(marcadorAssimilacao.nome));
conferir("sistema sem dados aparece vazio, sem inventar marcador",
  mental.alterados.length === 0 && mental.qrmPontos === 0);

if (falhas) {
  console.error(`\n${falhas} teste(s) do lote 2 falharam.`);
  process.exit(1);
}
console.log("\nTodos os testes do lote 2 (anamnese) passaram.");
