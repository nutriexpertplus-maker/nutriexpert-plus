// Testes puros do parser do laudo (Fase 2), com laudos fictícios.
// Transpila os módulos lib/ para /tmp e roda as asserções em Node,
// sem dados reais de paciente e sem rede.
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-laudo";
mkdirSync(`${destino}/lib`, { recursive: true });
mkdirSync(`${destino}/data`, { recursive: true });
cpSync(`${raiz}data/banco-marcadores-camadas.json`, `${destino}/data/banco-marcadores-camadas.json`);

const ts = createRequire(import.meta.url)("typescript");
for (const nome of ["texto", "quartis", "marcadores", "anamnese", "paciente-area", "ciclo", "fase-b", "laudo-ocr", "laudo-pdf", "laudo-lote"]) {
  const fonte = readFileSync(`${raiz}lib/${nome}.ts`, "utf8");
  const saida = ts.transpileModule(fonte, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText.replace(/require\("@\/lib\/([a-z-]+)"\)/g, 'require("./$1")')
    .replace(/require\("@\/data\/([a-z-]+)\.json"\)/g, 'require("../data/$1.json")');
  writeFileSync(`${destino}/lib/${nome}.js`, saida);
}

const { analisarTextoLaudo, avisosItemExtraido } = createRequire(import.meta.url)(
  `${destino}/lib/laudo-pdf.js`,
);

let falhas = 0;
function conferir(rotulo, condicao, detalhe = "") {
  if (condicao) console.log(`ok - ${rotulo}`);
  else { falhas++; console.error(`FALHOU - ${rotulo} ${detalhe}`); }
}

const laudo = `
Laboratório: Laboratório Fictício de Análises
Data da coleta: 10/06/2026
Hemograma
Hemoglobina 13,2 g/dL 12,0 - 15,5
Hematócrito 39,5 % 36 - 46
Plaquetas 250.000 /mm3 150.000 - 450.000
Triglicerídeos 150 mg/dL < 150
HDL-colesterol 50 mg/dL > 40
Ferritina 85 ng/mL 15 - 150
Estradiol 120 pg/mL
Vitamina D 38 ng/mL 30 - 100
TSH 2,4 mUI/L 0,4 - 4,5
Exame Inventado XPTO 7,7 mg/dL 1 - 10
`;
const extraido = analisarTextoLaudo(laudo);
const porId = Object.fromEntries(extraido.itens.map((i) => [i.marcador_id, i]));
conferir("data da coleta lida", extraido.data_coleta === "2026-06-10", extraido.data_coleta);
conferir("laboratório lido", extraido.laboratorio?.includes("Fictício"));
conferir("hemoglobina com vírgula decimal", porId["hemoglobina"]?.valor === 13.2);
conferir("referência impressa capturada", porId["hemoglobina"]?.referencia_laudo === "12,0 - 15,5");
conferir("plaquetas com ponto de milhar", porId["plaquetas"]?.valor === 250000, String(porId["plaquetas"]?.valor));
conferir("triglicerídeos reconhecido", porId["triglicerideos"]?.valor === 150);
conferir("HDL reconhecido sem confundir", porId["hdl-colesterol"]?.valor === 50);
conferir("ferritina reconhecida", porId["ferritina-serica"]?.valor === 85);
conferir("estradiol (hormônio) reconhecido", porId["estradiol"]?.valor === 120);
conferir("vitamina D reconhecida", porId["vitamina-d3-25-hidroxi"]?.valor === 38, JSON.stringify(Object.keys(porId)));
conferir("TSH reconhecido", porId["tsh-ultrassensivel"]?.valor === 2.4);
conferir("desconhecido listado, sem chute",
  extraido.nao_reconhecidos.some((l) => l.includes("XPTO")));

const divergente = analisarTextoLaudo("Ferritina 8,5 µg/dL 1,5 - 15,0");
const itemDiv = divergente.itens[0];
const avisos = avisosItemExtraido(itemDiv, itemDiv.valor, itemDiv.unidade, ["ferritina-serica"]);
conferir("conversão conhecida declarada (µg/dL para ng/mL)",
  itemDiv.valor === 85 && itemDiv.unidade === "ng/mL" &&
    avisos.some((a) => a.includes("Unidade convertida")),
  `${itemDiv.valor} ${itemDiv.unidade} | ${avisos.join(" | ")}`);
conferir("duplicidade avisada", avisos.some((a) => a.includes("já está lançado")));
conferir("referência diferente avisada", avisos.some((a) => a.includes("Referência impressa")));

const absurdo = analisarTextoLaudo("Vitamina D 38000 ng/mL");
conferir("valor absurdo avisado",
  avisosItemExtraido(absurdo.itens[0], 38000, "ng/mL", []).some((a) => a.includes("muito acima")));

const semData = analisarTextoLaudo("Hemoglobina 13,2 g/dL");
conferir("sem data fica null (tela pede preenchimento)", semData.data_coleta === null);

// OCR local: texto simulado de foto, com erros comuns de leitura.
const {
  detectarTipoArquivo,
  normalizarTextoOcr,
  confiancaDoTrecho,
  LIMITE_CONFIANCA_BAIXA,
} = createRequire(import.meta.url)(`${destino}/lib/laudo-ocr.js`);

conferir("foto JPG detectada", detectarTipoArquivo({ name: "laudo.jpg", type: "image/jpeg" }) === "imagem");
conferir("foto PNG detectada pela extensão", detectarTipoArquivo({ name: "laudo.PNG", type: "" }) === "imagem");
conferir("PDF detectado", detectarTipoArquivo({ name: "laudo.pdf", type: "application/pdf" }) === "pdf");
conferir("outro arquivo recusado", detectarTipoArquivo({ name: "laudo.docx", type: "" }) === "outro");

const textoFoto = normalizarTextoOcr(`
Laboratório: Laboratório Fictício de Análises
Data da coleta: 10/06/2026
Hemoglobina 13,2 g/d1 12,0 - 15,5
Ferritina 85 ng/rnL 15 - 150
Vitamina D 38 ng/mL 30 - 100
Plaquetas 250.000 /mm3 150.000 - 450.000
TSH 2,4 mUl/L 0,4 - 4,5
Exame Inventado XPTO 7,7 mg/dL 1 - 10
`);
const foto = analisarTextoLaudo(textoFoto);
const fotoPorId = Object.fromEntries(foto.itens.map((i) => [i.marcador_id, i]));
conferir("OCR: g/d1 corrigido para g/dL", fotoPorId["hemoglobina"]?.unidade === "g/dL", fotoPorId["hemoglobina"]?.unidade);
conferir("OCR: ng/rnL corrigido para ng/mL", fotoPorId["ferritina-serica"]?.unidade === "ng/mL", fotoPorId["ferritina-serica"]?.unidade);
conferir("OCR: mUl/L convertido e declarado na unidade padrão",
  fotoPorId["tsh-ultrassensivel"]?.unidade === "µIU/mL" &&
    fotoPorId["tsh-ultrassensivel"]?.observacoes?.some((o) => o.includes("convertida")),
  fotoPorId["tsh-ultrassensivel"]?.unidade);
conferir("OCR: valores lidos sem alteração", fotoPorId["hemoglobina"]?.valor === 13.2 && fotoPorId["vitamina-d3-25-hidroxi"]?.valor === 38);
conferir("OCR: desconhecido listado, sem chute",
  foto.nao_reconhecidos.some((l) => l.includes("XPTO")));

const palavras = [
  { texto: "Hemoglobina", confianca: 96 },
  { texto: "13,2", confianca: 92 },
  { texto: "Ferritina", confianca: 55 },
  { texto: "85", confianca: 48 },
];
const confHemoglobina = confiancaDoTrecho(palavras, fotoPorId["hemoglobina"].trecho);
const confFerritina = confiancaDoTrecho(palavras, fotoPorId["ferritina-serica"].trecho);
conferir("OCR: confiança alta calculada", confHemoglobina >= LIMITE_CONFIANCA_BAIXA, String(confHemoglobina));
conferir("OCR: confiança baixa calculada", confFerritina < LIMITE_CONFIANCA_BAIXA, String(confFerritina));
conferir("OCR: sem palavra casada, confiança null",
  confiancaDoTrecho(palavras, "Trecho que não existe") === null);

const itemBaixa = { ...fotoPorId["ferritina-serica"], confianca: confFerritina };
conferir("OCR: baixa confiança avisada na conferência",
  avisosItemExtraido(itemBaixa, itemBaixa.valor, itemBaixa.unidade, [])
    .some((a) => a.includes("baixa confiança")));
const itemAlta = { ...fotoPorId["hemoglobina"], confianca: confHemoglobina };
conferir("OCR: confiança alta sem aviso de leitura",
  !avisosItemExtraido(itemAlta, itemAlta.valor, itemAlta.unidade, [])
    .some((a) => a.includes("baixa confiança")));


// Falsos positivos do teste real dela, simulados sem dado de paciente:
// nota interpretativa e linha de referência não podem virar item.
const falsos = analisarTextoLaudo(`
interferem no metabolismo da vitamina D, diabetes mellitus tipo 1,
Ht 3º TRIMESTRE: DE 0,80 A 1,30 ng/dL
Vitamina D 30 - 100 ng/mL
Hematócrito 3 ng/dL
Nota: a ferritina pode subir em processos inflamatórios, valores acima de 300 ng/mL merecem atenção
Método: quimioluminescência para vitamina D, sensibilidade de 4 ng/mL
`);
conferir("nota interpretativa não vira vitamina D",
  !falsos.itens.some((i) => i.marcador_id === "vitamina-d3-25-hidroxi"),
  JSON.stringify(falsos.itens));
conferir("linha de trimestre/referência não vira hematócrito",
  !falsos.itens.some((i) => i.marcador_id === "hematocrito"));
conferir("faixa de referência sozinha não vira resultado", falsos.itens.length === 0,
  JSON.stringify(falsos.itens));
conferir("descartes vêm com motivo visível",
  falsos.descartados.length >= 3 &&
    falsos.descartados.every((d) => d.motivo.length > 10),
  JSON.stringify(falsos.descartados));

// Laudo fictício completo, estilo laboratório brasileiro, com notas,
// referências por sexo/trimestre, método e colunas espaçadas: só as
// linhas de resultado entram, uma por marcador.
const completo = analisarTextoLaudo(`
Laboratório: Laboratório Fictício de Análises Clínicas
Data da coleta: 12/06/2026
HEMOGRAMA
Hemácias                 4,60    milhões/mm³   4,00 - 5,00
Hb                       13,4    g/dL          12,0 - 15,5
Ht                       40,1    %             36,0 - 46,0
Leucócitos               6.800   /mm³          4.000 - 10.000
Plaquetas                265.000 /mm³          150.000 - 450.000
Valores de referência do hemograma variam por idade e sexo.
BIOQUÍMICA
Glicose                  92      mg/dL         70 - 99
Colesterol total         188     mg/dL         < 190
HDL-colesterol           55      mg/dL         > 40
Triglicerídeos           132     mg/dL         < 150
Ferritina                64      ng/mL         15 - 150
Vitamina D
38 ng/mL 30 - 100
Nota: interferem no metabolismo da vitamina D, diabetes mellitus tipo 1, uso de anticonvulsivantes e doença renal.
TSH                      2,10    mUI/L         0,40 - 4,50
Estradiol                145     pg/mL
Progesterona             0,9     ng/mL
Referência progesterona: fase folicular 0,2 - 1,5 ng/mL; fase lútea 2,0 - 25,0 ng/mL
Método: eletroquimioluminescência
Exame Inventado XPTO     7,7     mg/dL         1 - 10
`);
const completoPorId = Object.fromEntries(completo.itens.map((i) => [i.marcador_id, i]));
conferir("laudo completo: hemácias", completoPorId["hemacias"]?.valor === 4.6);
conferir("laudo completo: Hb com contexto de hemograma", completoPorId["hemoglobina"]?.valor === 13.4);
conferir("laudo completo: Ht com contexto de hemograma", completoPorId["hematocrito"]?.valor === 40.1);
conferir("laudo completo: leucócitos", completoPorId["leucocitos"]?.valor === 6800);
conferir("laudo completo: glicose", completoPorId["glicose"]?.valor === 92);
conferir("laudo completo: vitamina D da linha de resultado (duas linhas)",
  completoPorId["vitamina-d3-25-hidroxi"]?.valor === 38);
conferir("laudo completo: um item por marcador, sem duplicar vitamina D",
  completo.itens.filter((i) => i.marcador_id === "vitamina-d3-25-hidroxi").length === 1);
conferir("laudo completo: nota da vitamina D descartada com motivo",
  completo.descartados.some((d) => d.marcador_id === "vitamina-d3-25-hidroxi"));
conferir("laudo completo: progesterona do resultado, não da referência por fase",
  completoPorId["progesterona"]?.valor === 0.9);
conferir("laudo completo: desconhecido listado", completo.nao_reconhecidos.some((l) => l.includes("XPTO")));

// Sigla curta sem contexto, unidade incompatível e duplicidade.
const siglaSemContexto = analisarTextoLaudo("Ht 40,1 % 36 - 46");
conferir("Ht sem contexto de hemograma não entra direto",
  siglaSemContexto.itens.length === 0 &&
    siglaSemContexto.descartados.some((d) => d.motivo.includes("hemograma")));
const incompativel = analisarTextoLaudo("Hemograma\nHematócrito 40,1 ng/dL");
conferir("hematócrito em ng/dL descartado por unidade incompatível",
  incompativel.itens.length === 0 &&
    incompativel.descartados.some((d) => d.motivo.includes("incompatível")));
const duplicado = analisarTextoLaudo(
  "Vitamina D 38 ng/mL 30 - 100\nVitamina D 41 ng/mL",
);
conferir("duplicidade: fica a linha mais completa e a outra é descartada",
  duplicado.itens.length === 1 && duplicado.itens[0].valor === 38 &&
    duplicado.descartados.some((d) => d.motivo.includes("mesmo marcador")));
const colunas = analisarTextoLaudo(
  "Hemograma\nHemoglobina    13,2    g/dL    12,0 - 15,5\nFerritina 85\nng/mL 15 - 150",
);
conferir("colunas espaçadas e unidade na linha seguinte",
  colunas.itens.some((i) => i.marcador_id === "hemoglobina" && i.valor === 13.2) &&
    colunas.itens.some((i) => i.marcador_id === "ferritina-serica" && i.valor === 85),
  JSON.stringify(colunas.itens));

const descritores = analisarTextoLaudo(
  "Vitamina D, 25-hidroxi: 38 ng/mL\nTSH ultrassensível 2,4 mUI/L",
);
conferir("descritor entre nome e valor não quebra a leitura",
  descritores.itens.length === 2 &&
    descritores.itens[0].valor === 38 &&
    descritores.itens[1].valor === 2.4,
  JSON.stringify(descritores.itens));


// Bloco de exame dos laudos reais dela, simulado sem dado de paciente:
// título, material/método e Resultado algumas linhas depois; perfil
// lipídico com valor na coluna da esquerda; hemograma pontilhado com
// unidade perdida no OCR; data de coleta com ano de dois dígitos.
const bloco = analisarTextoLaudo(`
CREATININA
Material Sangue Valores de Referência:
Método Cálculo
Homem (Adulto) : De 0,7 a 1,3 mg/dL
Mulher (Adulto) : De 0,5 a 1,1 mg/dL
Resultado: 0,90 mg/dL Recém-Nascido : De 0,3 a 1,0 mg/dL
Coleta: 10/06/26 08:00
25-HIDROXIVITAMINA D
(DATA DA COLETA : 10/06/2026) COLETA DE AMOSTRA NÃO REALIZADA PELO LABORATÓRIO
MÉTODO: QUIMIOLUMINESCÊNCIA
à RESULTADO: 38,0 ng/mL
VALORES DE REFERÊNCIA:
DEFICIENTE : INFERIOR A 20 ng/mL
HEMOGLOBINA GLICOSILADA
Material: Sangue Total
Método: HPLC
RESULTADO......cccc os HbAIC: 5,7 %
GME ( Glicemia média estimada ) Resultado : 117 mg/dl
PERFIL LIPÍDICO
Colesterol total Valores de Referência:
De 2 a 19 anos:
188 mg/dL Desejável inferior a 190 mg/dL
HDL - Colesterol Valores de Referência:
Adultos acima de 20 anos: Superior a 40 mg/dL
55 mg/dL Crianças e adolescentes.: Superior a 45 mg/dL
ERITROGRAMA Homens Mulheres
Hemácias.....ccocccssseoto 4,60 milh/mm³ 4,50 - 5,90 4,00 - 5,00
Hemoglobina.......ccc... 13,4 g 14,0 - 18,0 12,0 - 15,5
Hematócrito;.evseciestest. 40,1 $ 42 - 52 36 - 46
Segmentados......vers.re? 58 3.944 40 - 75
Plaquetas...............: 265.000 /mn³ 150.000 - 450.000
`);
const blocoPorId = Object.fromEntries(bloco.itens.map((i) => [i.marcador_id, i]));
conferir("bloco: creatinina depois das referências", blocoPorId["creatinina"]?.valor === 0.9, JSON.stringify(Object.keys(blocoPorId)));
conferir("bloco: vitamina D com lixo antes de RESULTADO", blocoPorId["vitamina-d3-25-hidroxi"]?.valor === 38);
conferir("bloco: HbA1c pontilhado", blocoPorId["hemoglobina-glicada-a1c"]?.valor === 5.7);
conferir("bloco: glicemia média estimada", blocoPorId["glicose-estimada-media"]?.valor === 117);
conferir("lipídico: colesterol total na coluna da esquerda", blocoPorId["colesterol-total"]?.valor === 188);
conferir("lipídico: HDL na coluna da esquerda", blocoPorId["hdl-colesterol"]?.valor === 55);
conferir("hemograma pontilhado: hemácias milh/mm³", blocoPorId["hemacias"]?.valor === 4.6);
conferir("hemograma pontilhado: hemoglobina unidade inferida declarada",
  blocoPorId["hemoglobina"]?.valor === 13.4 &&
    blocoPorId["hemoglobina"]?.observacoes?.some((o) => o.includes("assumida a padrão")));
conferir("hemograma pontilhado: hematócrito $ vira % inferido", blocoPorId["hematocrito"]?.valor === 40.1 && blocoPorId["hematocrito"]?.unidade === "%");
conferir("hemograma pontilhado: segmentados percentual", blocoPorId["segmentados"]?.valor === 58);
conferir("hemograma pontilhado: plaquetas /mn³", blocoPorId["plaquetas"]?.valor === 265000);
conferir("data de coleta com ano de dois dígitos", bloco.data_coleta === "2026-06-10", bloco.data_coleta);

// Vários exames de uma vez: data do nome e agrupamento por data.
const { dataDoNomeArquivo, agruparColetasPorData, novaColetaManual } =
  createRequire(import.meta.url)(`${destino}/lib/laudo-lote.js`);
conferir("data sugerida pelo nome do arquivo",
  dataDoNomeArquivo("exame-04-04-2024.pdf") === "2024-04-04" &&
    dataDoNomeArquivo("exame-2025-03-17.pdf") === "2025-03-17" &&
    dataDoNomeArquivo("exame.pdf") === null);
const coletaA = { ...novaColetaManual("a"), titulo: "a.pdf", dataColeta: "2026-06-10", laboratorio: "Lab A", situacaoCiclo: "menopausa",
  resultados: [{ marcador_id: "glicose", valor: 92, valor_texto: null, unidade: "mg/dL" }] };
const coletaB = { ...novaColetaManual("b"), titulo: "b.pdf", dataColeta: "2026-06-10", laboratorio: "Lab B", situacaoCiclo: "menopausa",
  resultados: [{ marcador_id: "ferritina-serica", valor: 64, valor_texto: null, unidade: "ng/mL" }] };
const coletaC = { ...novaColetaManual("c"), titulo: "c.pdf", dataColeta: "2025-06-10", situacaoCiclo: "menopausa",
  resultados: [{ marcador_id: "glicose", valor: 101, valor_texto: null, unidade: "mg/dL" }] };
const agrupadas = agruparColetasPorData([coletaA, coletaB, coletaC]);
conferir("lote: uma análise por data, ordenadas",
  agrupadas.length === 2 && agrupadas[0].dataColeta === "2025-06-10" &&
    agrupadas[1].resultados.length === 2 && agrupadas[1].laboratorio === "Lab A · Lab B");
const conflito = agruparColetasPorData([
  coletaA,
  { ...coletaB, resultados: [{ marcador_id: "glicose", valor: 140, valor_texto: null, unidade: "mg/dL" }] },
]);
conferir("lote: mesmo marcador com valor diferente na data vira conflito",
  conflito[0].conflitos.length === 1 && conflito[0].resultados.length === 1);

// Botão que não liberava + item aceito editável (23/12/2026).
const {
  bloqueiosParaConferir,
  editarResultadoColeta,
  removerResultadoColeta,
  reabrirItemColeta,
} = createRequire(import.meta.url)(`${destino}/lib/laudo-lote.js`);
const itemConf = (id, decisao) => ({
  item: { id: `item-${id}`, marcador_id: id, nome_extraido: id, trecho: `${id} 10 mg/dL`, valor: 10, valor_texto: null, unidade: "mg/dL", referencia_laudo: null, observacoes: [] },
  valorTexto: "10", unidade: "mg/dL", decisao, arquivoNome: "exame.pdf",
});
const audit = (id) => ({
  marcador_id: id, nome_extraido: id, trecho: `${id} 10 mg/dL`,
  extraido: { valor: 10, valor_texto: null, unidade: "mg/dL" },
  confirmado: { valor: 10, valor_texto: null, unidade: "mg/dL" },
  decisao: "aceito", referencia_laudo: null, observacoes: [],
});
const coletaAceita = {
  ...novaColetaManual("x"), titulo: "exame.pdf", origem: "anexo",
  dataColeta: "2026-06-10", situacaoCiclo: "",
  resultados: [
    { marcador_id: "glicose", valor: 10, valor_texto: null, unidade: "mg/dL" },
    { marcador_id: "ferritina-serica", valor: 64, valor_texto: null, unidade: "ng/mL" },
  ],
  conferencia: [itemConf("glicose", "aceito")],
  auditoriaItens: [audit("glicose")],
};
const semCiclo = bloqueiosParaConferir([coletaAceita], "Feminino");
conferir("bloqueio: aceitou tudo mas falta ciclo, com motivo e coleta",
  semCiclo.length === 1 && semCiclo[0].tipo === "ciclo" &&
    semCiclo[0].coletaId === "x" && semCiclo[0].mensagem.includes("exame.pdf") &&
    semCiclo[0].mensagem.includes("menopausa"), JSON.stringify(semCiclo));
conferir("aceitar todos + ciclo marcado libera (sem bloqueio)",
  bloqueiosParaConferir([{ ...coletaAceita, situacaoCiclo: "menopausa" }], "Feminino").length === 0);
conferir("bloqueio: item pendente nomeia a coleta e a quantidade",
  bloqueiosParaConferir(
    [{ ...coletaAceita, situacaoCiclo: "menopausa", conferencia: [itemConf("glicose", "pendente")] }],
    "Feminino",
  ).some((b) => b.tipo === "pendentes" && b.mensagem.includes("1 item")));
conferir("bloqueio: sem resultado explica",
  bloqueiosParaConferir([novaColetaManual("vazia")], "Masculino")
    .some((b) => b.tipo === "sem_resultados"));
const corrigida = editarResultadoColeta(
  coletaAceita,
  { marcador_id: "glicose", valor: 92, valor_texto: null, unidade: "mg/dL" },
  "92",
);
conferir("editar aceito: lançamento, conferência e auditoria corrigidos, demais intactos",
  corrigida.resultados[0].valor === 92 && corrigida.resultados[1].valor === 64 &&
    corrigida.conferencia[0].valorTexto === "92" &&
    corrigida.auditoriaItens[0].confirmado.valor === 92 &&
    corrigida.auditoriaItens[0].decisao === "aceito_corrigido" &&
    corrigida.auditoriaItens[0].observacoes.some((o) => o.includes("depois de aceitar")));
const removida = removerResultadoColeta(corrigida, "glicose");
conferir("remover aceito: sai do lançamento e volta pendente na conferência",
  removida.resultados.length === 1 && removida.resultados[0].marcador_id === "ferritina-serica" &&
    removida.conferencia[0].decisao === "pendente" &&
    removida.auditoriaItens[0].confirmado === null &&
    removida.auditoriaItens[0].observacoes.some((o) => o.includes("Removido por você")));
const reaberta = reabrirItemColeta(
  { ...coletaAceita, conferencia: [itemConf("glicose", "recusado")] },
  "glicose",
);
conferir("reabrir recusado volta a pendente",
  reaberta.conferencia[0].decisao === "pendente");


// Regressão 23/12/2026 (2ª vez): DUM marcada em todas, mas posterior
// às coletas antigas; pendente duplicado escondido; conflito mesma
// data; edição do lançado visível. Fluxo completo com 5 coletas.
const coletaFluxo = (id, data, dum, extra = {}) => ({
  ...novaColetaManual(id), titulo: `${id}.pdf`, origem: "anexo",
  dataColeta: data, situacaoCiclo: "dum", dum,
  resultados: [{ marcador_id: "glicose", valor: 90, valor_texto: null, unidade: "mg/dL" }],
  conferencia: [itemConf("glicose", "aceito")],
  auditoriaItens: [audit("glicose")], ...extra,
});
const cincoCertas = [
  coletaFluxo("2024", "2024-04-04", "2024-03-20"),
  coletaFluxo("2025a", "2025-03-17", "2025-03-01"),
  coletaFluxo("2025b", "2025-04-17", "2025-04-01"),
  coletaFluxo("2026a", "2026-01-12", "2025-12-28"),
  coletaFluxo("2026b", "2026-12-22", "2026-12-05"),
];
conferir("fluxo completo: 5 coletas aceitas + DUM da época libera",
  bloqueiosParaConferir(cincoCertas, "Feminino").length === 0);
const dumRecente = bloqueiosParaConferir(
  cincoCertas.map((c) => ({ ...c, dum: "2026-12-01" })), "Feminino");
conferir("DUM marcada mas depois da coleta antiga: motivo nomeia as duas datas e a ação",
  dumRecente.length === 4 &&
    dumRecente[0].mensagem.includes("01/12/2026") &&
    dumRecente[0].mensagem.includes("04/04/2024") &&
    dumRecente[0].mensagem.includes("DUM da época") &&
    !dumRecente[0].mensagem.includes("falta o ciclo"),
  JSON.stringify(dumRecente.map((b) => b.mensagem)));
const pendenteDup = bloqueiosParaConferir(
  [coletaFluxo("dup", "2026-06-10", "2026-06-01",
    { conferencia: [itemConf("glicose", "aceito"), itemConf("glicose", "pendente")] })],
  "Feminino");
conferir("pendente duplicado escondido: motivo nomeia coleta e marcador",
  pendenteDup.length === 1 && pendenteDup[0].tipo === "pendentes" &&
    pendenteDup[0].mensagem.includes("dup.pdf") &&
    pendenteDup[0].mensagem.includes("glicose"));
const conflitoBloqueio = bloqueiosParaConferir([
  coletaFluxo("a", "2026-06-10", "2026-06-01"),
  { ...coletaFluxo("b", "2026-06-10", "2026-06-01"),
    resultados: [{ marcador_id: "glicose", valor: 140, valor_texto: null, unidade: "mg/dL" }] },
], "Feminino");
conferir("conflito mesma data: motivo nomeia marcador e onde resolver",
  conflitoBloqueio.some((b) => b.tipo === "conflito" &&
    b.mensagem.includes("glicose") && b.mensagem.includes("Editar") === false &&
    b.mensagem.includes("resultados lançados")));
const fonteFluxo = readFileSync(`${raiz}components/FluxoNovaAnalise.tsx`, "utf8");
conferir("tela: motivos no topo da etapa e acima do botão, mesma validação",
  (fonteFluxo.match(/<PainelBloqueios/g) ?? []).length >= 4 &&
    fonteFluxo.includes("falta ${bloqueios.length} item(ns) acima") &&
    !fonteFluxo.includes("coletasComErroCiclo"));
conferir("tela: lançados antes da conferência, com Editar aceito/Reabrir/Remover",
  fonteFluxo.indexOf("Resultados aceitos e lançados nesta coleta") <
    fonteFluxo.indexOf("<ConferenciaLaudo") &&
    fonteFluxo.includes("Editar aceito") &&
    fonteFluxo.includes("aoReabrir={") &&
    fonteFluxo.includes("Ir direto ao ponto"));

// Regressão 23/12/2026 (3ª vez): clicou em inserir exame manual
// por engano e não conseguia deletar a coleta para analisar.
const {
  avaliarExclusaoColeta,
  coletaEstaVazia,
  excluirColeta,
} = createRequire(import.meta.url)(`${destino}/lib/laudo-lote.js`);
const manualEngano = { ...novaColetaManual("engano"), dataColeta: "2026-06-10" };
conferir("coleta manual vazia: reconhecida como vazia, sai sem confirmação",
  coletaEstaVazia(manualEngano) &&
    avaliarExclusaoColeta(manualEngano).precisaConfirmacao === false);
const semEngano = excluirColeta(
  [...cincoCertas, manualEngano], "engano", false, "manual-nova");
conferir("excluir manual vazia direto: some, as 5 coletas ficam intactas",
  semEngano.length === 5 && !semEngano.some((c) => c.id === "engano"));
conferir("coleta manual vazia não bloqueia nem conta como pendência",
  bloqueiosParaConferir([...cincoCertas, manualEngano], "Feminino").length === 0);
const avaliacaoComResultados = avaliarExclusaoColeta(cincoCertas[0]);
conferir("coleta com resultados: confirmação nomeia o que se perde",
  avaliacaoComResultados.precisaConfirmacao === true &&
    avaliacaoComResultados.mensagemConfirmacao.includes("1 resultado(s) lançado(s)") &&
    avaliacaoComResultados.mensagemConfirmacao.includes("2024.pdf"));
conferir("sem confirmar, coleta com resultados não é excluída",
  excluirColeta(cincoCertas, "2024", false, "manual-nova").length === 5);
conferir("confirmando, coleta com resultados é excluída e as demais ficam",
  excluirColeta(cincoCertas, "2024", true, "manual-nova").length === 4);
const anexoPendente = {
  ...novaColetaManual("anexo-engano"), titulo: "errado.pdf", origem: "anexo",
  conferencia: [itemConf("glicose", "pendente")],
};
conferir("coleta de anexo por engano: pendentes pedem confirmação nomeada",
  avaliarExclusaoColeta(anexoPendente).precisaConfirmacao === true &&
    avaliarExclusaoColeta(anexoPendente).mensagemConfirmacao.includes("aguardando sua decisão") &&
    excluirColeta([anexoPendente, ...cincoCertas], "anexo-engano", true, "manual-nova").length === 5);
const unicaExcluida = excluirColeta([manualEngano], "engano", false, "manual-nova");
conferir("excluir a única coleta: entra manual vazia nova, sem bloquear",
  unicaExcluida.length === 1 && unicaExcluida[0].id === "manual-nova" &&
    coletaEstaVazia(unicaExcluida[0]));
conferir("tela: Excluir coleta com texto em toda coleta e cancelar manual",
  fonteFluxo.includes("Excluir coleta") &&
    fonteFluxo.includes("excluirColetaDaTela(coleta)") &&
    !fonteFluxo.includes("botao-icone-perigo") &&
    fonteFluxo.includes("Cancelar lançamento manual") &&
    fonteFluxo.includes("não bloqueia a análise nem conta como"));

// Regressão 23/12/2026 (4ª vez): "há o botão, mas não exclui".
// A coleta manual dela tinha conteúdo, então a exclusão dependia
// de window.confirm — bloqueado em silêncio no navegador dela, o
// clique não fazia nada e nenhum aviso aparecia. Confirmação
// agora é na própria tela, com retorno visual e rascunho gravado
// na hora (verificado clicando de verdade em jsdom: 1º toque abre
// o painel, 2º exclui, recarregar não ressuscita).
conferir("tela: nenhuma confirmação nativa no fluxo (window.confirm fora)",
  !fonteFluxo.includes("window.confirm("));
conferir("tela: confirmação de exclusão na própria tela, em dois toques",
  fonteFluxo.includes("Sim, excluir esta") &&
    fonteFluxo.includes("Cancelar, manter a coleta") &&
    fonteFluxo.includes("confirmandoExclusaoColetaId"));
conferir("tela: retorno visual imediato e rascunho gravado na hora ao excluir",
  fonteFluxo.includes("avisoExclusaoColeta") &&
    fonteFluxo.includes("persistirRascunhoAgora(restantes, coletaAtivaNova)"));

// Banco expandido em lote conferido: catálogo presente nos livros
// reconhece com unidade do laudo preservada; nota não vira item.
const expandido = analisarTextoLaudo(
  "ACTH 32 pg/mL 10 - 60\nNota: o ACTH pode subir com estresse, valores acima de 100 pg/mL merecem atenção",
);
conferir("catálogo expandido reconhecido (ACTH) com unidade do laudo",
  expandido.itens.some((i) => i.nome_extraido === "ACTH" && i.valor === 32 && i.unidade === "pg/mL"),
  JSON.stringify(expandido.itens));
conferir("catálogo expandido: aviso de unidade a conferir na conferência",
  expandido.itens[0]?.observacoes?.some((o) => o.includes("catálogo expandido")));
conferir("catálogo expandido: nota não vira segundo item",
  expandido.itens.filter((i) => i.nome_extraido === "ACTH").length === 1);

if (falhas) { console.error(`${falhas} teste(s) falharam`); process.exit(1); }
console.log("Todos os testes do parser do laudo e do OCR local passaram.");
