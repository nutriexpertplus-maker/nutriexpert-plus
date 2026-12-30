// Testes puros do rascunho persistente da Nova Análise, com dados
// fictícios. Transpila os módulos lib/ para /tmp e roda em Node,
// sem dados reais de paciente e sem rede.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-rascunho";
mkdirSync(`${destino}/lib`, { recursive: true });
mkdirSync(`${destino}/data`, { recursive: true });
cpSync(`${raiz}data/banco-marcadores-camadas.json`, `${destino}/data/banco-marcadores-camadas.json`);

const ts = createRequire(import.meta.url)("typescript");
for (const nome of [
  "texto",
  "quartis",
  "marcadores",
  "anamnese",
  "paciente-area",
  "ciclo",
  "fase-b",
  "laudo-ocr",
  "laudo-pdf",
  "laudo-lote",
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

const {
  carregarRascunhosDoNavegador,
  descartarRascunho,
  gravarRascunhosNoNavegador,
  guardarRascunhoNaLista,
  interpretarRascunho,
  limparRascunhoAposGeracao,
  mesclarRascunhos,
  rascunhoTemConteudo,
  resumoRascunho,
} = createRequire(import.meta.url)(`${destino}/lib/rascunho-analise.js`);
const { excluirColeta, novaColetaManual } = createRequire(import.meta.url)(
  `${destino}/lib/laudo-lote.js`,
);

let falhas = 0;
function conferir(rotulo, condicao, detalhe = "") {
  if (condicao) console.log(`ok - ${rotulo}`);
  else {
    falhas++;
    console.error(`FALHOU - ${rotulo} ${detalhe}`);
  }
}

// Estado completo fictício: serviços, paciente, coleta de anexo com
// aceito/recusado/pendente, DUM, lançamento manual em andamento.
const coletaAnexo = {
  id: "anexo-1",
  titulo: "exame-ficticio.pdf",
  origem: "anexo",
  dataColeta: "2026-06-10",
  laboratorio: "Laboratório Fictício",
  situacaoCiclo: "dum",
  dum: "2026-06-01",
  resultados: [
    { marcador_id: "hemoglobina", valor: 13.2, valor_texto: null, unidade: "g/dL" },
  ],
  conferencia: [
    {
      item: { marcador_id: "hemoglobina", valor: 13.2, unidade: "g/dL", trecho: "Hemoglobina 13,2 g/dL" },
      valorTexto: "13,2",
      unidade: "g/dL",
      decisao: "aceito",
      arquivoNome: "exame-ficticio.pdf",
    },
    {
      item: { marcador_id: "ferritina-serica", valor: 85, unidade: "ng/mL", trecho: "Ferritina 85 ng/mL" },
      valorTexto: "85",
      unidade: "ng/mL",
      decisao: "recusado",
      arquivoNome: "exame-ficticio.pdf",
    },
    {
      item: { marcador_id: "vitamina-d3-25-hidroxi", valor: 38, unidade: "ng/mL", trecho: "Vitamina D 38 ng/mL" },
      valorTexto: "38",
      unidade: "ng/mL",
      decisao: "pendente",
      arquivoNome: "exame-ficticio.pdf",
    },
  ],
  auditoriaItens: [
    { marcador_id: "hemoglobina", decisao: "aceito", extraido: { valor: 13.2 }, confirmado: { valor: 13.2 } },
  ],
  laudos: [
    {
      arquivo_nome: "exame-ficticio.pdf",
      arquivo_tamanho_bytes: 12345,
      origem: "pdf_texto",
      paginas: 2,
      confianca_media: null,
      data_coleta_extraida: "2026-06-10",
      laboratorio_extraido: "Laboratório Fictício",
      nao_reconhecidos: [],
      descartados: [],
      itens_reconhecidos: 3,
    },
  ],
};
const rascunho = {
  versao: 1,
  id: "rascunho-teste-1",
  pacienteId: "paciente-ficticio",
  pacienteNome: "Paciente Fictícia",
  etapa: 3,
  servicos: ["exame", "plano"],
  coletaAtivaId: "anexo-1",
  coletas: [coletaAnexo, { ...novaColetaManual("manual-2"), dataColeta: "2026-06-11" }],
  buscaMarcador: "ferritina",
  marcadorEscolhidoId: "ferritina-serica",
  valorTexto: "85",
  atualizado_em: "2026-12-23T20:54:00.000Z",
};

// Salvar e restaurar o estado completo (ida e volta pelo JSON).
const restaurado = interpretarRascunho(JSON.parse(JSON.stringify(rascunho)));
conferir("restaurar mantém paciente e etapa",
  restaurado.pacienteId === "paciente-ficticio" && restaurado.etapa === 3);
conferir("restaurar mantém serviços", restaurado.servicos.join(",") === "exame,plano");
conferir("restaurar mantém coletas, DUM e laboratório",
  restaurado.coletas.length === 2 &&
    restaurado.coletas[0].dum === "2026-06-01" &&
    restaurado.coletas[0].situacaoCiclo === "dum" &&
    restaurado.coletas[0].laboratorio === "Laboratório Fictício");
conferir("restaurar mantém decisões aceito/recusado/pendente",
  restaurado.coletas[0].conferencia.map((i) => i.decisao).join(",") ===
    "aceito,recusado,pendente");
conferir("restaurar mantém resultado aceito e auditoria",
  restaurado.coletas[0].resultados[0].valor === 13.2 &&
    restaurado.coletas[0].auditoriaItens.length === 1);
conferir("restaurar mantém lançamento manual em andamento",
  restaurado.buscaMarcador === "ferritina" &&
    restaurado.marcadorEscolhidoId === "ferritina-serica" &&
    restaurado.valorTexto === "85");
conferir("resumo do rascunho para a tela de retomada",
  JSON.stringify(resumoRascunho(restaurado)) ===
    JSON.stringify({ coletas: 2, resultados: 1, pendentes: 1 }));

// Continuar após recarregar simulado: grava no "navegador", lê de novo.
const memoria = new Map();
const armazenamento = {
  ler: (chave) => memoria.get(chave) ?? null,
  gravar: (chave, valor) => memoria.set(chave, valor),
  remover: (chave) => memoria.delete(chave),
};
gravarRascunhosNoNavegador(armazenamento, [rascunho]);
const aposRecarregar = carregarRascunhosDoNavegador(armazenamento);
conferir("após recarregar, rascunho continua lá",
  aposRecarregar.length === 1 && aposRecarregar[0].id === "rascunho-teste-1" &&
    aposRecarregar[0].coletas[0].resultados.length === 1);

// Rascunho por paciente: outro trabalho coexiste sem apagar o primeiro.
const outro = {
  ...rascunho,
  id: "rascunho-teste-2",
  pacienteId: "outra-paciente-ficticia",
  pacienteNome: "Outra Fictícia",
  atualizado_em: "2026-12-23T21:00:00.000Z",
};
const dois = guardarRascunhoNaLista(aposRecarregar, outro);
conferir("rascunho de outra paciente coexiste",
  dois.length === 2 && dois[0].id === "rascunho-teste-2");

// Mescla navegador × Supabase: mesmo id fica com o mais recente.
const copiaAntiga = { ...rascunho, atualizado_em: "2026-12-23T20:00:00.000Z", etapa: 2 };
const mesclado = mesclarRascunhos([copiaAntiga], [rascunho]);
conferir("mescla fica com a cópia mais recente do mesmo rascunho",
  mesclado.length === 1 && mesclado[0].etapa === 3);

// Não apagar sem confirmação.
conferir("descartar sem confirmar não apaga nada",
  descartarRascunho(dois, "rascunho-teste-1", false).length === 2);
conferir("descartar confirmando apaga só aquele",
  descartarRascunho(dois, "rascunho-teste-1", true).length === 1);

// Limpar só após gerar com sucesso; falha preserva.
conferir("gerar falhando preserva o rascunho",
  limparRascunhoAposGeracao(dois, "rascunho-teste-1", false).length === 2);
conferir("gerar com sucesso limpa o rascunho correspondente",
  limparRascunhoAposGeracao(dois, "rascunho-teste-1", true).length === 1);

// Tela recém-aberta não vira rascunho; trabalho começado, sim.
const vazio = {
  pacienteId: null,
  coletas: [novaColetaManual("manual-1")],
  buscaMarcador: "",
  valorTexto: "",
};
conferir("estado vazio não é rascunho", !rascunhoTemConteudo(vazio));
conferir("com paciente escolhido já é rascunho",
  rascunhoTemConteudo({ ...vazio, pacienteId: "paciente-ficticio" }));

// Formato estranho não quebra nem inventa rascunho.
conferir("rascunho adulterado vira null",
  interpretarRascunho({ versao: 99 }) === null &&
    interpretarRascunho("texto") === null &&
    interpretarRascunho(null) === null);
gravarRascunhosNoNavegador(armazenamento, []);
conferir("lista vazia limpa o navegador",
  carregarRascunhosDoNavegador(armazenamento).length === 0);

// Excluir coleta por engano atualiza o rascunho: a excluída não
// volta ao recarregar, e a vazia não conta no resumo.
const rascunhoComEngano = {
  versao: 1,
  id: "rascunho-engano",
  pacienteId: "paciente-ficticio",
  pacienteNome: "Paciente Fictícia",
  etapa: 3,
  servicos: ["exame"],
  coletaAtivaId: "engano",
  coletas: [coletaAnexo, novaColetaManual("engano")],
  buscaMarcador: "",
  marcadorEscolhidoId: null,
  valorTexto: "",
  atualizado_em: "2026-06-10T12:00:00.000Z",
};
conferir("resumo do rascunho não conta a coleta vazia",
  resumoRascunho(rascunhoComEngano).coletas === 1);
const rascunhoAposExcluir = {
  ...rascunhoComEngano,
  coletaAtivaId: "anexo-1",
  coletas: excluirColeta(rascunhoComEngano.coletas, "engano", false, "manual-nova"),
  atualizado_em: "2026-06-10T12:05:00.000Z",
};
gravarRascunhosNoNavegador(
  armazenamento,
  guardarRascunhoNaLista([rascunhoComEngano], rascunhoAposExcluir),
);
const relidoAposExcluir = carregarRascunhosDoNavegador(armazenamento);
conferir("rascunho após excluir: coleta excluída não volta ao recarregar",
  relidoAposExcluir.length === 1 &&
    relidoAposExcluir[0].coletas.length === 1 &&
    relidoAposExcluir[0].coletas[0].id === "anexo-1");

// Id de coleta repetido no rascunho restaurado ganha sufixo:
// excluir uma não pode mexer na outra.
const rascunhoIdsRepetidos = interpretarRascunho({
  ...rascunhoComEngano,
  coletas: [coletaAnexo, { ...coletaAnexo, titulo: "copia.pdf" }],
});
conferir("rascunho com id de coleta repetido: repetida ganha sufixo único",
  rascunhoIdsRepetidos.coletas[0].id === "anexo-1" &&
    rascunhoIdsRepetidos.coletas[1].id === "anexo-1-2");

if (falhas) {
  console.error(`\n${falhas} teste(s) do rascunho falharam.`);
  process.exit(1);
}
console.log("\nTodos os testes do rascunho passaram.");
