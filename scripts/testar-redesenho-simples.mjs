// Redesenho simples (30/12/2026): cinco itens separados, objetivos
// marcáveis, exame um a um no histórico e temporal escolhendo itens.
// Só lógica pura + dados fictícios + presença nas telas.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-redesenho-simples";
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
  "rascunho-analise",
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
const faseB = req(`${destino}/lib/fase-b.js`);
const modelo = req(`${destino}/lib/relatorio-modelo.js`);
const umAUum = req(`${destino}/lib/analise-um-a-um.js`);
const rascunho = req(`${destino}/lib/rascunho-analise.js`);

let falhas = 0, total = 0;
function ok(condicao, nome) {
  total++;
  if (condicao) console.log(`ok - ${nome}`);
  else { falhas++; console.error(`FALHOU - ${nome}`); }
}

// Cinco itens, plano e oral separados.
ok(faseB.SERVICOS_ANALISE.map((s) => s.titulo).join("|") ===
  "Análise de Exame Laboratorial|Plano Alimentar|Suplementação Oral|Suplementação Injetável|Peptídeos",
  "cinco itens com plano e oral separados");
ok(modelo.secoesDoRelatorio(["plano_alimentar"]).join() === "plano_alimentar", "só plano: só plano");
ok(modelo.secoesDoRelatorio(["suplementacao_oral"]).join() === "sugestoes_suplementacao", "só oral: só oral");
ok(faseB.normalizarServicos(["plano"]).join() === "plano_alimentar,suplementacao_oral",
  "legado plano vira os dois, sem perder análise antiga");
ok(modelo.secoesDoRelatorio(["plano"]).join() === "sugestoes_suplementacao,plano_alimentar",
  "legado plano mantém as duas seções");

// Objetivos marcáveis: a lista pedida, 20 itens.
ok(faseB.OBJETIVOS_PACIENTE.length === 20, "20 objetivos marcáveis");
for (const rotulo of ["Perda de peso", "Ganho de massa magra", "Saúde intestinal",
  "Desinflamação", "Saúde hormonal", "Melhora do sono", "Fertilidade"]) {
  ok(faseB.OBJETIVOS_PACIENTE.some((o) => o.rotulo === rotulo), `objetivo ${rotulo}`);
}
ok(faseB.normalizarObjetivos(["fertilidade", "x", "perda-de-peso", "fertilidade"]).join() ===
  "perda-de-peso,fertilidade", "objetivos normalizados sem inventar");

// Rascunho antigo (sem objetivos, serviço legado) continua abrindo.
const antigo = rascunho.interpretarRascunho({
  versao: 1, id: "r1", pacienteId: "p1", pacienteNome: "Fictícia", etapa: 3,
  servicos: ["exame", "plano"], coletaAtivaId: "c1",
  coletas: [{ id: "c1", titulo: "exame.pdf", origem: "anexo", dataColeta: "2026-01-01",
    laboratorio: "Lab Fictício", situacaoCiclo: "nao_aplica", dum: "",
    resultados: [], conferencia: [], auditoriaItens: [], laudos: [] }],
  buscaMarcador: "", marcadorEscolhidoId: null, valorTexto: "",
  atualizado_em: "2026-01-01T10:00:00Z",
});
ok(antigo && faseB.normalizarServicos(antigo.servicos).length === 3 &&
  (antigo.objetivos ?? []).length === 0, "rascunho antigo preservado");

