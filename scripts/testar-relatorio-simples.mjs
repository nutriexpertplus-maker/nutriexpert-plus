// Testes puros do relatório simples/fácil de encontrar, dados fictícios.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-relatorio-simples";
mkdirSync(`${destino}/lib`, { recursive: true });
mkdirSync(`${destino}/data`, { recursive: true });
cpSync(`${raiz}data/banco-marcadores-camadas.json`, `${destino}/data/banco-marcadores-camadas.json`);
cpSync(`${raiz}data/ativos.json`, `${destino}/data/ativos.json`);

const ts = createRequire(import.meta.url)("typescript");
for (const nome of [
  "texto", "quartis", "marcadores", "ativos", "anamnese", "paciente-area",
  "ciclo", "fase-b", "comparativo", "plano-alimentar", "relatorio-modelo",
  "relatorio-simples",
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

const require = createRequire(import.meta.url);
const simples = require(`${destino}/lib/relatorio-simples.js`);
const modelo = require(`${destino}/lib/relatorio-modelo.js`);

let falhas = 0;
function ok(condicao, nome) {
  if (!condicao) { falhas++; console.error(`FALHOU: ${nome}`); }
  else console.log(`ok: ${nome}`);
}

const analises = [
  { id: "a1", paciente_id: "p1", data_coleta: "2025-01-10", created_at: "2025-01-10T10:00:00Z" },
  { id: "a2", paciente_id: "p1", data_coleta: "2026-01-10", created_at: "2026-01-10T10:00:00Z" },
  { id: "a3", paciente_id: "p2", data_coleta: null, created_at: "2026-02-01T10:00:00Z" },
];
ok(simples.ordenarAnalisesRecentes(analises)[0].id === "a3", "recentes primeiro");
ok(simples.relatorioRecentePorPaciente(analises).get("p1").id === "a2", "recente por paciente");
ok(simples.classificacaoAutomatica({ situacao: "dentro_funcional", valor: 1, valorTexto: null }) === "Adequado", "classificação adequada");
ok(simples.classificacaoAutomatica({ situacao: "qualitativo", valor: null, valorTexto: "Negativo" }) === "Negativo", "classificação qualitativa");
ok(simples.validarEdicaoResultado({ valorTextoDigitado: "4,5", unidade: "g/dL", referenciaTexto: "", classificacao: "Baixo" }).valor === 4.5, "edição vírgula");
ok(simples.validarEdicaoResultado({ valorTextoDigitado: "5.200", unidade: "/mm3", referenciaTexto: "", classificacao: "Normal" }).valor === 5200, "edição milhar");
ok(simples.validarEdicaoResultado({ valorTextoDigitado: "", unidade: "", referenciaTexto: "", classificacao: "Normal" }).erro, "edição vazia recusada");
ok(simples.GUIA_RELATORIO.join(" ").includes("Abrir relatório"), "guia clique a clique");

const base = Object.fromEntries(modelo.SECOES_RELATORIO_MODELO.map((s) => [s.id, `base ${s.id}`]));
const completas = modelo.preencherSecoesRelatorio({ alertas: "meu texto" }, base);
ok(completas.alertas === "meu texto" && completas.injetaveis && completas.peptideos, "relatório antigo ganha abas novas sem apagar");

// Telas: caminho fácil presente onde ela procura.
const pacientes = readFileSync(`${raiz}components/Pacientes.tsx`, "utf8");
const detalhe = readFileSync(`${raiz}components/DetalhePaciente.tsx`, "utf8");
const dashboard = readFileSync(`${raiz}components/DashboardResumo.tsx`, "utf8");
const relatorio = readFileSync(`${raiz}components/RelatorioAnalise.tsx`, "utf8");
ok(pacientes.includes("Abrir relatório") && pacientes.includes("Procurando um relatório?"), "Pacientes com Abrir relatório e guia");
ok(detalhe.includes("Exames e Relatórios") && detalhe.includes("Baixar PDF"), "ficha aba Exames e Relatórios com PDF");
ok(dashboard.includes("Relatórios recentes") && dashboard.includes("Abrir relatório"), "Dashboard relatórios recentes");
for (const aba of ["Marcadores", "Resumo", "Plano Alimentar", "Suplementação", "Injetáveis", "Peptídeos"]) {
  ok(relatorio.includes(`rotulo: "${aba}"`), `aba de edição ${aba}`);
}
ok(relatorio.includes("Salvar") && relatorio.includes("CLASSIFICACOES_RESULTADO"), "marcador editável com classificação");
ok(!readFileSync(`${raiz}components/RelatorioModelo.tsx`, "utf8").includes("window.confirm"), "sem confirmação nativa");

if (falhas) { console.error(`${falhas} falha(s)`); process.exit(1); }
console.log("Todos os testes do relatório simples passaram.");
