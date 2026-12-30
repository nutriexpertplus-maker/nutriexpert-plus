// Teste do fluxo um exame por vez + juntar depois, só lógica pura
// e dados fictícios: cobertura visível, esperado e não encontrado,
// fila conferindo um a um, gerar individual sem travar pelo outro,
// seleção/conjunto/desfazer/regenerar, perfil por laboratório,
// tabela sem corte (partes, faixa repetida, celular/PDF) e OCR
// focado com passadas extras. Transpila lib/ para /tmp, sem rede.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-um-a-um";
mkdirSync(`${destino}/lib`, { recursive: true });
mkdirSync(`${destino}/data`, { recursive: true });
cpSync(`${raiz}data/banco-marcadores-camadas.json`, `${destino}/data/banco-marcadores-camadas.json`);
cpSync(`${raiz}data/ativos.json`, `${destino}/data/ativos.json`);

const ts = createRequire(import.meta.url)("typescript");
for (const nome of [
  "texto", "quartis", "marcadores", "ativos", "anamnese", "paciente-area",
  "ciclo", "fase-b", "comparativo", "plano-alimentar", "meus-protocolos", "modelo-murilo-intestinal", "modelos-gabriel-carvalho", "matriz-sistemas", "qrm", "relatorio-modelo",
  "laudo-ocr", "laudo-pdf", "laudo-lote", "rascunho-analise", "analise-um-a-um",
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

const req = createRequire(import.meta.url);
const um = req(`${destino}/lib/analise-um-a-um.js`);
const lote = req(`${destino}/lib/laudo-lote.js`);
const modelo = req(`${destino}/lib/relatorio-modelo.js`);

let falhas = 0;
let total = 0;
function ok(condicao, nome, detalhe = "") {
  total++;
  if (condicao) console.log(`ok - ${nome}`);
  else {
    falhas++;
    console.error(`FALHOU - ${nome} ${detalhe}`);
  }
}

function item(marcadorId, decisao) {
  return {
    item: { id: `i-${marcadorId}`, marcador_id: marcadorId, nome_extraido: marcadorId, trecho: `${marcadorId} 10`, valor: 10, valor_texto: null, unidade: "g/dL", referencia_laudo: null, observacoes: [] },
    valorTexto: "10",
    unidade: "g/dL",
    decisao,
    arquivoNome: "exame-ficticio.pdf",
  };
}
function coleta(id, titulo, conferencia, resultados = []) {
  return {
    id, titulo, origem: "anexo", dataColeta: "2026-01-10", laboratorio: "Lab Fictício",
    situacaoCiclo: "menopausa", dum: "", resultados, conferencia, auditoriaItens: [],
    laudos: [{
      arquivo_nome: titulo, arquivo_tamanho_bytes: 1000, origem: "pdf_escaneado",
      paginas: 2, confianca_media: 80, data_coleta_extraida: "2026-01-10",
      laboratorio_extraido: "Lab Fictício",
      nao_reconhecidos: ["Exame Misterioso 42"],
      descartados: [{ trecho: "nota interpretativa", motivo: "não é linha de resultado" }],
      itens_reconhecidos: conferencia.length, passadas_ocr: 3,
    }],
  };
}

// Cobertura visível + esperado e não encontrado (hemograma parcial)
const parcial = coleta("c1", "hemograma.pdf", [
  item("hemoglobina", "aceito"), item("hematocrito", "aceito"),
  item("hemacias", "pendente"), item("rdw", "recusado"),
], [{ marcador_id: "hemoglobina", valor: 12, valor_texto: null, unidade: "g/dL" }]);
const cobertura = um.coberturaDaColeta(parcial);
ok(cobertura.reconhecidos === 4 && cobertura.aceitos === 2 && cobertura.pendentes === 1 && cobertura.recusados === 1, "cobertura conta reconhecidos/aceitos/pendentes/recusados");
ok(cobertura.naoReconhecidos.length === 1 && cobertura.descartados[0].motivo.length > 0, "não reconhecidos e descartados com motivo aparecem");
ok(cobertura.esperadosNaoEncontrados.some((e) => e.id === "vcm"), "esperado e não encontrado nomeia o VCM");
ok(!cobertura.esperadosNaoEncontrados.some((e) => e.id === "hemoglobina"), "marcador presente não entra como esperado faltante");
ok(cobertura.texto.includes("esperado e não encontrado"), "texto da cobertura é visível e direto");

// Fila um a um: próximo é quem aguarda; pronto não trava
const pronta = coleta("c2", "lipidios.pdf", [item("colesterol-total", "aceito")],
  [{ marcador_id: "colesterol-total", valor: 180, valor_texto: null, unidade: "mg/dL" }]);
const fila = um.resumoFilaUmAUum([pronta, parcial]);
ok(fila.total === 2 && fila.prontas === 1 && fila.aguardando === 1 && fila.proximaId === "c1", "fila um a um aponta o próximo exame");
ok(fila.texto.includes("Fila um a um"), "fila se explica na tela");

// Gerar um exame não é bloqueado pela pendência do outro
const bloqueios = lote.bloqueiosParaConferir([pronta, parcial], "Feminino");
const doGrupoPronto = bloqueios.filter((b) => !b.coletaId || b.coletaId === "c2");
ok(bloqueios.length > 0 && doGrupoPronto.length === 0, "pendência de um exame não trava gerar o outro");

// Conjunto: criar, desatualizar, regenerar, desfazer sem apagar individuais
const paciente = {
  id: "p1", user_id: "u1", nome: "Paciente Fictícia", data_nascimento: "1980-01-01",
  sexo: "Feminino", telefone: null, email: null, observacoes: null, anamnese: {},
  created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
};
function analise(id, data, valor) {
  return {
    id, user_id: "u1", paciente_id: "p1", data_coleta: data, laboratorio: "Lab Fictício",
    servicos: ["exame"], status: "rascunho", relatorio_texto: "",
    created_at: `${data}T00:00:00Z`, updated_at: `${data}T00:00:00Z`, _valor: valor,
  };
}
const a1 = analise("a1", "2024-04-04", 10);
const a2 = analise("a2", "2025-03-17", 11);
const a3 = analise("a3", "2026-12-22", 12);
const conjunto = um.criarRelatorioConjunto({ id: "conj1", analises: [a1, a3], servicos: ["exame"] });
ok(conjunto.analise_ids.join() === "a1,a3", "conjunto guarda só a seleção dela");
ok(!um.conjuntoDesatualizado(conjunto, [a1, a2, a3]), "conjunto nasce atualizado");
const a3Corrigida = { ...a3, updated_at: "2026-12-30T00:00:00Z" };
ok(um.conjuntoDesatualizado(conjunto, [a1, a3Corrigida]), "correção numa individual marca o conjunto desatualizado");
const regenerado = um.regenerarRelatorioConjunto(conjunto, [a1, a3Corrigida]);
ok(!um.conjuntoDesatualizado(regenerado, [a1, a3Corrigida]), "regenerar atualiza sem reconferir");
ok(um.desfazerRelatorioConjunto([conjunto], "conj1").length === 0, "desfazer remove só o conjunto");

// Relatório individual só com o exame; conjunto só com a seleção
function resultado(analiseId, valor) {
  return { id: `r-${analiseId}`, user_id: "u1", analise_id: analiseId, marcador_id: "hemoglobina", valor, valor_texto: null, unidade: "g/dL", created_at: "2026-01-01T00:00:00Z" };
}
const resultados = [resultado("a1", 10), resultado("a2", 11), resultado("a3", 12)];
const individual = modelo.gerarRelatorioModelo({ paciente, analise: a3, analises: [a3], resultados: resultados.filter((r) => r.analise_id === "a3") });
ok(individual.comparativo.coletas.length === 1, "relatório individual tem só o exame dele");
const conjuntoGerado = modelo.gerarRelatorioModelo({ paciente, analise: a3, analises: [a1, a3], resultados });
ok(conjuntoGerado.comparativo.coletas.map((c) => c.analiseId).join() === "a1,a3", "relatório conjunto tem só as datas selecionadas");
const linha = conjuntoGerado.gruposTabela.flatMap((g) => g.linhas).find((l) => l.marcadorId === "hemoglobina");
ok(linha && linha.faixaTexto.length > 0 && linha.valores.a1 && linha.valores.a3 && !linha.valores.a2, "tabela do conjunto com faixa e valores só da seleção");

// Tabela sem corte: 5 datas viram partes com faixa repetida
const partes = um.dividirColetasParaTabela([1, 2, 3, 4, 5]);
ok(partes.length === 2 && partes[0].length === 4 && partes[1].length === 1, "5 datas dividem em tabelas sem corte");
ok(um.dividirColetasParaTabela([1, 2]).length === 1, "poucas datas ficam numa tabela só");

// Perfil por laboratório: padrão sem valores
const perfis = um.atualizarPerfisLaboratorio([], "Lab Fictício", [{
  marcador_id: "hemoglobina", nome_extraido: "Hemoglobina", trecho: "x",
  extraido: { valor: 10, valor_texto: null, unidade: "g/di" },
  confirmado: { valor: 10, valor_texto: null, unidade: "g/dL" },
  decisao: "aceito_corrigido", referencia_laudo: null, observacoes: [],
}]);
ok(perfis[0].exames_conferidos === 1 && perfis[0].itens_corrigidos === 1, "perfil do laboratório aprende com a conferência");
ok(perfis[0].padroes[0].includes("g/di") && !JSON.stringify(perfis).includes("10"), "perfil guarda padrão de unidade, nunca valor");

// Tela/PDF/OCR: presença das proteções no código
const fluxo = readFileSync(`${raiz}components/FluxoNovaAnalise.tsx`, "utf8");
const ficha = readFileSync(`${raiz}components/DetalhePaciente.tsx`, "utf8");
const relatorio = readFileSync(`${raiz}components/RelatorioModelo.tsx`, "utf8");
const css = readFileSync(`${raiz}app/globals.css`, "utf8");
const ocr = readFileSync(`${raiz}lib/laudo-ocr.ts`, "utf8");
ok(fluxo.includes("Gerar análise deste exame") && fluxo.includes("Cobertura deste exame"), "fluxo gera um a um com cobertura na tela");
ok(fluxo.includes("Esperado e não encontrado neste exame"), "esperado faltante aparece com lançamento à mão");
ok(ficha.includes("Gerar análise completa e temporal") && ficha.includes("Desfazer seleção"), "ficha seleciona, junta e desfaz sem apagar individuais");
ok(relatorio.includes("dividirColetasParaTabela") && relatorio.includes("relatorio-col-faixa"), "tabela dividida com coluna Faixa própria");
ok(css.includes("position: sticky") && css.includes("attr(data-rotulo)"), "faixa fixa na rolagem e cartões no celular");
ok(css.includes("table-layout: fixed"), "PDF dimensionado para a página, sem corte");
ok(ocr.includes("variantes: (false | number)[] = [false, 170]") && ocr.includes("melhor < 85"), "OCR focado: duas passadas sempre, terceira se fraco");

console.log(`\n${total - falhas}/${total} testes do um a um passando.`);
if (falhas) process.exit(1);
