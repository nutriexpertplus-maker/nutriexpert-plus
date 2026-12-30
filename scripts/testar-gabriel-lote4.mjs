// Testes puros do lote 4 do curso Gabriel de Carvalho: modo
// eliminação/reintrodução sobre o plano alimentar dos usuais.
// Dados fictícios, sem rede e sem dados reais.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-gabriel-lote4";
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
  avisosReintroducao,
  eliminacaoPadrao,
  hidratacaoCandidata,
  itensEmRetirada,
  listaDeCompras,
  normalizarPlano,
  proteinasRotacaoDisponiveis,
  rodizioProteinas,
  substitutosEquivalentes,
  suspeitosSelecionados,
  termosEvitarDoPlano,
  textoEliminacaoReintroducao,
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

// Plano antigo (sem modo/eliminação) continua válido e usual.
const antigo = normalizarPlano({ refeicoes: [], observacoes: "" });
conferir("plano antigo nasce usual, sem suspeito pré-marcado",
  antigo.modo === "usual" && suspeitosSelecionados(antigo).length === 0 &&
  antigo.eliminacao.suspeitos.length >= 10);
conferir("fora do modo eliminação o bloco do relatório é vazio",
  textoEliminacaoReintroducao(antigo) === "");

const item = (id, nome, subgrupo) => ({
  id, alimento_id: id, nome, preparacao: "Não se aplica", categoria: "Fictícia",
  subgrupo, gramas: 100, medida_caseira: "", origem: "usual", observacao: "",
  nutrientes_100g: { energia_kcal: 100, proteina_g: 10, carboidrato_g: 10, lipidios_totais_g: 2, fibra_alimentar_total_g: 1 },
});

const elim = eliminacaoPadrao();
elim.fase = "reintroducao";
elim.data_inicio = "2026-12-01";
elim.data_revisao = "2027-01-15";
elim.motivo = "distensão fictícia";
elim.suspeitos = elim.suspeitos.map((s) =>
  ["laticinios", "ovo"].includes(s.id) ? { ...s, selecionado: true } : s,
);
elim.suspeitos.push({
  id: "abacaxi", nome: "Abacaxi", termos: "abacaxi", selecionado: true, observacao: "",
});
elim.reintroducoes = [
  {
    id: "r1", alimento: "Ovo", data_teste: "2026-12-20", porcao: "1 ovo",
    sintomas: "nenhum", intensidade: "", quando_comecou: "", duracao: "",
    decisao: "liberado_moderado", data_proxima: "", observacao: "",
  },
  {
    id: "r2", alimento: "Leite", data_teste: "2026-12-27", porcao: "1 copo",
    sintomas: "distensão", intensidade: "moderada", quando_comecou: "2 h depois",
    duracao: "1 dia", decisao: "manter_retirado", data_proxima: "2027-03-27", observacao: "",
  },
];
elim.rotacao_proteinas = { selecionadas: ["Frango", "Peixe", "Ovo"], observacao: "" };
elim.orientacoes_base = { ...elim.orientacoes_base, outras: "" };

const plano = normalizarPlano({
  anamnese: { aversoes: "peixe", alergias_intolerancias: "amendoim", objetivo: "investigar" },
  refeicoes: [
    {
      id: "cafe", nome: "Café da manhã", horario: "7h",
      itens: [item("i1", "Leite fictício", "laticinios"), item("i2", "Ovo fictício", "proteinas"), item("i3", "Banana fictícia", "frutas")],
    },
  ],
  modo: "eliminacao_reintroducao",
  eliminacao: elim,
});

conferir("suspeitos selecionados incluem o manual",
  suspeitosSelecionados(plano).map((s) => s.nome).join("|") === "Laticínios|Ovo|Abacaxi");
const conflitos = itensEmRetirada(plano);
conferir("leite em retirada sinalizado; ovo liberado sai do aviso",
  conflitos.length === 1 && conflitos[0].item.id === "i1" && conflitos[0].suspeito === "Laticínios",
  JSON.stringify(conflitos.map((c) => c.item.id)));
const compras = listaDeCompras(plano);
conferir("lista de compras sem item em retirada, com liberado",
  !compras.some((c) => /Leite/.test(c.nome)) && compras.some((c) => /Ovo/.test(c.nome)));

const evitar = termosEvitarDoPlano(plano);
conferir("evitar junta aversão, alergia e suspeitos",
  /peixe/.test(evitar) && /amendoim/.test(evitar) && /queijo/.test(evitar));
