// Testes puros do banco de marcadores em camadas: fusão sem
// duplicar, referência normal candidata, integrativa provisória
// governando com rótulo, Vitamina D decidida mandando, busca por
// sinônimo e importador de fonte futura sem apagar histórico.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-banco-marcadores";
mkdirSync(`${destino}/lib`, { recursive: true });
mkdirSync(`${destino}/data`, { recursive: true });
cpSync(`${raiz}data/banco-marcadores-camadas.json`, `${destino}/data/banco-marcadores-camadas.json`);

const ts = createRequire(import.meta.url)("typescript");
for (const nome of ["texto", "quartis", "marcadores", "importador-fonte-integrativa"]) {
  const fonte = readFileSync(`${raiz}lib/${nome}.ts`, "utf8");
  const saida = ts
    .transpileModule(fonte, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    })
    .outputText.replace(/require\("@\/lib\/([a-z-]+)"\)/g, 'require("./$1")')
    .replace(/require\("@\/data\/([a-z-]+)\.json"\)/g, 'require("../data/$1.json")');
  writeFileSync(`${destino}/lib/${nome}.js`, saida);
}

const {
  BANCO_MARCADORES,
  BANCO_MARCADORES_DADOS,
  MARCADORES,
  MARCADORES_LANCAVEIS,
  MARCADORES_RECONHECIVEIS_LAUDO,
  buscarMarcador,
  faixaGovernantePara,
  faixaAnalisePara,
  lerValor,
  textoFaixaGovernante,
} = createRequire(import.meta.url)(`${destino}/lib/marcadores.js`);
const { conferirNovaFonteIntegrativa, aplicarNovaFonteAprovada } =
  createRequire(import.meta.url)(`${destino}/lib/importador-fonte-integrativa.js`);

let falhas = 0;
function conferir(rotulo, condicao, detalhe = "") {
  if (condicao) console.log(`ok - ${rotulo}`);
  else { falhas++; console.error(`FALHOU - ${rotulo} ${detalhe}`); }
}

const c = BANCO_MARCADORES_DADOS.contagens;
conferir("92 de análise principal intactos", MARCADORES.length === 92 && c.analise_principal === 92);
conferir("catálogo fundido sem duplicar identidade",
  c.catalogo_original === 831 && c.catalogo_fundido_em_marcador === 50 &&
  c.total_identidades === 949 && BANCO_MARCADORES.length === 949,
  JSON.stringify(c));
conferir("ids únicos", new Set(BANCO_MARCADORES.map((m) => m.id)).size === BANCO_MARCADORES.length);
conferir("406 dos livros: 83 dos 92 + 323 do catálogo",
  c.livros_marcadores_encontrados === 406 && c.livros_dos_92 === 83 && c.livros_do_catalogo === 323);
conferir("9 dos 92 sem cobertura declarados", c.sem_cobertura_livros_92.length === 9,
  JSON.stringify(c.sem_cobertura_livros_92));
conferir("41 novos classificados: 14 sinônimos, 27 candidatos (calcitriol sem alvo real)",
  c.novos_sinonimos === 14 && c.novos_candidatos === 27 && c.novo_aguardando_decisao === 27);
conferir("painéis separados dos marcadores", c.painel === 7 &&
  BANCO_MARCADORES.filter((m) => m.situacao === "painel").every((m) => m.camadas.identidade.componentes_ids.length > 1));
conferir("lançáveis excluem painel e novo aguardando decisão",
  MARCADORES_LANCAVEIS.every((m) => ["analise_principal", "catalogo_expandido"].includes(m.situacao)));
conferir("reconhecíveis do laudo excluem painel/novo e catálogo sem livro",
  MARCADORES_RECONHECIVEIS_LAUDO.every((m) =>
    m.situacao === "analise_principal" ||
    (m.situacao === "catalogo_expandido" && m.camadas.referencia_normal_livros.length > 0)));

const plaquetas = buscarMarcador("plaquetas");
conferir("plaquetas: consenso integrativo 250–300 mil governando com rótulo (livro 150–250 é divergência)",
  plaquetas.faixa_governante.min === 250000 && plaquetas.faixa_governante.max === 300000 &&
  plaquetas.camadas.integrativa.candidatas.some((cand) => cand.fonte_id === "ryuza_livro_vol1" && cand.max === 250000 && !cand.governante_provisoria) &&
  plaquetas.faixa_governante.estado === "provisoria" &&
  textoFaixaGovernante(plaquetas).includes("integrativa provisória, aguardando sua revisão"));
conferir("plaquetas: divergências tabela/SARA visíveis, sem escolha silenciosa",
  plaquetas.camadas.integrativa.candidatas.length >= 3 &&
  plaquetas.camadas.integrativa.divergencias.length >= 1);