// Histórico: dois exames individuais fictícios -> temporal escolhendo itens.
const paciente = {
  id: "p1", nome: "Paciente Fictícia", sexo: "Feminino",
  data_nascimento: "1990-01-01",
  anamnese: { ...faseB.ANAMNESE_VAZIA, queixas_principais: "cansaço fictício",
    medicamentos_em_uso: "não deve ir ao relatório",
    objetivos_paciente: ["energia-disposicao", "saude-intestinal"] },
};
const analises = [
  { id: "a1", paciente_id: "p1", data_coleta: "2026-01-10", laboratorio: "Lab Fictício",
    servicos: ["exame"], status: "concluido", relatorio_texto: "",
    created_at: "2026-01-10T10:00:00Z", updated_at: "2026-01-10T10:00:00Z" },
  { id: "a2", paciente_id: "p1", data_coleta: "2026-06-10", laboratorio: "Lab Fictício",
    servicos: ["exame"], status: "concluido", relatorio_texto: "",
    created_at: "2026-06-10T10:00:00Z", updated_at: "2026-06-10T10:00:00Z" },
];
const resultados = [
  { id: "r1", analise_id: "a1", marcador_id: "vitamina-d3-25-hidroxi", valor: 20, valor_texto: null, unidade: "ng/mL" },
  { id: "r2", analise_id: "a2", marcador_id: "vitamina-d3-25-hidroxi", valor: 30, valor_texto: null, unidade: "ng/mL" },
];
const conjunto = umAUum.criarRelatorioConjunto({
  id: "conj1", analises, servicos: ["exame", "suplementacao_oral"],
  objetivos: ["energia-disposicao"], anamneseRegistrada: true,
});
ok(conjunto.analise_ids.length === 2 && conjunto.servicos.join() === "exame,suplementacao_oral" &&
  conjunto.objetivos.join() === "energia-disposicao" && conjunto.anamnese_registrada,
  "temporal guarda exames, itens escolhidos, objetivos e anamnese");
ok(umAUum.desfazerRelatorioConjunto([conjunto], "conj1").length === 0 &&
  analises.length === 2, "desfazer conjunto não apaga o histórico");

const gerado = modelo.gerarRelatorioModelo({
  paciente, analise: { ...analises[1], servicos: conjunto.servicos, objetivos: conjunto.objetivos },
  analises, resultados,
});
ok(gerado.servicosTexto.includes("Suplementação Oral") &&
  !gerado.servicosTexto.includes("Plano Alimentar"), "temporal só com itens escolhidos");
ok(gerado.objetivosTexto === "Energia e disposição", "objetivos no cabeçalho do temporal");
ok(gerado.secoesBase.analise_integrada.includes("cansaço fictício") &&
  !JSON.stringify(gerado.secoesBase).includes("não deve ir ao relatório"),
  "anamnese só correlacionada pelas queixas, sem despejo");
ok(modelo.secoesDoRelatorio(conjunto.servicos).includes("sugestoes_suplementacao") &&
  !modelo.secoesDoRelatorio(conjunto.servicos).includes("plano_alimentar"),
  "seções do temporal respeitam a escolha");

// Telas: fluxo dentro da paciente e fontes menores.
const fluxo = readFileSync(`${raiz}components/FluxoNovaAnalise.tsx`, "utf8");
const detalhe = readFileSync(`${raiz}components/DetalhePaciente.tsx`, "utf8");
const css = readFileSync(`${raiz}app/globals.css`, "utf8");
ok(!fluxo.includes("OBJETIVOS_PACIENTE.map") && !fluxo.includes("SERVICOS_ANALISE.map"),
  "análise individual sem escolher itens nem objetivos");
ok(fluxo.includes("Salvar exame no histórico") &&
  fluxo.includes("?aba=exames"), "exame salvo volta ao histórico da paciente");
ok(detalhe.includes("Analisar exame") && !detalhe.includes("servicos=exame"),
  "dentro da paciente: analisar um exame");
ok(detalhe.includes("Gerar relatório") &&
  detalhe.includes("Itens para gerar") && detalhe.includes("Objetivos da paciente"),
  "temporal escolhendo itens e objetivos no histórico");
ok(detalhe.includes("aguardando sua revisão") && detalhe.includes("só as queixas serão correlacionadas"),
  "anamnese do link com estado visível");
ok(css.includes(".fluxo-simples") && css.includes("font-size: .9rem") &&
  css.includes(".relatorio-tabela { font-size: .82rem; }"),
  "fontes menores em fluxo, histórico e relatório");

if (falhas) { console.error(`\n${falhas} de ${total} falharam`); process.exit(1); }
console.log(`\n${total}/${total} testes do redesenho simples passaram.`);
