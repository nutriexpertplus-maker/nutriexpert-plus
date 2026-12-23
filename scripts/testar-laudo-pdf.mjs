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
for (const nome of ["texto", "quartis", "marcadores", "anamnese", "paciente-area", "ciclo", "fase-b", "laudo-pdf"]) {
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

if (falhas) { console.error(`${falhas} teste(s) falharam`); process.exit(1); }
console.log("Todos os testes do parser do laudo passaram.");
