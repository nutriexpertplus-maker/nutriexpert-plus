// Teste ponta a ponta do fluxo de análise de exames, só lógica pura
// e dados fictícios: serviços -> paciente -> anexar vários exames ->
// conferência item a item -> relatório limpo -> edição por abas ->
// PDF sem termos técnicos -> reabrir em Pacientes (mais recente).
// Transpila lib/ para /tmp e roda em Node, sem rede nem Supabase.
// O que é tela (clique, impressão, salvamento) entra só como
// conferência de presença no código-fonte do componente.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-fluxo-completo";
mkdirSync(`${destino}/lib`, { recursive: true });
mkdirSync(`${destino}/data`, { recursive: true });
cpSync(`${raiz}data/banco-marcadores-camadas.json`, `${destino}/data/banco-marcadores-camadas.json`);
cpSync(`${raiz}data/ativos.json`, `${destino}/data/ativos.json`);

const ts = createRequire(import.meta.url)("typescript");
for (const nome of [
  "texto", "quartis", "marcadores", "ativos", "anamnese", "paciente-area",
  "ciclo", "fase-b", "comparativo", "plano-alimentar", "meus-protocolos", "modelo-murilo-intestinal", "modelos-gabriel-carvalho", "matriz-sistemas", "qrm", "relatorio-modelo",
  "relatorio-simples", "laudo-ocr", "laudo-pdf", "laudo-lote",
  "rascunho-analise",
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
const faseB = req(`${destino}/lib/fase-b.js`);
const modelo = req(`${destino}/lib/relatorio-modelo.js`);
const simples = req(`${destino}/lib/relatorio-simples.js`);
const laudoPdf = req(`${destino}/lib/laudo-pdf.js`);
const lote = req(`${destino}/lib/laudo-lote.js`);
const rascunho = req(`${destino}/lib/rascunho-analise.js`);
const marcadores = req(`${destino}/lib/marcadores.js`);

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

// Termos que nunca saem no PDF baixado (pedido da proprietária).
const PROIBIDOS =
  /fonte|provisóri|provisoria|provisorio|pendente|conferência|conferencia|a confirmar|quartil|critério|criterio/i;

// ------------------------------------------------------------------
// 1. Itens: 5 opções, Nova Análise sempre começa neles, e cada
//    serviço marcado gera só as suas seções.
// ------------------------------------------------------------------
ok(faseB.SERVICOS_ANALISE.length === 5, "cinco itens separados");
ok(
  faseB.SERVICOS_ANALISE.map((s) => s.id).join(",") === "exame,plano_alimentar,suplementacao_oral,injetavel,peptideos",
  "ids dos cinco itens",
);
ok(
  faseB.normalizarServicos(["peptideos", "exame", "exame", "x"]).join(",") === "exame,peptideos",
  "serviços normalizados sem repetir nem inventar",
);
ok(
  modelo.secoesDoRelatorio(["exame"]).join(",") ===
    "alertas,analise_integrada,pontos_medica,reavaliacao",
  "só exame: só seções do exame",
);
ok(
  modelo.secoesDoRelatorio(["plano_alimentar"]).join(",") === "plano_alimentar" &&
    modelo.secoesDoRelatorio(["suplementacao_oral"]).join(",") === "sugestoes_suplementacao" &&
    modelo.secoesDoRelatorio(["plano"]).join(",") === "sugestoes_suplementacao,plano_alimentar",
  "plano e oral separados; legado plano mantém os dois",
);
ok(modelo.secoesDoRelatorio(["injetavel"]).join(",") === "injetaveis", "só injetável: só injetáveis");
ok(modelo.secoesDoRelatorio(["peptideos"]).join(",") === "peptideos", "só peptídeos: só peptídeos");
ok(
  modelo.secoesDoRelatorio(["exame", "plano_alimentar", "suplementacao_oral"]).join(",") ===
    "alertas,analise_integrada,pontos_medica,sugestoes_suplementacao,plano_alimentar,reavaliacao",
  "exame+plano: seções dos dois, sem injetáveis/peptídeos",
);
ok(
  modelo.secoesDoRelatorio([]).length === modelo.SECOES_RELATORIO_MODELO.length,
  "análise antiga sem serviço marcado mantém todas as seções",
);
ok(
  modelo.secoesDoRelatorio(["servico-que-nao-existe"]).length === 0,
  "serviço desconhecido não libera seção nenhuma",
  modelo.secoesDoRelatorio(["servico-que-nao-existe"]).join(","),
);
const fluxoFonte = readFileSync(`${raiz}components/FluxoNovaAnalise.tsx`, "utf8");
ok(fluxoFonte.includes("useState<Etapa>(1)"), "tela: analisar exame começa na Paciente (etapa 1), sem itens");
ok(!fluxoFonte.includes("SERVICOS_ANALISE.map"), "tela: sem cartões de itens na análise individual");

// ------------------------------------------------------------------
// 2. Paciente fictícia + rascunho que guarda serviços/paciente/coletas.
// ------------------------------------------------------------------
const dadosPaciente = {
  nome: "Paciente Fictícia do Fluxo",
  data_nascimento: "1978-03-10",
  sexo: "Feminino",
  telefone: null,
  email: null,
  observacoes: null,
  anamnese: {
    ...faseB.ANAMNESE_VAZIA,
    queixas_principais: "cansaço fictício",
    medicamentos_em_uso: "medicamento fictício",
    habitos_sono_intestino: "sono irregular fictício",
    objetivo: "mais energia fictícia",
    plano_alimentar: {
      anamnese: { objetivo: "mais energia fictícia", alimentos_frequentes: "arroz fictício" },
      refeicoes: [
        {
          id: "almoco",
          nome: "Almoço",
          horario: "12h",
          itens: [
            {
              id: "i1", alimento_id: "x", nome: "Arroz fictício", preparacao: "Cozido(a)",
              categoria: "Cereais", subgrupo: "carboidratos", gramas: 100,
              medida_caseira: "4 col. de sopa", origem: "usual", observacao: "",
              nutrientes_100g: {
                energia_kcal: 130, proteina_g: 2.5, carboidrato_g: 28,
                lipidios_totais_g: 0.2, fibra_alimentar_total_g: 0.4,
              },
            },
          ],
        },
      ],
      observacoes: "",
    },
  },
};
ok(faseB.validarPaciente(dadosPaciente) === null, "paciente fictícia válida");
ok(faseB.validarPaciente({ ...dadosPaciente, nome: " " }) !== null, "paciente sem nome recusada");
const paciente = {
  id: "paciente-ficticia-fluxo",
  user_id: "usuario-ficticio",
  ...faseB.prepararPaciente(dadosPaciente),
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
};

// ------------------------------------------------------------------
// 3. Anexar vários exames (3 arquivos, 2 datas) e conferência.
// ------------------------------------------------------------------
const laudoAntigo = `
Laboratório: Laboratório Fictício A
Data da coleta: 20/01/2025
Vitamina D 62 ng/mL 30 - 100
Ferritina 40 ng/mL 15 - 150
Triglicerídeos 150 mg/dL < 150
HDL-colesterol 50 mg/dL > 40
`;
const laudoNovo = `
Laboratório: Laboratório Fictício A
Data da coleta: 20/06/2026
Vitamina D 38 ng/mL 30 - 100
Ferritina 85 ng/mL 15 - 150
Triglicerídeos 90 mg/dL < 150
HDL-colesterol 60 mg/dL > 40
`;
// Mesmo dia do laudo novo, outro laboratório: ferritina divergente
// (conflito) + TSH novo (entra na mesma coleta).
const laudoMesmoDia = `
Laboratório: Laboratório Fictício B
Data da coleta: 20/06/2026
Ferritina 90 ng/mL 15 - 150
TSH 2,4 mUI/L 0,4 - 4,5
`;

function coletaDeAnexo(id, titulo, textoLaudo) {
  const extraido = laudoPdf.analisarTextoLaudo(textoLaudo);
  return {
    id,
    titulo,
    origem: "anexo",
    dataColeta: extraido.data_coleta ?? "",
    laboratorio: extraido.laboratorio ?? "",
    situacaoCiclo: "",
    dum: "",
    resultados: [],
    conferencia: extraido.itens.map((item) => ({
      item,
      valorTexto: item.valor !== null ? String(item.valor).replace(".", ",") : (item.valor_texto ?? ""),
      unidade: item.unidade,
      decisao: "pendente",
      arquivoNome: titulo,
    })),
    auditoriaItens: [],
    laudos: [],
  };
}

let coletas = [
  coletaDeAnexo("anexo-1", "exame-2025.pdf", laudoAntigo),
  coletaDeAnexo("anexo-2", "exame-2026.pdf", laudoNovo),
  coletaDeAnexo("anexo-3", "exame-2026-b.pdf", laudoMesmoDia),
];
ok(coletas[0].dataColeta === "2025-01-20" && coletas[1].dataColeta === "2026-06-20",
  "datas dos anexos lidas", coletas.map((c) => c.dataColeta).join(","));
ok(coletas.every((c) => c.conferencia.length > 0), "itens reconhecidos nos 3 anexos",
  coletas.map((c) => c.conferencia.length).join(","));

// Conferência pendente bloqueia, nomeando coleta e itens.
let bloqueios = lote.bloqueiosParaConferir(coletas, paciente.sexo);
ok(bloqueios.some((b) => b.tipo === "pendentes"), "item pendente bloqueia a conferência");
ok(bloqueios.some((b) => b.tipo === "sem_resultados"), "sem nenhum aceito, bloqueio nomeado");

// Rascunho no meio da conferência: salva e volta igual.
const memoria = new Map();
const armazenamento = {
  ler: (chave) => memoria.get(chave) ?? null,
  gravar: (chave, valor) => memoria.set(chave, valor),
  remover: (chave) => memoria.delete(chave),
};
const rascunhoAtual = {
  versao: 1,
  id: "rascunho-fluxo",
  pacienteId: paciente.id,
  pacienteNome: paciente.nome,
  etapa: 3,
  servicos: ["exame", "plano"],
  coletaAtivaId: "anexo-1",
  coletas,
  buscaMarcador: "",
  marcadorEscolhidoId: null,
  valorTexto: "",
  atualizado_em: "2026-06-20T10:00:00Z",
};
rascunho.gravarRascunhosNoNavegador(armazenamento, [rascunhoAtual]);
const restaurado = rascunho.carregarRascunhosDoNavegador(armazenamento)[0];
ok(
  restaurado?.servicos.join(",") === "exame,plano" &&
    restaurado?.pacienteId === paciente.id &&
    rascunho.resumoRascunho(restaurado).pendentes ===
      coletas.reduce((s, c) => s + c.conferencia.length, 0),
  "rascunho restaura serviços, paciente e pendências da conferência",
);

// Aceitar item a item (como a tela faz) e marcar menopausa.
function aceitarTodos(coleta) {
  return {
    ...coleta,
    situacaoCiclo: "menopausa",
    conferencia: coleta.conferencia.map((c) => ({ ...c, decisao: "aceito" })),
    resultados: coleta.conferencia.map((c) => ({
      marcador_id: c.item.marcador_id,
      valor: c.item.valor,
      valor_texto: c.item.valor_texto,
      unidade: c.unidade,
    })),
  };
}
coletas = coletas.map(aceitarTodos);

// Sem ciclo marcado bloquearia; com menopausa, sobra só o conflito.
const semCiclo = coletas.map((c) => ({ ...c, situacaoCiclo: "" }));
ok(
  lote.bloqueiosParaConferir(semCiclo, paciente.sexo).some((b) => b.tipo === "ciclo"),
  "mulher sem DUM/menopausa bloqueia, nomeando o ciclo",
);
bloqueios = lote.bloqueiosParaConferir(coletas, paciente.sexo);
ok(
  bloqueios.length > 0 && bloqueios.every((b) => b.tipo === "conflito"),
  "ferritina divergente no mesmo dia vira conflito visível",
  bloqueios.map((b) => b.mensagem).join(" | "),
);

// Corrigir o lançamento divergente resolve o conflito sem perder o resto.
coletas = coletas.map((c) =>
  c.id === "anexo-3"
    ? lote.editarResultadoColeta(
        c,
        { marcador_id: "ferritina-serica", valor: 85, valor_texto: null, unidade: "ng/mL" },
        "85",
      )
    : c,
);
ok(lote.bloqueiosParaConferir(coletas, paciente.sexo).length === 0,
  "corrigido o conflito, nada mais bloqueia");

const agrupadas = lote.agruparColetasPorData(coletas);
ok(agrupadas.length === 2, "lote multi-data agrupa em uma análise por data",
  agrupadas.map((g) => g.dataColeta).join(","));
ok(agrupadas[0].dataColeta === "2025-01-20" && agrupadas[1].dataColeta === "2026-06-20",
  "coletas ordenadas da mais antiga para a mais nova");
ok(
  agrupadas[1].resultados.some((r) => r.marcador_id === "tsh-ultrassensivel") &&
    agrupadas[1].resultados.filter((r) => r.marcador_id === "ferritina-serica").length === 1,
  "mesma data junta arquivos: TSH entra, ferritina não duplica",
);
ok(agrupadas[1].laboratorio?.includes("Fictício A") && agrupadas[1].laboratorio?.includes("Fictício B"),
  "laboratórios da mesma data ficam registrados", agrupadas[1].laboratorio);

// ------------------------------------------------------------------
// 4. Gerar relatório limpo (exame + plano) e conferir o PDF.
// ------------------------------------------------------------------
const servicosEscolhidos = ["exame", "plano"];
const analises = agrupadas.map((grupo, indice) => ({
  id: `analise-${indice + 1}`,
  user_id: "usuario-ficticio",
  paciente_id: paciente.id,
  data_coleta: grupo.dataColeta,
  laboratorio: grupo.laboratorio,
  servicos: servicosEscolhidos,
  status: "rascunho",
  relatorio_texto: "",
  created_at: `${grupo.dataColeta}T10:00:00Z`,
  updated_at: `${grupo.dataColeta}T10:00:00Z`,
}));
const resultados = agrupadas.flatMap((grupo, indice) =>
  grupo.resultados.map((r) => ({
    id: `analise-${indice + 1}-${r.marcador_id}`,
    user_id: "usuario-ficticio",
    analise_id: `analise-${indice + 1}`,
    marcador_id: r.marcador_id,
    valor: r.valor,
    valor_texto: r.valor_texto,
    unidade: r.unidade,
    created_at: `${grupo.dataColeta}T10:00:00Z`,
  })),
);
const gerado = modelo.gerarRelatorioModelo({
  paciente,
  analise: analises[1],
  analises,
  resultados,
});
ok(gerado.periodoTexto.includes("2 coletas"), "relatório cobre as duas datas", gerado.periodoTexto);
const linhas = gerado.gruposTabela.flatMap((g) => g.linhas);
const vitaminaD = linhas.find((l) => l.marcadorId === "vitamina-d3-25-hidroxi");
ok(
  vitaminaD?.valores["analise-1"].texto.includes("62") &&
    vitaminaD?.valores["analise-2"].texto.includes("38"),
  "tabela evolutiva com os valores das duas datas",
  JSON.stringify(vitaminaD),
);
ok(linhas.some((l) => l.marcadorId === "tsh-ultrassensivel"), "marcador de uma coleta só não some");

// Texto que sai no PDF: seções dos serviços marcados, já limpas,
// + tabela (nome, faixa, leitura, valores) + títulos das seções.
function textoDoPdf(secoes, geradoModelo, servicos) {
  const incluidas = modelo.secoesDoRelatorio(servicos);
  const partes = [geradoModelo.pacienteNome, geradoModelo.periodoTexto];
  for (const secao of modelo.SECOES_RELATORIO_MODELO) {
    if (!incluidas.includes(secao.id)) continue;
    partes.push(secao.titulo, modelo.limparTextoParaPdf(secoes[secao.id]));
  }
  for (const grupo of geradoModelo.gruposTabela) {
    partes.push(grupo.grupo);
    for (const linha of grupo.linhas) {
      partes.push(
        linha.nome, linha.faixaTexto, linha.leitura,
        ...Object.values(linha.valores).map((v) => v.texto),
      );
    }
  }
  return partes.join("\n");
}
const pdf = textoDoPdf(gerado.secoesBase, gerado, servicosEscolhidos);
ok(!PROIBIDOS.test(pdf), "PDF limpo: nenhum termo proibido",
  pdf.split("\n").filter((l) => PROIBIDOS.test(l)).join(" | "));
ok(!pdf.includes("Injetáveis") && !pdf.includes("Peptídeos"),
  "PDF sem seções de serviço não marcado");
ok(pdf.includes("Plano alimentar") && pdf.includes("Arroz fictício"),
  "plano alimentar montado entra no relatório");
ok(
  modelo.limparTextoParaPdf(
    ["segundo a fonte consultada", "critério ao lado", "faixa provisoria",
     "conferencia feita", "item pendente", "valor a confirmar", "quartil 2",
     "linha limpa da paciente"].join("\n"),
  ) === "linha limpa da paciente",
  "filtro do PDF barra fonte/critério e variantes sem acento",
);
// Faixa/nome/grupo de TODOS os marcadores do banco, sem termo proibido.
const marcadoresSujos = marcadores.BANCO_MARCADORES.filter((m) =>
  PROIBIDOS.test(`${m.nome} ${m.grupo} ${modelo.faixaLimpaTexto(m, "Feminino")} ${modelo.faixaLimpaTexto(m, "Masculino")}`),
);
ok(marcadoresSujos.length === 0,
  `faixa limpa de todos os ${marcadores.BANCO_MARCADORES.length} marcadores sem termo proibido`,
  marcadoresSujos.map((m) => m.id).join(","));

// ------------------------------------------------------------------
// 5. Editar por abas reflete no PDF; marcador editado também.
// ------------------------------------------------------------------
const secoesEditadas = {
  ...gerado.secoesBase,
  alertas: `${gerado.secoesBase.alertas}\nObservação editada por ela, fictícia.`,
  plano_alimentar: "Plano reescrito por ela, fictício.",
  injetaveis: "Texto de injetável que não foi marcado.",
};
const pdfEditado = textoDoPdf(secoesEditadas, gerado, servicosEscolhidos);
ok(pdfEditado.includes("Observação editada por ela") && pdfEditado.includes("Plano reescrito por ela"),
  "edição nas abas aparece no PDF");
ok(!pdfEditado.includes("Texto de injetável que não foi marcado"),
  "seção de serviço não marcado não vaza para o PDF nem editada");
ok(
  modelo.secoesEditadasManualmente({ secoes: secoesEditadas, secoes_base: gerado.secoesBase })
    .join(",") === "alertas,injetaveis,plano_alimentar",
  "edições manuais detectadas por seção",
);
const regenerado = modelo.mesclarRegeneracao(secoesEditadas, gerado.secoesBase, {
  ...gerado.secoesBase,
  alertas: "Alerta regenerado",
  analise_integrada: "Integrada regenerada",
});
ok(
  regenerado.secoes.alertas.includes("Observação editada por ela") &&
    regenerado.secoes.analise_integrada === "Integrada regenerada",
  "regenerar preserva edição dela e atualiza o resto",
);

// Editar valor do marcador (aba Marcadores): milhar com decimal.
const edicaoMilhar = simples.validarEdicaoResultado({
  valorTextoDigitado: "1.234,56", unidade: "mg/dL", referenciaTexto: "", classificacao: "Normal",
});
ok(edicaoMilhar.valor === 1234.56 && edicaoMilhar.valorTexto === null,
  "edição de marcador aceita 1.234,56 como número", JSON.stringify(edicaoMilhar));
const resultadosEditados = resultados.map((r) =>
  r.analise_id === "analise-2" && r.marcador_id === "vitamina-d3-25-hidroxi"
    ? { ...r, valor: 55 }
    : r,
);
const geradoEditado = modelo.gerarRelatorioModelo({
  paciente, analise: analises[1], analises, resultados: resultadosEditados,
});
const vitaminaDEditada = geradoEditado.gruposTabela
  .flatMap((g) => g.linhas)
  .find((l) => l.marcadorId === "vitamina-d3-25-hidroxi");
ok(vitaminaDEditada?.valores["analise-2"].texto.includes("55"),
  "valor corrigido na aba Marcadores reflete na tabela do PDF");

// Resultado cujo marcador saiu do banco não some em silêncio.
const geradoDesconhecido = modelo.gerarRelatorioModelo({
  paciente,
  analise: analises[1],
  analises: [analises[1]],
  resultados: [
    ...resultados.filter((r) => r.analise_id === "analise-2"),
    {
      id: "r-sumido", user_id: "usuario-ficticio", analise_id: "analise-2",
      marcador_id: "marcador-que-saiu-do-banco", valor: 7, valor_texto: null,
      unidade: "mg/dL", created_at: "2026-06-20T10:00:00Z",
    },
  ],
});
ok(
  geradoDesconhecido.gruposTabela.flatMap((g) => g.linhas)
    .some((l) => l.marcadorId === "marcador-que-saiu-do-banco" && l.valores["analise-2"].texto.includes("7")),
  "marcador fora do banco continua visível na tabela, sem sumir",
);

// ------------------------------------------------------------------
// 6. Reabrir em Pacientes: relatório mais recente da paciente.
// ------------------------------------------------------------------
const outraPacienteAnalise = {
  ...analises[1], id: "analise-outra", paciente_id: "outra-paciente",
  data_coleta: "2026-07-01", created_at: "2026-07-01T10:00:00Z",
};
const recentes = simples.relatorioRecentePorPaciente([...analises, outraPacienteAnalise]);
ok(recentes.get(paciente.id)?.id === "analise-2",
  "Abrir relatório aponta para a coleta mais recente da paciente");
const empate = simples.relatorioRecentePorPaciente([
  { ...analises[1], id: "empate-antiga", created_at: "2026-06-20T09:00:00Z" },
  { ...analises[1], id: "empate-nova", created_at: "2026-06-20T11:00:00Z" },
]);
ok(empate.get(paciente.id)?.id === "empate-nova",
  "mesma data de coleta: abre a gerada por último");
ok(
  modelo.analisesAteAtual(analises, analises[0]).length === 1 &&
    modelo.analisesAteAtual(analises, analises[1]).length === 2,
  "relatório antigo não ganha coleta futura sozinho",
);
const pacientesFonte = readFileSync(`${raiz}components/Pacientes.tsx`, "utf8");
ok(
  pacientesFonte.includes("Abrir relatório") &&
    pacientesFonte.includes("relatorioRecentePorPaciente") &&
    pacientesFonte.includes("/analises/${recentes.get(paciente.id)!.id}"),
  "tela: cartão em Pacientes abre o relatório mais recente",
);
const relatorioFonte = readFileSync(`${raiz}components/RelatorioAnalise.tsx`, "utf8");
ok(
  ["Relatório", "Marcadores", "Resumo", "Plano Alimentar", "Suplementação Oral", "Injetáveis", "Peptídeos"]
    .every((aba) => relatorioFonte.includes(`rotulo: "${aba}"`)),
  "tela: abas de edição do relatório presentes",
);
const modeloFonte = readFileSync(`${raiz}components/RelatorioModelo.tsx`, "utf8");
ok(modeloFonte.includes("limparTextoParaPdf(texto)"),
  "tela: documento impresso passa pelo filtro de termos técnicos");

if (falhas) {
  console.error(`\n${falhas} de ${total} teste(s) do fluxo completo falharam`);
  process.exit(1);
}
console.log(`\nTodos os ${total} testes do fluxo completo de análise passaram.`);
