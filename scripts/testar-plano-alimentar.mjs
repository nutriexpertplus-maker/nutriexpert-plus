// Testes puros do plano alimentar a partir dos usuais, com dados
// fictícios + conferência da base IBGE gerada. Transpila lib/ para
// /tmp e roda as asserções em Node, sem rede e sem dados reais.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-plano-alimentar";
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
  buscarAlimentos,
  listaDeCompras,
  ORDEM_SUBGRUPOS,
  REFEICOES_PADRAO,
  normalizarPlano,
  somarNutrientes,
  substitutosEquivalentes,
  textoPlanoAlimentar,
  tmbCandidata,
} = createRequire(import.meta.url)(`${destino}/lib/plano-alimentar.js`);

let falhas = 0;
function conferir(rotulo, condicao, detalhe = "") {
  if (condicao) console.log(`ok - ${rotulo}`);
  else {
    falhas++;
    console.error(`FALHOU - ${rotulo} ${detalhe}`);
  }
}

const base = JSON.parse(readFileSync(`${raiz}data/alimentos.json`, "utf8"));
conferir("base com 1.971 itens", base.alimentos.length === 1971, String(base.alimentos.length));
conferir("59 medidas agregadas registradas", base.total_medidas_agregadas === 59);
const folhosos = base.alimentos.filter((a) => a.subgrupo === "folhosos");
conferir("folhosos com porção inicial", folhosos.length > 20 && folhosos.every((a) => a.medidas_caseiras.length > 0));
for (const grupo of ["frutas", "proteinas", "carboidratos", "leguminosas", "laticinios", "gorduras"]) {
  conferir(`subgrupo ${grupo} populado`, base.alimentos.some((a) => a.subgrupo === grupo));
}

const buscaArroz = buscarAlimentos(base.alimentos, "arroz integral");
conferir("busca sem acento acha arroz integral", buscaArroz.length > 0 && /arroz integral/i.test(buscaArroz[0].nome));
const buscaFolhosos = buscarAlimentos(base.alimentos, "alface", { subgrupo: "folhosos" });
conferir("busca com filtro de subgrupo", buscaFolhosos.length > 0 && buscaFolhosos.every((a) => a.subgrupo === "folhosos"));

const ficticio = (nome, subgrupo, nutrientes) => ({
  id: nome,
  nome,
  preparacao: "Não se aplica",
  categoria: "Fictícia",
  subgrupo,
  nutrientes_100g: nutrientes,
  medidas_caseiras: [],
});
const itens = [
  { gramas: 100, nutrientes_100g: { energia_kcal: 100, proteina_g: 10, carboidrato_g: 20, lipidios_totais_g: 2, fibra_alimentar_total_g: null } },
  { gramas: 50, nutrientes_100g: { energia_kcal: 200, proteina_g: 20, carboidrato_g: 0, lipidios_totais_g: 10, fibra_alimentar_total_g: 4 } },
];
const totais = somarNutrientes(itens);
const energia = totais.find((t) => t.chave === "energia_kcal");
const fibra = totais.find((t) => t.chave === "fibra_alimentar_total_g");
conferir("soma energia 200 kcal", energia.total === 200 && energia.itensComDado === 2);
conferir("fibra com cobertura 1/2, ausente não vira zero", fibra.total === 2 && fibra.itensComDado === 1 && fibra.itensTotal === 2);

const frango = ficticio("Frango fictício", "proteinas", { proteina_g: 30, energia_kcal: 150 });
const ovo = ficticio("Ovo fictício", "proteinas", { proteina_g: 13, energia_kcal: 155 });
const leite = ficticio("Leite fictício", "laticinios", { proteina_g: 3, energia_kcal: 60 });
const subs = substitutosEquivalentes([frango, ovo, leite], frango, 100, { evitar: "ovo" });
conferir("substituto filtra aversão e subgrupo", subs.length === 0);
const subs2 = substitutosEquivalentes([frango, ovo, leite], frango, 100);
conferir(
  "equivalência por proteína: 100 g frango (30 g) ≈ 231 g ovo",
  subs2.length === 1 && subs2[0].gramasEquivalentes === 231 && /proteína/.test(subs2[0].criterio),
  JSON.stringify(subs2),
);
const alface = ficticio("Alface fictícia", "folhosos", { energia_kcal: 15 });
const couve = ficticio("Couve fictícia", "folhosos", { energia_kcal: 30 });
const subsFolha = substitutosEquivalentes([alface, couve], alface, 30);
conferir("folhoso substitui pela mesma porção em gramas", subsFolha[0]?.gramasEquivalentes === 30);

const plano = normalizarPlano({
  anamnese: { objetivo: "mais energia fictícia", alimentos_frequentes: "arroz, feijão" },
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
          nutrientes_100g: { energia_kcal: 130, proteina_g: 2.5, carboidrato_g: 28, lipidios_totais_g: 0.2, fibra_alimentar_total_g: 0.4 },
        },
        {
          id: "i2", alimento_id: "y", nome: "Arroz fictício", preparacao: "Cozido(a)",
          categoria: "Cereais", subgrupo: "carboidratos", gramas: 50,
          medida_caseira: "", origem: "usual", observacao: "",
          nutrientes_100g: { energia_kcal: 130, proteina_g: 2.5, carboidrato_g: 28, lipidios_totais_g: 0.2, fibra_alimentar_total_g: 0.4 },
        },
      ],
    },
  ],
  observacoes: "",
});
const compras = listaDeCompras(plano);
conferir("lista de compras soma dia e semana", compras.length === 1 && compras[0].gramasDia === 150 && compras[0].gramasSemana === 1050);
const texto = textoPlanoAlimentar(plano, { i1: ["Batata fictícia: 120 g (critério: mesmo carboidrato da porção)"] });
conferir("texto do plano com refeição, substituição e compras", /Almoço \(12h\)/.test(texto) && /Substituições:/.test(texto) && /Lista de compras/.test(texto));
conferir("texto sem meta calórica automática", /Sem meta calórica automática/.test(texto));
conferir("plano vazio gera texto vazio", textoPlanoAlimentar(null) === "");
conferir(
  "refeições na ordem do dia, sem priorizar folhosos",
  REFEICOES_PADRAO.join("|") ===
    "Café da manhã|Lanche da manhã|Almoço|Lanche da tarde|Jantar|Ceia" &&
    ORDEM_SUBGRUPOS[0] === "carboidratos" &&
    ORDEM_SUBGRUPOS.indexOf("folhosos") > ORDEM_SUBGRUPOS.indexOf("proteinas"),
);

const tmb = tmbCandidata({ sexo: "Feminino", pesoKg: 70, alturaCm: 165, idadeAnos: 40 });
conferir("TMB candidata rotulada, não meta", tmb.valor === 1370 && /não é meta/.test(tmb.rotulo), JSON.stringify(tmb));
conferir("TMB sem dados não inventa", tmbCandidata({ sexo: null, pesoKg: 0, alturaCm: 0, idadeAnos: 0 }) === null);

if (falhas) {
  console.error(`\n${falhas} teste(s) falharam`);
  process.exit(1);
}
console.log("\nTodos os testes do plano alimentar passaram.");