conferir("plaquetas: referência normal de livro candidata, não utilizável",
  plaquetas.camadas.referencia_normal_livros.length > 0 &&
  plaquetas.camadas.referencia_normal_livros.every((l) => l.utilizavel === false) &&
  plaquetas.camadas.referencia_normal_livros.some((l) =>
    l.faixas_candidatas.some((f) => f.conversao?.estado === "pendente_conferencia")));
conferir("plaquetas 337 mil fora da provisória na leitura",
  lerValor(plaquetas, 337000).titulo.includes("provisória"));

const vitD = buscarMarcador("vitamina-d3-25-hidroxi");
conferir("Vitamina D 50–70 decidida manda acima da provisória",
  vitD.faixa_governante.estado === "decidida" &&
  vitD.faixa_governante.min === 50 && vitD.faixa_governante.max === 70 &&
  vitD.camadas.integrativa.candidatas.every((cand) => !cand.governante_provisoria));
conferir("Vitamina D 62 dentro da faixa funcional definida",
  lerValor(vitD, 62).titulo === "Dentro da faixa funcional");

const hemoglobina = buscarMarcador("hemoglobina");
conferir("provisória por sexo só governa com sexo conhecido",
  faixaGovernantePara(hemoglobina, null) === null &&
  faixaGovernantePara(hemoglobina, "Feminino").min === 12.5 &&
  faixaGovernantePara(hemoglobina, "Masculino").min === 14);
conferir("glicose provisória Ryuza tabela 75–90 governando",
  buscarMarcador("glicose").faixa_governante.min === 75 &&
  buscarMarcador("glicose").faixa_governante.estado === "provisoria");
conferir("contagem governante: 1 decidida + provisórias rotuladas",
  c.com_faixa_decidida === 1 && c.com_provisoria_governando >= 30,
  JSON.stringify(c));


// Calixto-Lima obra completa: camada técnica, sem governar nada.
conferir("Calixto completo ligado a 63 marcadores, 13 padrões, 5 divergências",
  c.calixto_completo_marcadores === 63 && c.calixto_completo_padroes === 13 &&
  c.calixto_completo_divergencias === 5 && c.calixto_complementares_candidatos === 9,
  JSON.stringify(c));
conferir("plaquetas: normal Calixto 150–400 mil candidata, provisória integrativa intacta",
  plaquetas.camadas.calixto_lima.referencia_normal[0].min === 150000 &&
  plaquetas.camadas.calixto_lima.referencia_normal[0].max === 400000 &&
  plaquetas.camadas.calixto_lima.referencia_normal[0].utilizavel === false &&
  plaquetas.faixa_governante.max === 300000);
conferir("Vitamina D: divergência Calixto sinalizada, decidida 50–70 intacta",
  vitD.camadas.calixto_lima.divergencias.length >= 1 &&
  vitD.faixa_governante.estado === "decidida" && vitD.faixa_governante.min === 50);
conferir("diferencial absoluto e índices em conjunto nos padrões",
  buscarMarcador("segmentados").camadas.calixto_lima.padroes.some((x) => x.id === "diferencial-absoluto") &&
  buscarMarcador("rdw").camadas.calixto_lima.padroes.some((x) => x.id === "indices-hemacias-conjunto"));
conferir("complementares candidatos registrados sem virar governante",
  BANCO_MARCADORES_DADOS.calixto_complementares_candidatos.some((x) => x.nome.includes("Transferrina")) &&
  BANCO_MARCADORES_DADOS.calixto_complementares_candidatos.some((x) => x.nome.includes("eTFG")));
conferir("anexos Calixto registrados (interferentes, referência, conversões)",
  BANCO_MARCADORES_DADOS.calixto_anexos.length === 3);

// Busca por sinônimo novo funde na identidade existente.
const pth = BANCO_MARCADORES.find((m) => m.sinonimos.includes("Paratormônio"));
conferir("sinônimo novo Paratormônio aponta para PTH sem ficha nova", Boolean(pth));
const amh = buscarMarcador("novo-hormonio-antimulleriano");
conferir("candidato novo aguardando decisão, fora dos lançáveis",
  amh?.situacao === "novo_aguardando_decisao" &&
  !MARCADORES_LANCAVEIS.some((m) => m.id === amh.id));

// Importador de fonte futura.
const fonte = { id: "integrativa_completa", titulo: "Material integrativo completo", data_entrada: "2027-01-10", versao: 1 };
const itens = [
  { marcador_id_ou_nome: "plaquetas", texto_original: "180.000–280.000/mm³", min: 180000, max: 280000, unidade: "/mm³", pagina_pdf: 42 },
  { marcador_id_ou_nome: "Vitamina D", texto_original: "40–60 ng/mL", min: 40, max: 60, unidade: "ng/mL", pagina_pdf: 10 },
  { marcador_id_ou_nome: "Marcador Inexistente XPTO", texto_original: "1–2", min: 1, max: 2, unidade: "mg/dL" },
];
const diferencas = conferirNovaFonteIntegrativa(BANCO_MARCADORES, itens);
conferir("fonte futura: divergência da provisória nomeada",
  diferencas[0].tipo === "diverge_candidata");
