// Correção 30/12/2026: relatório da seleção saía puro ("0
// marcadores") com exames salvos no histórico. Reproduz com dados
// fictícios: vários exames individuais, selecionar todos, gerar.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-relatorio-conjunto";
mkdirSync(`${destino}/lib`, { recursive: true });
mkdirSync(`${destino}/data`, { recursive: true });
cpSync(`${raiz}data/banco-marcadores-camadas.json`, `${destino}/data/banco-marcadores-camadas.json`);
cpSync(`${raiz}data/ativos.json`, `${destino}/data/ativos.json`);
const ts = createRequire(import.meta.url)("typescript");
for (const nome of [
  "texto", "quartis", "marcadores", "ativos", "anamnese", "paciente-area",
  "ciclo", "fase-b", "comparativo", "plano-alimentar", "meus-protocolos",
  "modelo-murilo-intestinal", "modelos-gabriel-carvalho", "matriz-sistemas",
  "qrm", "relatorio-modelo", "laudo-pdf", "laudo-lote", "analise-um-a-um",
]) {
  const fonte = readFileSync(`${raiz}lib/${nome}.ts`, "utf8");
  const saida = ts.transpileModule(fonte, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText
    .replace(/require\("@\/lib\/([a-z-]+)"\)/g, 'require("./$1")')
    .replace(/require\("@\/data\/([a-z-]+)\.json"\)/g, 'require("../data/$1.json")');
  writeFileSync(`${destino}/lib/${nome}.js`, saida);
}
const req = createRequire(import.meta.url);
const modelo = req(`${destino}/lib/relatorio-modelo.js`);
const umAUum = req(`${destino}/lib/analise-um-a-um.js`);

let falhas = 0, total = 0;
function ok(condicao, nome) {
  total++;
  if (condicao) console.log(`ok - ${nome}`);
  else { falhas++; console.error(`FALHOU - ${nome}`); }
}

const paciente = {
  id: "p1", user_id: "u1", nome: "Paciente Fictícia",
  data_nascimento: "1990-01-01", sexo: "Feminino",
  telefone: null, email: null, observacoes: null,
  anamnese: {
    queixas_principais: "cansaço fictício",
    historia_clinica: "não deve ir ao relatório",
    medicamentos_em_uso: "não deve ir ao relatório",
  },
  created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
};
// Seis exames individuais salvos; os dois últimos com a MESMA data
// de coleta (empate que derrubava um no corte "até a atual").
const datas = ["2025-03-10", "2025-06-10", "2025-09-10", "2026-01-10", "2026-04-10", "2026-04-10"];
const analises = datas.map((data, i) => ({
  id: `exame-${i + 1}`, user_id: "u1", paciente_id: "p1",
  data_coleta: data, laboratorio: "Lab Fictício", servicos: ["exame"],
  status: "rascunho", relatorio_texto: "",
  created_at: `2026-12-30T1${i}:00:00Z`, updated_at: `2026-12-30T1${i}:00:00Z`,
}));
function resultado(analiseId, marcadorId, valor, unidade) {
  return {
    id: `${analiseId}-${marcadorId}`, user_id: "u1", analise_id: analiseId,
    marcador_id: marcadorId, valor, valor_texto: null, unidade,
    created_at: "2026-12-30T10:00:00Z",
  };
}
const resultados = [
  resultado("exame-1", "vitamina-d3-25-hidroxi", 62, "ng/mL"),
  resultado("exame-6", "vitamina-d3-25-hidroxi", 32, "ng/mL"),
  resultado("exame-1", "ferritina-serica", 18, "ng/mL"),
  resultado("exame-3", "ferritina-serica", 55, "ng/mL"),
  resultado("exame-2", "triglicerideos", 210, "mg/dL"),
  resultado("exame-5", "triglicerideos", 130, "mg/dL"),
  resultado("exame-4", "hdl-colesterol", 42, "mg/dL"),
  resultado("exame-6", "glicose", 118, "mg/dL"),
  // Marcador só num exame antigo: continua analisado no temporal.
  resultado("exame-1", "tsh-ultrassensivel", 6.5, "mUI/L"),
];
const maisRecente = analises[5];
const gerado = modelo.gerarRelatorioModelo({
  paciente,
  analise: { ...maisRecente, servicos: ["exame", "plano_alimentar", "suplementacao_oral"], objetivos: ["saude-intestinal", "imunidade"] },
  analises,
  resultados,
  incluirTodasAnalises: true,
});
const secoes = gerado.secoesBase;
const textoTodo = Object.values(secoes).join("\n");

ok(!textoTodo.includes("0 marcadores"), "nenhum zero marcador com resultados salvos");
ok(secoes.alertas.includes("6 marcadores em 6 coletas"), "resumo conta marcadores e as 6 coletas selecionadas");
ok(gerado.comparativo.coletas.length === 6, "as 6 coletas entram, mesmo com data empatada");
ok(secoes.alertas.includes("Vitamina D"), "alerta da vitamina D fora da faixa dela (50–70)");
ok(!secoes.analise_integrada.includes("Marcador por marcador:"), "integrada sem repetir a tabela marcador por marcador");
ok(!/melhoraram|pioraram|Leitura por sistemas|Razões calculadas/.test(secoes.analise_integrada), "integrada sem poluição de tendências/matriz/razões");
ok(secoes.analise_integrada.includes("TSH"), "alterado histórico citado em uma linha, sem poluir");
ok(/faixa/.test(secoes.analise_integrada), "faixa governante aparece na leitura");
ok(secoes.analise_integrada.includes("cansaço fictício"), "queixa correlacionada com alterados");
ok(!textoTodo.includes("não deve ir ao relatório"), "anamnese não despejada");
ok(!/anamnese|alinhar conduta|equipe médica|encaminhamento/i.test(textoTodo), "sem anamnese nem deixar conduta para o médico");
ok(secoes.pontos_medica.includes("Suportes do banco") && !/reduzir em direção|elevar em direção/.test(secoes.pontos_medica), "conduta específica, sem frase genérica");
ok(gerado.servicosTexto.includes("Plano Alimentar") && gerado.servicosTexto.includes("Suplementação Oral"), "itens escolhidos no cabeçalho");
ok(gerado.objetivosTexto.length > 0, "objetivos escolhidos no cabeçalho");
const limpo = modelo.limparTextoParaPdf(textoTodo).toLowerCase();
ok(!/provisóri|ryuza|conferência|pendente|fonte/.test(limpo), "PDF sem referências/poluição");
ok(gerado.gruposTabela.flatMap((g) => g.linhas).length === 6, "tabela com os 6 marcadores");

// Exame selecionado sem resultados: bloqueio nomeado, sem gerar vazio.
const vazia = { ...analises[0], id: "exame-vazio", data_coleta: "2026-05-20" };
const bloqueios = umAUum.examesSemResultados([...analises, vazia], resultados);
ok(bloqueios.length === 1 && bloqueios[0].mensagem.includes("20/05/2026"), "bloqueio nomeia o exame sem resultados");
ok(umAUum.examesSemResultados(analises, resultados).length === 0, "com resultados, sem bloqueio");

// Texto montado antes dos dados chegarem se corrige sem apagar edição.
const vazio = modelo.gerarRelatorioModelo({
  paciente, analise: maisRecente, analises, resultados: [], incluirTodasAnalises: true,
}).secoesBase;
ok(vazio.alertas.includes("0 marcadores"), "reproduz o vazio da montagem sem dados");
const editado = { ...vazio, reavaliacao: "Texto dela, não apagar." };
const mesclado = modelo.mesclarRegeneracao(editado, vazio, secoes);
ok(mesclado.secoes.alertas === secoes.alertas, "dados chegando corrigem o texto vazio");
ok(mesclado.secoes.reavaliacao === "Texto dela, não apagar.", "edição manual preservada na correção");

// Telas: conjunto espera resultados; ficha bloqueia antes de gerar.
const conjunto = readFileSync(`${raiz}components/RelatorioConjunto.tsx`, "utf8");
ok(conjunto.indexOf("listarResultadosDeAnalises") < conjunto.indexOf("setPaciente(p)"), "conjunto só monta com resultados em mãos");
ok(conjunto.includes("incluirTodasAnalises"), "conjunto inclui todas as selecionadas");
const detalhe = readFileSync(`${raiz}components/DetalhePaciente.tsx`, "utf8");
ok(detalhe.includes("examesSemResultados(escolhidas, resultados)"), "ficha bloqueia geração com exame vazio");
const editor = readFileSync(`${raiz}components/RelatorioModelo.tsx`, "utf8");
ok(editor.includes("mesclarRegeneracao(atual, base, gerado.secoesBase)"), "editor sincroniza texto com dados novos");

if (falhas) { console.error(`\n${falhas} de ${total} falharam`); process.exit(1); }
console.log(`\n${total}/${total} testes relatório do conjunto passaram.`);
