// Testes puros do lote 3 do curso Gabriel de Carvalho (conduta):
// pirâmide de prioridades ordenando sugestões e cinco modelos
// editáveis (6R, detox, inflamação, mitocôndria, adrenal).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-gabriel-lote3";
mkdirSync(`${destino}/lib`, { recursive: true });

const ts = createRequire(import.meta.url)("typescript");
for (const nome of ["texto", "meus-protocolos", "modelos-gabriel-carvalho"]) {
  const fonte = readFileSync(`${raiz}lib/${nome}.ts`, "utf8");
  const saida = ts
    .transpileModule(fonte, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    })
    .outputText.replace(/require\("\.\/([a-z-]+)"\)/g, 'require("./$1")');
  writeFileSync(`${destino}/lib/${nome}.js`, saida);
}

const {
  CAMADAS_PIRAMIDE_GABRIEL,
  MODELOS_GABRIEL_CARVALHO,
  MODELO_ADRENAL_GABRIEL,
  camadaDaSugestao,
  montarSugestoesPiramide,
  copiaModeloGabriel,
} = createRequire(import.meta.url)(`${destino}/lib/modelos-gabriel-carvalho.js`);
const { prepararParaSalvar, validarMeuProtocolo } =
  createRequire(import.meta.url)(`${destino}/lib/meus-protocolos.js`);
const ativos = JSON.parse(readFileSync(`${raiz}data/ativos.json`, "utf8")).ativos;
const idsAtivos = new Set(ativos.map((a) => a.id));

let falhas = 0;
function conferir(rotulo, condicao, detalhe = "") {
  if (condicao) console.log(`ok - ${rotulo}`);
  else {
    falhas++;
    console.error(`FALHOU - ${rotulo} ${detalhe}`);
  }
}

// Pirâmide: quatro camadas na ordem base → topo
conferir(
  "pirâmide com 4 camadas na ordem",
  CAMADAS_PIRAMIDE_GABRIEL.map((c) => c.camada).join(",") === "1,2,3,4",
);
conferir(
  "base é alimentação/hidratação/sono/atividade/emoções",
  /Alimentação, hidratação, sono, atividade física e emoções/.test(
    CAMADAS_PIRAMIDE_GABRIEL[0].descricao,
  ),
);
conferir(
  "camada 2 sensibilidades+intestino+detox",
  /Sensibilidades/.test(CAMADAS_PIRAMIDE_GABRIEL[1].titulo) &&
    /detox/.test(CAMADAS_PIRAMIDE_GABRIEL[1].titulo),
);
conferir(
  "camada 3 inflamação/mitocôndria/estresse oxidativo",
  /Inflamação, mitocôndria e estresse oxidativo/.test(
    CAMADAS_PIRAMIDE_GABRIEL[2].titulo,
  ),
);
conferir(
  "topo metilação/B/vitaminas/minerais",
  /Metilação, complexo B, vitaminas e minerais/.test(
    CAMADAS_PIRAMIDE_GABRIEL[3].titulo,
  ),
);

// Classificação das sugestões
conferir("glutamina/intestino na camada 2", camadaDaSugestao({ ativoId: "glutamina" }) === 2);
conferir("silimarina/detox na camada 2", camadaDaSugestao({ ativoId: "silimarina" }) === 2);
conferir("ômega 3/inflamação na camada 3", camadaDaSugestao({ ativoId: "omega-3" }) === 3);
conferir("coenzima Q10/mitocôndria na camada 3", camadaDaSugestao({ ativoId: "coenzima-q10" }) === 3);
conferir("vitamina B12 na camada 4", camadaDaSugestao({ ativoId: "vitamina-b12" }) === 4);
conferir("metilfolato na camada 4", camadaDaSugestao({ ativoId: "metilfolato" }) === 4);
conferir("zinco quelado mineral na camada 4", camadaDaSugestao({ ativoId: "zinco-quelado" }) === 4);
conferir(
  "sem regra do ativo, grupo intestinal cai na camada 2",
  camadaDaSugestao({ ativoId: "xpto", marcadorGrupo: "Intestino / fungos / imunidade" }) === 2,
);

// Montagem ordenada, base primeiro, sem dose
const texto = montarSugestoesPiramide([
  { camada: 4, linha: "- **Vitamina B12** (oral) — Vitamina B12." },
  { camada: 2, linha: "- **Glutamina** (oral) — Calprotectina fecal." },
  { camada: 3, linha: "- **Ômega 3** (oral) — PCR." },
]);
const pos = (trecho) => texto.indexOf(trecho);
conferir(
  "sugestões ordenadas base → 2 → 3 → 4",
  pos("1 · Base") > -1 &&
    pos("1 · Base") < pos("2 · Sensibilidades") &&
    pos("2 · Sensibilidades") < pos("3 · Inflamação") &&
    pos("3 · Inflamação") < pos("4 · Metilação"),
  texto,
);
conferir("base sem suplemento, só revisão de hábitos", /revisar a base antes de suplementar/i.test(texto));
conferir("sem dose nas sugestões", !/\d+\s*(mg|mcg|ml|ui)\b/i.test(texto));
conferir("sem itens, texto vazio", montarSugestoesPiramide([]) === "");