conferir("fonte futura: divergência da decidida nunca troca sozinha",
  diferencas[1].tipo === "diverge_decidida");
conferir("fonte futura: nome sem marcador vira candidato, sem duplicar",
  diferencas[2].tipo === "sem_marcador");
const aplicado = aplicarNovaFonteAprovada(BANCO_MARCADORES, fonte, itens, ["plaquetas", "vitamina-d3-25-hidroxi"]);
const plaquetasNova = aplicado.find((m) => m.id === "plaquetas");
conferir("fonte futura aprovada governa e preserva anterior como substituída",
  plaquetasNova.faixa_governante.min === 180000 &&
  plaquetasNova.camadas.integrativa.candidatas.some((cand) => cand.estado.startsWith("substituida_por_")));
conferir("fonte futura não toca faixa decidida nem aprovando",
  aplicado.find((m) => m.id === "vitamina-d3-25-hidroxi").faixa_governante.min === 50);

// Regra 30/12/2026: integrativa primeiro; sem ela, melhor normal conferida.
{
  const plaquetas = buscarMarcador("plaquetas");
  const faixaPlaquetas = faixaAnalisePara(plaquetas, "Feminino");
  conferir("integrativa provisória tem prioridade sobre a normal", faixaPlaquetas?.tipo === "integrativa_provisoria" && faixaPlaquetas.max === 300000, JSON.stringify(faixaPlaquetas));
  const bastoes = buscarMarcador("bastoes");
  const faixaBastoes = faixaAnalisePara(bastoes, "Feminino");
  conferir("sem integrativa usa normal conferida rotulada", faixaBastoes?.tipo === "normal_livros" && faixaBastoes.min === 1 && faixaBastoes.max === 5 && /normal/.test(faixaBastoes.rotulo), JSON.stringify(faixaBastoes));
}

// Gabriel de Carvalho — tabela de valores ideais (integrativa).
conferir("Gabriel: 107 itens, 47 dos 92, 14 novos sem identidade (4 de microbiota ganharam identidade no lote 1), 9 razões",
  c.gabriel_itens === 107 && c.gabriel_dos_92 === 47 &&
  c.gabriel_novos_sem_identidade === 14 && c.gabriel_razoes === 9 &&
  BANCO_MARCADORES_DADOS.gabriel_novos_candidatos.length === 14);
conferir("Gabriel governa onde é a única integrativa utilizável (20)",
  c.gabriel_governando === 20 &&
  buscarMarcador("bilirrubina-total").faixa_governante.fonte_id === "gabriel_carvalho_tabela_ideais" &&
  buscarMarcador("bilirrubina-total").faixa_governante.max === 1.2 &&
  buscarMarcador("cat-t3-livre").faixa_governante.min === 3 &&
  buscarMarcador("cat-paratormonio-intacto-pth").faixa_governante.max === 40);
conferir("Gabriel não troca provisória nem decidida; divergência visível",
  plaquetas.faixa_governante.max === 300000 &&
  plaquetas.camadas.integrativa.candidatas.some((cand) =>
    cand.fonte_id === "gabriel_carvalho_tabela_ideais" && cand.max === 300000 && !cand.governante_provisoria) &&
  vitD.faixa_governante.estado === "decidida" && vitD.faixa_governante.min === 50 &&
  vitD.camadas.integrativa.candidatas.some((cand) =>
    cand.fonte_id === "gabriel_carvalho_tabela_ideais" && cand.min === 40));
conferir("Gabriel ambíguo/qualitativo não governa (albumina, T3 total, cortisol)",
  ["albumina", "t3-total", "cortisol-basal"].every((id) =>
    buscarMarcador(id).faixa_governante === null &&
    buscarMarcador(id).camadas.integrativa.candidatas.some((cand) =>
      cand.fonte_id === "gabriel_carvalho_tabela_ideais" && cand.pagina_pdf >= 1)));
conferir("insulina: Gabriel ambíguo segue candidata; quem governa é a Pujol (<10)",
  buscarMarcador("insulina-basal").faixa_governante.fonte_id === "pujol_valores_otimos_hormonais" &&
  buscarMarcador("insulina-basal").camadas.integrativa.candidatas.some((cand) =>
    cand.fonte_id === "gabriel_carvalho_tabela_ideais" && !cand.governante_provisoria));

if (falhas) { console.error(`${falhas} teste(s) falharam`); process.exit(1); }
console.log("Todos os testes do banco de marcadores em camadas passaram.");
