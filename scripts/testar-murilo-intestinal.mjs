// Testes puros do modelo Modulação Intestinal Murilo Pereira
// (Meu Protocolo editável aprovado em 30/12/2026), dados fictícios.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-murilo";
mkdirSync(`${destino}/lib`, { recursive: true });

const ts = createRequire(import.meta.url)("typescript");
for (const nome of ["texto", "meus-protocolos", "modelo-murilo-intestinal"]) {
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

const { MODELO_MURILO_INTESTINAL, NOME_MODELO_MURILO, copiaModeloMurilo, sugestaoMuriloRelatorio } =
  createRequire(import.meta.url)(`${destino}/lib/modelo-murilo-intestinal.js`);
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

conferir("nome exato definido por ela", NOME_MODELO_MURILO === "Modulação Intestinal Murilo Pereira");
conferir("modelo válido para salvar", validarMeuProtocolo(MODELO_MURILO_INTESTINAL).length === 0);

const blocos = [...new Set(MODELO_MURILO_INTESTINAL.ativos.map((a) => a.bloco))];
conferir("cinco blocos (com coadjuvantes declarados)", blocos.length === 5, blocos.join(" | "));

const ligados = MODELO_MURILO_INTESTINAL.ativos.filter((a) => a.ativo_id);
conferir(
  "todo ativo_id existe na biblioteca",
  ligados.every((a) => idsAtivos.has(a.ativo_id)),
  ligados.filter((a) => !idsAtivos.has(a.ativo_id)).map((a) => a.ativo_id).join(","),
);
conferir("maioria ligada às fichas", ligados.length >= 12, String(ligados.length));

const semFicha = MODELO_MURILO_INTESTINAL.ativos.filter((a) => !a.ativo_id);
conferir(
  "comerciais/sem ficha marcados",
  semFicha.every((a) => /sem ficha/i.test(a.observacao ?? "")),
  semFicha.map((a) => a.nome).join(","),
);
for (const comercial of ["Intense", "Stomazinc"]) {
  conferir(
    `${comercial} presente e sem ficha (não aparece no caderno)`,
    semFicha.some((a) => a.nome === comercial),
  );
}
for (const [nome, id] of [
  ["Biointestil", "biointestil"],
  ["Microbiomex", "microbiomex"],
  ["IBS Care", "ibs-care"],
  ["Ganoderma lucidum", "ganoderma-lucidum"],
  ["Betaína HCl", "betaina-hcl"],
  ["EpiCor", "epicor"],
  ["Wellmune", "wellmune"],
  ["BioSil", "biosil"],
  ["Exsynutriment", "exsynutriment"],
  ["Nutricolin", "nutricolin"],
  ["Pool de BIO-MAMPs", "pool-bio-mamps"],
]) {
  conferir(
    `${nome} ligado à ficha ${id}`,
    MODELO_MURILO_INTESTINAL.ativos.some(
      (a) => a.nome === nome && a.ativo_id === id,
    ),
  );
}
const gruposAlternativa = new Map();
for (const a of MODELO_MURILO_INTESTINAL.ativos) {
  if (!a.alternativa) continue;
  gruposAlternativa.set(a.alternativa, [
    ...(gruposAlternativa.get(a.alternativa) ?? []),
    a.nome,
  ]);
}
conferir(
  "alternativas OU como escolha editável por bloco (5 grupos)",
  gruposAlternativa.size === 5 &&
    [...gruposAlternativa.values()].every((g) => g.length >= 2),
  [...gruposAlternativa.keys()].join(" | "),
);

const booster = MODELO_MURILO_INTESTINAL.ativos.filter((a) =>
  a.nome.startsWith("Intest Booster"),
);
conferir("Intest Booster duplicado mantido (2 entradas)", booster.length === 2);
conferir(
  "divergência do Intest Booster visível nas duas",
  booster.every((a) => /DIVERGÊNCIA PARA VOCÊ RESOLVER/.test(a.observacao ?? "")),
);
conferir(
  "Intest Booster conferido no caderno e divergência segue aberta",
  booster.every((a) =>
    /não aparece lá/.test(a.observacao ?? "") &&
    /nada foi presumido/.test(a.observacao ?? ""),
  ),
);

conferir(
  "nenhuma dose copiada (todas a conferir por ela)",
  MODELO_MURILO_INTESTINAL.ativos.every((a) => a.dose === ""),
);

const copia = copiaModeloMurilo();
copia.ativos[0].nome = "Alterado";
conferir(
  "cópia editável não altera o modelo",
  MODELO_MURILO_INTESTINAL.ativos[0].nome !== "Alterado",
);

const preparado = prepararParaSalvar(copiaModeloMurilo());
conferir(
  "bloco e observação sobrevivem ao salvar",
  preparado.ativos.every((a) => a.bloco && a.observacao),
);
conferir(
  "alternativa OU sobrevive ao salvar",
  preparado.ativos.filter((a) => a.alternativa).length ===
    MODELO_MURILO_INTESTINAL.ativos.filter((a) => a.alternativa).length,
);

const linhaMarcador = sugestaoMuriloRelatorio({
  marcadoresAlterados: [
    { id: "calprotectina-fecal", nome: "Calprotectina fecal", grupo: "Intestino / fungos / imunidade" },
  ],
});
conferir("sugestão com marcador intestinal alterado", Boolean(linhaMarcador));
conferir(
  "sugestão sem dose e sem prescrição automática",
  linhaMarcador !== null &&
    !/\d+\s*(mg|mcg|g|ml|ui)/i.test(linhaMarcador) &&
    /sem prescrição automática/.test(linhaMarcador),
);

conferir(
  "sugestão com queixa intestinal",
  Boolean(
    sugestaoMuriloRelatorio({
      marcadoresAlterados: [],
      queixas: "intestino preso e gases",
    }),
  ),
);
conferir(
  "sugestão com funcionamento intestinal alterado",
  Boolean(
    sugestaoMuriloRelatorio({
      marcadoresAlterados: [],
      funcionamentoIntestinal: "Preso / ressecado",
    }),
  ),
);
conferir(
  "sem marcador/queixa intestinal, sem sugestão",
  sugestaoMuriloRelatorio({
    marcadoresAlterados: [
      { id: "ferritina", nome: "Ferritina", grupo: "Ferro / anemia" },
    ],
    queixas: "cansaço",
    funcionamentoIntestinal: "Diário, sem esforço",
  }) === null,
);

if (falhas) {
  console.error(`\n${falhas} teste(s) falharam.`);
  process.exit(1);
}
console.log("\nTodos os testes do modelo Murilo passaram.");