const ficticio = (nome, proteina) => ({
  id: nome, nome, preparacao: "Não se aplica", categoria: "Fictícia",
  subgrupo: "proteinas", nutrientes_100g: { proteina_g: proteina }, medidas_caseiras: [],
});
const subs = substitutosEquivalentes(
  [ficticio("Frango fictício", 30), ficticio("Queijo fictício", 25), ficticio("Peru fictício", 29)],
  ficticio("Frango fictício", 30), 100, { evitar },
);
conferir("substituição exclui suspeito em retirada",
  subs.length === 1 && /Peru/.test(subs[0].alimento.nome), JSON.stringify(subs));

const disponiveis = proteinasRotacaoDisponiveis(plano);
conferir("rotação sem aversão (peixe), alergia e suspeitos (ovo, laticínios)",
  !disponiveis.includes("Peixe") && !disponiveis.includes("Ovo") &&
  !disponiveis.includes("Iogurte/queijo") && disponiveis.includes("Frango"),
  disponiveis.join("|"));
const rodizio = rodizioProteinas(["Frango", "Peixe", "Ovo"]);
conferir("rodízio de 7 dias em ciclo",
  rodizio.length === 7 && rodizio[0].proteina === "Frango" && rodizio[3].proteina === "Frango" &&
  rodizio[6].proteina === "Frango");
conferir("rodízio vazio não inventa", rodizioProteinas([]).length === 0);

const avisos = avisosReintroducao([
  { ...elim.reintroducoes[0], id: "a", alimento: "Ovo", data_teste: "2026-12-20", sintomas: "", decisao: "aguardando" },
  { ...elim.reintroducoes[0], id: "b", alimento: "Leite", data_teste: "2026-12-20" },
  { ...elim.reintroducoes[0], id: "c", alimento: "Milho", data_teste: "" },
]);
conferir("avisos: mesmo dia, sem decisão e sem data (sem bloquear)",
  avisos.length === 3 && avisos.some((a) => /um alimento por vez/.test(a)) &&
  avisos.some((a) => /sem data/.test(a)) && avisos.some((a) => /sem sintomas/.test(a)),
  avisos.join(" | "));
conferir("registros completos não geram aviso",
  avisosReintroducao(elim.reintroducoes).length === 0);

const hidratacao = hidratacaoCandidata(70);
conferir("hidratação candidata por peso, rotulada sugestão",
  hidratacao.minimoMl === 2450 && hidratacao.maximoMl === 3500 && /não é regra/.test(hidratacao.rotulo));
conferir("hidratação sem peso não inventa", hidratacaoCandidata(0) === null);

const texto = textoPlanoAlimentar(plano);
conferir("texto do relatório com fase, retirada e datas",
  /Eliminação e reintrodução/.test(texto) && /desde 01\/12\/2026/.test(texto) &&
  /Laticínios; Ovo; Abacaxi/.test(texto));
conferir("texto com reintrodução um a um, sintomas e decisão",
  /Ovo — 20\/12\/2026/.test(texto) && /Leite — 27\/12\/2026/.test(texto) &&
  /distensão \(moderada\)/.test(texto) && /manter retirado/.test(texto) &&
  /próxima data combinada: 27\/03\/2027/.test(texto));
conferir("texto com rotação e orientações de base editáveis",
  /Rotação de proteínas/.test(texto) && /Hidratação:/.test(texto) &&
  /Sono:/.test(texto) && /Janela alimentar:/.test(texto) && /Comida de verdade:/.test(texto));
conferir("texto limpo para PDF: sem fonte do curso nem deixar conduta para outro",
  !/Gabriel|curso|provisóri|pendente|avaliação profissional|equipe médica/i.test(texto) &&
  /alergia conhecida só volta na reintrodução combinada/.test(texto));

// Eliminação configurada sem refeições ainda gera seção do relatório.
const soElim = normalizarPlano({ modo: "eliminacao_reintroducao", eliminacao: elim, refeicoes: [] });
const textoSoElim = textoPlanoAlimentar(soElim);
conferir("só eliminação (sem refeições) gera texto, sem soma zerada",
  /Eliminação e reintrodução/.test(textoSoElim) && !/Soma do dia/.test(textoSoElim));

// Orientação apagada por ela não volta na normalização.
const apagada = normalizarPlano({
  modo: "eliminacao_reintroducao",
  eliminacao: { ...elim, orientacoes_base: { hidratacao: "", sono: "", janela_alimentar: "", comida_de_verdade: "", outras: "" } },
});
conferir("orientações apagadas não reaparecem no relatório",
  !/Orientações de base/.test(textoPlanoAlimentar(apagada)));

if (falhas) {
  console.error(`\n${falhas} teste(s) falharam`);
  process.exit(1);
}
console.log("\nTodos os testes do lote 4 (eliminação/reintrodução) passaram.");
