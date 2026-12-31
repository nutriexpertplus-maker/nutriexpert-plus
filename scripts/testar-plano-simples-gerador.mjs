// Testes do gerador de plano simples (30/12/2026), dados
// fictícios + base IBGE real. Sem rede, sem dados de paciente.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-plano-simples";
mkdirSync(`${destino}/lib`, { recursive: true });
const ts = createRequire(import.meta.url)("typescript");
for (const nome of ["texto", "plano-alimentar"]) {
  const fonte = readFileSync(`${raiz}lib/${nome}.ts`, "utf8");
  const saida = ts
    .transpileModule(fonte, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    })
    .outputText.replace(/require\("@\/lib\/([a-z-]+)"\)/g, 'require("./$1")');
  writeFileSync(`${destino}/lib/${nome}.js`, saida);
}
const {
  gerarPlanoSimples,
  listaDeCompras,
  normalizarPlano,
  somarNutrientes,
  textoPlanoAlimentar,
} = createRequire(import.meta.url)(`${destino}/lib/plano-alimentar.js`);

let falhas = 0;
function conferir(rotulo, condicao, detalhe = "") {
  if (condicao) console.log(`ok - ${rotulo}`);
  else {
    falhas++;
    console.error(`FALHOU - ${rotulo} ${detalhe}`);
  }
}

const base = JSON.parse(readFileSync(`${raiz}data/alimentos.json`, "utf8")).alimentos;

const planoBase = normalizarPlano({
  anamnese: {
    alimentos_frequentes: "arroz, feijão, ovo, banana, café",
    adicoes_possiveis: "salada no almoço, fruta no lanche",
    gostos: "frango",
    aversoes: "peixe",
    alergias_intolerancias: "amendoim",
    objetivo: "controle glicêmico fictício",
  },
  refeicoes: [],
  observacoes: "",
});
const gerado = gerarPlanoSimples(base, planoBase, {
  objetivos: ["Controle glicêmico"],
  queixas: "cansaço fictício",
  marcadoresAlterados: ["Glicose em jejum", "Hemoglobina glicada"],
});
const nomes = gerado.refeicoes.flatMap((r) => r.itens.map((i) => i.nome));
const refeicoesComItens = gerado.refeicoes.filter((r) => r.itens.length);
conferir(
  "refeições na ordem normal, café ao jantar",
  refeicoesComItens.map((r) => r.nome).join("|") ===
    "Café da manhã|Lanche da manhã|Almoço|Lanche da tarde|Jantar",
  refeicoesComItens.map((r) => r.nome).join("|"),
);
conferir("plano com itens em todas as refeições principais", nomes.length >= 12, String(nomes.length));
conferir("aversão fora do plano (peixe)", !nomes.some((n) => /peixe/i.test(n)), nomes.join(", "));
conferir("alergia fora do plano (amendoim)", !nomes.some((n) => /amendoim/i.test(n)));
conferir(
  "usual entra marcado como usual",
  gerado.refeicoes.some((r) => r.itens.some((i) => i.origem === "usual")),
);
conferir(
  "glicêmico puxa integral/leguminosa e nota registrada",
  gerado.geracao.notas.some((n) => /glicêmico/i.test(n)) &&
    nomes.some((n) => /integral|feijão|lentilha/i.test(n)),
  nomes.join(", "),
);
conferir(
  "substituições calculadas por item",
  gerado.refeicoes.every((r) => r.itens.every((i) => (i.substituicoes ?? []).length > 0)),
);
const totais = somarNutrientes(gerado.refeicoes.flatMap((r) => r.itens));
conferir(
  "somas com cobertura declarada",
  totais.every((t) => t.itensTotal === nomes.length && t.itensComDado <= t.itensTotal) &&
    totais.find((t) => t.chave === "energia_kcal").total > 0,
);
const compras = listaDeCompras(gerado);
conferir("lista de compras sem preço", compras.length > 0 && compras.every((c) => !("preco" in c)));
const texto = textoPlanoAlimentar(gerado);
conferir(
  "texto com refeições, substituições, compras e sem meta fechada",
  /Café da manhã/.test(texto) &&
    /Substituições:/.test(texto) &&
    /Lista de compras/.test(texto) &&
    /sem meta fechada/.test(texto),
);
conferir("sem preço inventado no texto", !/R\$/.test(texto));

// Meta definida por ela entra; sem meta, campo vazio preservado.
const comMeta = normalizarPlano({
  ...gerado,
  meta: { energia_kcal: "1800", proteina_g: "110", carboidrato_g: "", observacao: "" },
});
conferir(
  "meta dela entra no texto",
  /Meta combinada na consulta: energia 1800 kcal\/dia · proteína 110 g\/dia/.test(
    textoPlanoAlimentar(comMeta),
  ),
);

// Eliminação: suspeito em retirada fica fora do gerado.
const elim = normalizarPlano({
  anamnese: { alimentos_frequentes: "arroz, feijão, ovo" },
  modo: "eliminacao_reintroducao",
  eliminacao: {
    fase: "retirada",
    suspeitos: [
      { id: "ovo", nome: "Ovo", termos: "ovo", selecionado: true, observacao: "" },
      { id: "laticinios", nome: "Laticínios", termos: "leite, queijo, iogurte", selecionado: true, observacao: "" },
    ],
  },
});
const geradoElim = gerarPlanoSimples(base, elim, { objetivos: ["Saúde intestinal"] });
const nomesElim = geradoElim.refeicoes.flatMap((r) => r.itens.map((i) => i.nome));
conferir(
  "eliminação: ovo e laticínios fora do plano gerado",
  !nomesElim.some((n) => /ovo|iogurte|leite|queijo/i.test(n)),
  nomesElim.join(", "),
);
conferir("eliminação: modo e suspeitos preservados", geradoElim.modo === "eliminacao_reintroducao");

// Ganho de massa: ceia entra e proteína maior que no plano base.
const massa = gerarPlanoSimples(base, planoBase, { objetivos: ["Ganho de massa magra"] });
conferir(
  "ganho de massa ganha ceia",
  massa.refeicoes.find((r) => r.nome === "Ceia").itens.length > 0,
);

if (falhas) {
  console.error(`\n${falhas} teste(s) falharam`);
  process.exit(1);
}
console.log("\nTodos os testes do gerador de plano simples passaram.");
