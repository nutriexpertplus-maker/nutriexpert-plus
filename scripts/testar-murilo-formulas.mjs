// Testes puros das fórmulas do Murilo (caderno Sugestões de Fórmulas,
// aprovado em 30/12/2026): fichas novas marcadas com indicação
// declarada, sinergias declaradas com fonte e modelos editáveis de
// polivitamínico por público + Lipodetox, sem dose copiada.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-murilo-formulas";
mkdirSync(`${destino}/lib`, { recursive: true });

const ts = createRequire(import.meta.url)("typescript");
for (const nome of ["texto", "meus-protocolos", "modelos-murilo-formulas"]) {
  const fonte = readFileSync(`${raiz}lib/${nome}.ts`, "utf8");
  const saida = ts.transpileModule(fonte, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  writeFileSync(`${destino}/lib/${nome}.js`, saida);
}

const {
  MODELOS_MURILO_FORMULAS,
  MODELO_POLIVITAMINICO_ADULTO,
  MODELO_POLIVITAMINICO_IDOSO,
  MODELO_POLIVITAMINICO_CRIANCA,
  MODELO_POLIVITAMINICO_GESTANTE,
  MODELO_LIPODETOX,
  copiaModeloMuriloFormulas,
} = createRequire(import.meta.url)(`${destino}/lib/modelos-murilo-formulas.js`);
const { prepararParaSalvar, validarMeuProtocolo } =
  createRequire(import.meta.url)(`${destino}/lib/meus-protocolos.js`);
const dados = JSON.parse(readFileSync(`${raiz}data/ativos.json`, "utf8"));
const ativos = dados.ativos;
const porId = new Map(ativos.map((a) => [a.id, a]));

let falhas = 0;
function conferir(rotulo, condicao, detalhe = "") {
  if (condicao) console.log(`ok - ${rotulo}`);
  else {
    falhas++;
    console.error(`FALHOU - ${rotulo} ${detalhe}`);
  }
}

// Fichas novas marcadas
const NOVAS = [
  "epicor", "biointestil", "microbiomex", "ibs-care", "ganoderma-lucidum",
  "pool-bio-mamps", "biosil", "siliciumax", "pectina", "goma-guar",
  "espinheira-santa", "betaina-hcl", "genisteina",
];
for (const id of NOVAS) {
  const a = porId.get(id);
  conferir(`ficha nova ${id} existe uma vez`, ativos.filter((x) => x.id === id).length === 1);
  conferir(
    `${id} marcada incompleta/conferência pendente`,
    a.completude === "incompleta" &&
      a.selos.includes("ficha_incompleta") &&
      a.selos.includes("conferencia_pendente"),
  );
  conferir(
    `${id} indicação declarada, não evidência`,
    /declarada pelo autor\/fornecedor, não evidência do sistema/i.test(
      JSON.stringify(a.ficha),
    ) && a.evidencia === "",
  );
  conferir(
    `${id} sem dose copiada`,
    /dose a conferir/i.test(a.dose_tipica) && !/\d+\s*(mg|mcg|g|ml|ui)\b/i.test(a.dose_tipica),
    a.dose_tipica,
  );
}
conferir(
  "Wellmune/Exsynutriment/Nutricolin não duplicados",
  ["wellmune", "exsynutriment", "nutricolin"].every(
    (id) => ativos.filter((x) => x.id === id).length === 1,
  ),
);
conferir(
  "BioSil relacionado sem fundir",
  ["nutricolin", "exsynutriment", "silicio-organico"].every((id) =>
    porId.get("biosil").relacoes.includes(id),
  ),
);
conferir(
  "meta registra a fonte do caderno",
  /Murilo/.test(dados.meta.murilo_formulas_2026_12_30?.fonte ?? ""),
);

// Sinergias declaradas com fonte
function sinergiasDe(id) {
  const s = porId.get(id).ficha.sinergias;
  return Array.isArray(s) ? s : [s].filter(Boolean);
}
conferir(
  "sinergia declarada Biointestil + ômega 3 (SIBO) com fonte",
  sinergiasDe("biointestil").some(
    (s) => /Ômega 3/.test(s) && /caderno do Murilo/.test(s) && /não evidência/.test(s),
  ),
);
conferir(
  "sinergia declarada das fibras prebióticas juntas com fonte",
  ["pectina", "goma-guar"].every((id) =>
    sinergiasDe(id).some((s) => /Inulina/.test(s) && /butirato/.test(s)),
  ),
);
conferir(
  "sinergia declarada Lipodetox na ficha do Morosil com fonte",
  sinergiasDe("morosil").some((s) => /Cactin/.test(s) && /Lipodetox/.test(s)) &&
    sinergiasDe("morosil").some((s) => /Altilix/.test(s) && /Lipodetox/.test(s)),
);

// Modelos editáveis
conferir("seis modelos (4 públicos + Vitamix + Lipodetox)", MODELOS_MURILO_FORMULAS.length === 6);
for (const { nome, modelo } of MODELOS_MURILO_FORMULAS) {
  conferir(`${nome}: válido para salvar`, validarMeuProtocolo(modelo).length === 0);
  conferir(
    `${nome}: nenhuma dose copiada`,
    modelo.ativos.every((a) => a.dose === "" && a.frequencia === ""),
  );
  conferir(
    `${nome}: todo ativo_id existe na biblioteca`,
    modelo.ativos.every((a) => !a.ativo_id || porId.has(a.ativo_id)),
    modelo.ativos.filter((a) => a.ativo_id && !porId.has(a.ativo_id)).map((a) => a.ativo_id).join(","),
  );
  conferir(
    `${nome}: sem ficha marcado e sem prescrição automática`,
    modelo.ativos
      .filter((a) => !a.ativo_id)
      .every((a) => /sem ficha/i.test(a.observacao ?? "")) &&
      /sem prescrição automática|nada aqui é prescrição automática/i.test(
        `${modelo.modo_uso} ${modelo.descricao}`,
      ),
  );
  const preparado = prepararParaSalvar(copiaModeloMuriloFormulas(modelo));
  conferir(
    `${nome}: bloco/observação sobrevivem ao salvar`,
    preparado.ativos.length === modelo.ativos.length &&
      preparado.ativos.every((a) => a.bloco && a.observacao),
  );
}

const nomes = (m) => m.ativos.map((a) => a.nome);
conferir(
  "adulto sem ferro/vitamina C/E; idoso com ferro e C/E",
  !nomes(MODELO_POLIVITAMINICO_ADULTO).some((n) => /Ferro|Vitamina C|Vitamina E/.test(n)) &&
    nomes(MODELO_POLIVITAMINICO_IDOSO).some((n) => /Ferro/.test(n)) &&
    nomes(MODELO_POLIVITAMINICO_IDOSO).some((n) => /Vitamina E/.test(n)),
);
conferir(
  "criança sem cromo/vanádio e com alerta idade/peso",
  !nomes(MODELO_POLIVITAMINICO_CRIANCA).some((n) => /Cromo|Vanádio/.test(n)) &&
    /idade e peso/.test(MODELO_POLIVITAMINICO_CRIANCA.contraindicacoes),
);
conferir(
  "gestante sem vanádio/ferro e com alerta vitamina A/pré-natal",
  !nomes(MODELO_POLIVITAMINICO_GESTANTE).some((n) => /Vanádio|Ferro/.test(n)) &&
    /vitamina A/i.test(MODELO_POLIVITAMINICO_GESTANTE.contraindicacoes) &&
    /pré-natal/.test(MODELO_POLIVITAMINICO_GESTANTE.contraindicacoes),
);
conferir(
  "Lipodetox ligado a Morosil/Cactin/Altilix + lipólise opcional",
  ["morosil", "cactin", "altilix", "curcumina", "resveratrol", "genisteina", "piperina"].every(
    (id) => MODELO_LIPODETOX.ativos.some((a) => a.ativo_id === id),
  ) &&
    MODELO_LIPODETOX.ativos.some((a) => /opcional/.test(a.bloco)),
);
const copia = copiaModeloMuriloFormulas(MODELO_LIPODETOX);
copia.ativos[0].nome = "Alterado";
conferir("cópia editável não altera o modelo", MODELO_LIPODETOX.ativos[0].nome !== "Alterado");

if (falhas) {
  console.error(`\n${falhas} teste(s) falharam.`);
  process.exit(1);
}
console.log("\nTodos os testes das fórmulas do Murilo passaram.");
