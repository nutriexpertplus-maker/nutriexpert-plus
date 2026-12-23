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
conferir("unidade divergente avisada", avisos.some((a) => a.includes("Unidade do laudo")), avisos.join(" | "));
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
conferir("OCR: mUl/L corrigido para mUI/L", fotoPorId["tsh-ultrassensivel"]?.unidade === "mUI/L", fotoPorId["tsh-ultrassensivel"]?.unidade);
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

if (falhas) { console.error(`${falhas} teste(s) falharam`); process.exit(1); }
console.log("Todos os testes do parser do laudo e do OCR local passaram.");
