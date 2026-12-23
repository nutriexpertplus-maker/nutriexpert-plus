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
cpSync(`${raiz}data/marcadores.json`, `${destino}/data/marcadores.json`);

const ts = createRequire(import.meta.url)("typescript");
for (const nome of ["texto", "quartis", "marcadores", "anamnese", "paciente-area", "ciclo", "fase-b", "laudo-ocr", "laudo-pdf"]) {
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

if (falhas) { console.error(`${falhas} teste(s) falharam`); process.exit(1); }
console.log("Todos os testes do parser do laudo e do OCR local passaram.");
