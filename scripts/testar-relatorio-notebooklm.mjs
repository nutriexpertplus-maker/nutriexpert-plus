// Correção 30/12/2026 (noite): modelo limpo, último exame pesando,
// prescrição com dose do banco, iodo em solução, PDF sem navegador.
// Dados fictícios apenas.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-relatorio-notebooklm";
mkdirSync(`${destino}/lib`, { recursive: true });
mkdirSync(`${destino}/data`, { recursive: true });
cpSync(`${raiz}data/banco-marcadores-camadas.json`, `${destino}/data/banco-marcadores-camadas.json`);
cpSync(`${raiz}data/ativos.json`, `${destino}/data/ativos.json`);
const ts = createRequire(import.meta.url)("typescript");
for (const nome of [
  "texto", "quartis", "marcadores", "ativos", "anamnese", "paciente-area",
  "ciclo", "fase-b", "comparativo", "plano-alimentar", "meus-protocolos",
  "modelo-murilo-intestinal", "modelos-gabriel-carvalho", "matriz-sistemas",
  "qrm", "relatorio-modelo", "pdf-relatorio",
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
const pdf = req(`${destino}/lib/pdf-relatorio.js`);
const ativos = req(`${destino}/lib/ativos.js`);

let falhas = 0, total = 0;
function ok(condicao, nome, detalhe = "") {
  total++;
  if (condicao) console.log(`ok - ${nome}`);
  else { falhas++; console.error(`FALHOU - ${nome} ${detalhe}`); }
}

const paciente = {
  id: "p1", user_id: "u1", nome: "Paciente Fictícia",
  data_nascimento: "1990-01-01", sexo: "Feminino",
  telefone: null, email: null, observacoes: null,
  anamnese: { queixas_principais: "cansaço fictício", historia_clinica: "não vai ao relatório" },
  created_at: "2026-01-01T00:00:00Z", updated_at: "2026-01-01T00:00:00Z",
};
// Datas em formatos mistos e duplicado na última coleta: o resumo
// tem de citar o valor do exame mais recente, nunca o antigo.
const analises = [
  { id: "a1", user_id: "u1", paciente_id: "p1", data_coleta: "10/01/2026", laboratorio: "Lab", servicos: ["exame"], status: "rascunho", relatorio_texto: "", created_at: "2026-12-30T10:00:00Z", updated_at: "2026-12-30T10:00:00Z" },
  { id: "a2", user_id: "u1", paciente_id: "p1", data_coleta: "2026-06-20", laboratorio: "Lab", servicos: ["exame", "suplementacao_oral"], status: "rascunho", relatorio_texto: "", created_at: "2026-12-30T11:00:00Z", updated_at: "2026-12-30T11:00:00Z" },
];
function resultado(id, analiseId, marcadorId, valor, unidade, createdAt) {
  return { id, user_id: "u1", analise_id: analiseId, marcador_id: marcadorId, valor, valor_texto: null, unidade, created_at: createdAt };
}
const resultados = [
  resultado("r1", "a1", "tsh-ultrassensivel", 2.4, "µIU/mL", "2026-12-30T10:00:00Z"),
  resultado("r2", "a2", "tsh-ultrassensivel", 9.9, "µIU/mL", "2026-12-30T11:00:00Z"),
  resultado("r3", "a2", "tsh-ultrassensivel", 4.1, "µIU/mL", "2026-12-30T12:00:00Z"),
  resultado("r4", "a1", "ferritina-serica", 10, "ng/mL", "2026-12-30T10:00:00Z"),
];
const gerado = modelo.gerarRelatorioModelo({
  paciente, analise: analises[1], analises, resultados, incluirTodasAnalises: true,
});
const secoes = gerado.secoesBase;
const tudo = Object.values(secoes).join("\n");
ok(secoes.alertas.includes("4,1") && secoes.alertas.includes("20/06/2026"), "resumo cita valor e data do exame mais recente", secoes.alertas);
ok(!secoes.alertas.includes("9,9"), "duplicado antigo da mesma coleta não entra");
ok(secoes.alertas.includes("No histórico, sem resultado na coleta mais recente"), "alterado só antigo vira contexto histórico datado");
ok(!/reduzir em direção|elevar em direção|conduta proposta para sua avaliação/i.test(tudo), "sem conduta genérica");
ok(!/anamnese|não vai ao relatório/i.test(tudo), "sem anamnese, só queixa correlacionada");
ok(secoes.analise_integrada.includes("cansaço fictício"), "queixa correlacionada com alterado");
ok(/Selênio|Zinco|Iodo/.test(secoes.sugestoes_suplementacao), "prescrição vem dos ativos relacionados do banco", secoes.sugestoes_suplementacao);
ok(/\d+\s?(mcg|mg|UI|g)\b/.test(secoes.sugestoes_suplementacao), "prescrição com dose da ficha");
ok(secoes.sugestoes_suplementacao.includes("Iodeto de Potássio 10%"), "apresentação de iodo em solução citada na prescrição");

// Caso v5 (30/12/2026): dois exames da MESMA data mais recente,
// passados fora de ordem — TSH num arquivo, plaquetas no outro.
// O resumo tem de pesar os dois como exame mais recente.
const analisesMesmaData = [
  { id: "b3", user_id: "u1", paciente_id: "p1", data_coleta: "22/12/2026", laboratorio: "Lab", servicos: ["exame"], status: "rascunho", relatorio_texto: "", created_at: "2026-12-30T09:00:00Z", updated_at: "2026-12-30T09:00:00Z" },
  { id: "b1", user_id: "u1", paciente_id: "p1", data_coleta: "2026-01-12", laboratorio: "Lab", servicos: ["exame"], status: "rascunho", relatorio_texto: "", created_at: "2026-12-30T12:00:00Z", updated_at: "2026-12-30T12:00:00Z" },
  { id: "b2", user_id: "u1", paciente_id: "p1", data_coleta: "2026-12-22", laboratorio: "Lab", servicos: ["exame"], status: "rascunho", relatorio_texto: "", created_at: "2026-12-30T08:00:00Z", updated_at: "2026-12-30T08:00:00Z" },
];
const resultadosMesmaData = [
  resultado("s1", "b1", "tsh-ultrassensivel", 2.9, "µIU/mL", "2026-12-30T12:00:00Z"),
  resultado("s2", "b3", "tsh-ultrassensivel", 4.2, "µIU/mL", "2026-12-30T09:00:00Z"),
  resultado("s3", "b2", "plaquetas", 337000, "/mm³", "2026-12-30T08:00:00Z"),
  resultado("s4", "b2", "vitamina-d3-25-hidroxi", 62, "ng/mL", "2026-12-30T08:00:00Z"),
];
const geradoMesmaData = modelo.gerarRelatorioModelo({
  paciente, analise: analisesMesmaData[0], analises: analisesMesmaData,
  resultados: resultadosMesmaData, incluirTodasAnalises: true,
});
const alertasMesmaData = geradoMesmaData.secoesBase.alertas;
ok(alertasMesmaData.includes("4,2") && alertasMesmaData.includes("22/12/2026"),
  "TSH do outro exame da mesma data entra como mais recente", alertasMesmaData);
ok(!alertasMesmaData.includes("estava acima da faixa em 12/01/2026"),
  "valor antigo não vira ponto principal nem histórico indevido", alertasMesmaData);
ok(alertasMesmaData.includes("337.000") && alertasMesmaData.includes("250.000–300.000"),
  "plaquetas na faixa integrativa de consenso 250–300 mil", alertasMesmaData);
const integradaMesmaData = geradoMesmaData.secoesBase.analise_integrada;
ok(integradaMesmaData.includes("TSH") && integradaMesmaData.includes("Plaquetas"),
  "integrada traz só as alterações", integradaMesmaData);
ok(!integradaMesmaData.includes("Vitamina D"),
  "marcador dentro da faixa não repete na integrada", integradaMesmaData);
ok(!/Marcador por marcador|Leitura por sistemas|melhoraram|Razões calculadas/.test(integradaMesmaData),
  "integrada limpa, sem poluição", integradaMesmaData);

const iodoSolucao = ativos.buscarAtivo("iodo-solucao-iodeto-potassio-ressublimado");
ok(Boolean(iodoSolucao), "iodo solução no banco de ativos");
ok(iodoSolucao?.substancia_id === "iodo", "ligado à substância Iodo existente");
ok(iodoSolucao?.ficha.o_que_e.includes("Água Bidestilada qsp 30 ml"), "fórmula completa registrada");
ok(iodoSolucao?.dose_tipica.includes("300 ml"), "posologia ditada registrada");
ok(/concentrada|limite superior/i.test(iodoSolucao?.ficha.observacoes ?? ""), "cautela de dose concentrada na ficha");
ok(Boolean(ativos.buscarAtivo("iodo")), "cápsula de iodo preservada");

const bytes = pdf.gerarPdfRelatorio({
  marca: "NutriExpert — Nutrição Funcional",
  titulo: "Relatório descritivo temporal",
  paciente: "Paciente Fictícia",
  periodo: gerado.periodoTexto,
  secoes: modelo.SECOES_RELATORIO_MODELO
    .filter((s) => ["alertas", "analise_integrada", "pontos_medica", "sugestoes_suplementacao"].includes(s.id))
    .map((s) => ({ titulo: s.titulo, texto: modelo.limparTextoParaPdf(secoes[s.id]) })),
  tabela: {
    datas: ["10/01/2026", "20/06/2026"],
    linhas: gerado.gruposTabela.flatMap((g) => g.linhas.map((l) => ({
      grupo: g.grupo, nome: l.nome,
      valores: ["a1", "a2"].map((id) => l.valores[id]?.texto ?? "—"),
      faixa: l.faixaTexto, leitura: l.leitura,
    }))),
  },
  assinaturaNome: "NutriExpert — Nutrição Funcional",
});
const textoPdf = Buffer.from(bytes).toString("latin1");
ok(textoPdf.startsWith("%PDF-1.4"), "PDF válido gerado pelo sistema");
ok(!/https?:\/\/|vercel\.app|\/pacientes\//i.test(textoPdf), "PDF sem URL nem cabeçalho de navegador");
ok(!/anamnese/i.test(textoPdf), "PDF sem anamnese");

const tela = readFileSync(`${raiz}components/RelatorioModelo.tsx`, "utf8");
ok(tela.includes("baixarPdfRelatorio"), "baixar usa PDF do sistema, não impressão");
ok(!tela.includes("window.print"), "sem impressão do navegador no relatório");
ok(tela.includes("Relatório salvo automaticamente"), "relatório gerado se salva sozinho");
ok(!tela.includes("relatorio-so-impressao"), "relatório inteiro visível na tela ao voltar");
ok(!tela.includes("Itens: {gerado.servicosTexto}"), "cabeçalho limpo, sem itens/objetivos impressos");

const detalhe = readFileSync(`${raiz}components/DetalhePaciente.tsx`, "utf8");
ok(detalhe.includes("Histórico de relatórios gerados"), "histórico de relatórios na ficha");
ok(detalhe.includes("Exames analisados (") && detalhe.includes("Metas/objetivos:"), "cada relatório mostra exames, itens e metas");
ok(detalhe.includes("?editar=1") && detalhe.includes("?baixar=1"), "abrir, editar e baixar do histórico");
ok(detalhe.includes("Deletar só este relatório? Os exames do histórico continuam salvos."), "deletar com confirmação na tela, sem apagar exames");
const dados = readFileSync(`${raiz}lib/fase-b-dados.ts`, "utf8");
ok(dados.includes("excluirRelatorioGerado") && dados.includes("relatorios_modelo"), "exclusão remove seleção e texto, sem tocar exames");

if (falhas) { console.error(`\n${falhas} de ${total} falharam`); process.exit(1); }
console.log(`\n${total}/${total} testes relatório modelo limpo passaram.`);