// Cinco modelos editáveis no molde Murilo
conferir("cinco modelos Gabriel", MODELOS_GABRIEL_CARVALHO.length === 5);
const nomesEsperados = [
  "Programa 6R — Gabriel de Carvalho",
  "Suporte à Detoxificação — Gabriel de Carvalho",
  "Modulação da Inflamação — Gabriel de Carvalho",
  "Suporte Mitocondrial — Gabriel de Carvalho",
  "Equilíbrio Adrenal — Gabriel de Carvalho (visão do curso)",
];
conferir(
  "nomes claros Gabriel de Carvalho",
  MODELOS_GABRIEL_CARVALHO.map((m) => m.nome).join("|") ===
    nomesEsperados.join("|"),
  MODELOS_GABRIEL_CARVALHO.map((m) => m.nome).join(" | "),
);

for (const { nome, modelo } of MODELOS_GABRIEL_CARVALHO) {
  conferir(`${nome}: válido para salvar`, validarMeuProtocolo(modelo).length === 0);
  const blocos = [...new Set(modelo.ativos.map((a) => a.bloco))];
  conferir(`${nome}: organizado em blocos`, blocos.length >= 3, blocos.join(" | "));
  const ligados = modelo.ativos.filter((a) => a.ativo_id);
  conferir(
    `${nome}: todo ativo_id existe na biblioteca`,
    ligados.every((a) => idsAtivos.has(a.ativo_id)),
    ligados.filter((a) => !idsAtivos.has(a.ativo_id)).map((a) => a.ativo_id).join(","),
  );
  conferir(`${nome}: maioria ligada às fichas`, ligados.length >= 5, String(ligados.length));
  const semFicha = modelo.ativos.filter((a) => !a.ativo_id);
  conferir(
    `${nome}: sem ficha marcados`,
    semFicha.every((a) => /sem ficha/i.test(a.observacao ?? "")),
    semFicha.map((a) => a.nome).join(","),
  );
  conferir(
    `${nome}: nenhuma dose copiada (todas a conferir)`,
    modelo.ativos.every((a) => a.dose === "" && /conferir|revisão|adaptação/.test(a.observacao ?? "")),
  );
  conferir(
    `${nome}: sem prescrição automática no modo de uso`,
    /nada aqui é prescrição automática/.test(modelo.modo_uso),
  );
  const copia = copiaModeloGabriel(modelo);
  copia.ativos[0].nome = "Alterado";
  conferir(
    `${nome}: cópia editável não altera o modelo`,
    modelo.ativos[0].nome !== "Alterado",
  );
  const preparado = prepararParaSalvar(copiaModeloGabriel(modelo));
  conferir(
    `${nome}: bloco e observação sobrevivem ao salvar`,
    preparado.ativos.every((a) => a.bloco && a.observacao),
  );
}

const blocos6R = [...new Set(MODELOS_GABRIEL_CARVALHO[0].modelo.ativos.map((a) => a.bloco))];
conferir("6R com seis etapas", blocos6R.length === 6, blocos6R.join(" | "));

conferir(
  "adrenal rotulado visão do curso, termo controverso sinalizado",
  /visão do curso/.test(MODELO_ADRENAL_GABRIEL.nome) &&
    /fadiga adrenal/.test(MODELO_ADRENAL_GABRIEL.descricao) &&
    /controverso/.test(MODELO_ADRENAL_GABRIEL.descricao) &&
    /nunca como diagnóstico/.test(MODELO_ADRENAL_GABRIEL.descricao),
);

// Integração no relatório e na aba Meus Protocolos (checagem de fonte)
const relatorio = readFileSync(`${raiz}lib/relatorio-modelo.ts`, "utf8");
conferir(
  "relatório ordena sugestões pela pirâmide",
  /montarSugestoesPiramide\(itensSugestoes\)/.test(relatorio) &&
    /camadaDaSugestao/.test(relatorio),
);
const meus = readFileSync(`${raiz}components/MeusProtocolos.tsx`, "utf8");
conferir(
  "aba Meus Protocolos mostra os modelos Gabriel com criar cópia",
  /MODELOS_GABRIEL_CARVALHO\.map/.test(meus) &&
    /copiaModeloGabriel\(modelo\)/.test(meus) &&
    /Criar minha cópia editável/.test(meus),
);

if (falhas) {
  console.error(`\n${falhas} teste(s) falharam.`);
  process.exit(1);
}
console.log("\nTodos os testes do lote 3 Gabriel (conduta) passaram.");
