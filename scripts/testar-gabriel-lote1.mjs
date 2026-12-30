// Testes puros do lote 1 do curso Gabriel de Carvalho (exames):
// painel intestinal com página e síntese própria, integrativa
// provisória governando só com unidade clara, divergências na
// técnica, Vitamina D decidida intacta, matriz por sistemas,
// espécime hormonal e painéis autoimunes. Sem rede, sem paciente.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-gabriel-lote1";
mkdirSync(`${destino}/lib`, { recursive: true });
mkdirSync(`${destino}/data`, { recursive: true });
cpSync(`${raiz}data/banco-marcadores-camadas.json`, `${destino}/data/banco-marcadores-camadas.json`);
cpSync(`${raiz}data/ativos.json`, `${destino}/data/ativos.json`);

const ts = createRequire(import.meta.url)("typescript");
for (const nome of [
  "texto", "quartis", "marcadores", "ativos", "anamnese", "paciente-area",
  "ciclo", "fase-b", "comparativo", "plano-alimentar", "meus-protocolos",
  "modelo-murilo-intestinal", "modelos-gabriel-carvalho", "matriz-sistemas", "qrm", "relatorio-modelo",
]) {
  const fonte = readFileSync(`${raiz}lib/${nome}.ts`, "utf8");
  const saida = ts
    .transpileModule(fonte, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    })
    .outputText.replace(/require\("@\/lib\/([a-z-]+)"\)/g, 'require("./$1")')
    .replace(/require\("@\/data\/([a-z-]+)\.json"\)/g, 'require("../data/$1.json")');
  writeFileSync(`${destino}/lib/${nome}.js`, saida);
}

const req = createRequire(import.meta.url);
const {
  BANCO_MARCADORES, BANCO_MARCADORES_DADOS, MARCADORES, MARCADORES_LANCAVEIS,
  buscarMarcador, textoFaixaGovernante,
} = req(`${destino}/lib/marcadores.js`);
const { SISTEMAS_MATRIZ, agruparAlteradosPorSistema, linhasSistemasAlterados, titulosSistemasDoMarcador } =
  req(`${destino}/lib/matriz-sistemas.js`);
const { PAINEIS_EXAMES } = req(`${destino}/lib/paciente-area.js`);
const { limparTextoParaPdf, TERMOS_FORA_DO_PDF } = req(`${destino}/lib/relatorio-modelo.js`);

let falhas = 0;
function conferir(rotulo, condicao, detalhe = "") {
  if (condicao) console.log(`ok - ${rotulo}`);
  else { falhas++; console.error(`FALHOU - ${rotulo} ${detalhe}`); }
}

const c = BANCO_MARCADORES_DADOS.contagens;
conferir("lote 1: 47 itens do painel, 41 identidades novas lançáveis, 949 no total (com lote Pujol)",
  c.gabriel_curso_lote1_itens === 47 && c.gabriel_curso_lote1_novos === 41 &&
  c.total_identidades === 949 &&
  MARCADORES_LANCAVEIS.some((m) => m.id === "zonulina-fecal") &&
  MARCADORES_LANCAVEIS.some((m) => m.id === "dhea-salivar"));
conferir("lote 1: 14 governando provisórias rotuladas; total 90 provisórias (com lote Pujol) + 1 decidida",
  c.gabriel_curso_lote1_governando === 14 &&
  c.com_provisoria_governando === 90 && c.com_faixa_decidida === 1,
  JSON.stringify(c));

const iga = buscarMarcador("iga-secretora-fecal");
conferir("IgA secretora 51–204 mg/dL governando com rótulo e página",
  iga.faixa_governante.min === 51 && iga.faixa_governante.max === 204 &&
  iga.faixa_governante.estado === "provisoria" &&
  textoFaixaGovernante(iga).includes("integrativa provisória, aguardando sua revisão") &&
  iga.camadas.integrativa.candidatas[0].pagina_pdf === 26);
const simpson = buscarMarcador("indice-simpson-microbiota");
conferir("microbioma: Simpson >7 governa pelo curso; tabela vira candidata da mesma fonte",
  simpson.faixa_governante.min === 7 &&
  simpson.faixa_governante.fonte_id === "gabriel_curso_nutricao_funcional_2" &&
  simpson.camadas.integrativa.candidatas.some((cand) =>
    cand.fonte_id === "gabriel_carvalho_tabela_ideais" && !cand.governante_provisoria));
conferir("pH fecal 5,8–7 governa com divergência interna visível na técnica",
  buscarMarcador("cat-ph-fecal").faixa_governante.min === 5.8 &&
  buscarMarcador("cat-ph-fecal").camadas.integrativa.divergencias.some((d) =>
    d.includes("levemente alcalino")));
conferir("amoníaco fecal governa 2–4% com divergência da matriz registrada",
  buscarMarcador("amoniaco-fecal").faixa_governante.max === 4 &&
  buscarMarcador("amoniaco-fecal").camadas.integrativa.divergencias.length >= 1);
conferir("calprotectina existente ganha governante <50 µg/g sem duplicar identidade",
  buscarMarcador("calprotectina-fecal").faixa_governante.max === 50 &&
  BANCO_MARCADORES.filter((m) => m.id === "calprotectina-fecal").length === 1);
conferir("zonulina/AGCC/butirato sem unidade na apostila: candidatas sem governar",
  ["zonulina-fecal", "agcc-total-fecal", "butirato-fecal", "cat-elastase-pancreatica-fecal"].every((id) => {
    const m = buscarMarcador(id);
    return m.faixa_governante === null &&
      m.camadas.integrativa.candidatas.some((cand) =>
        cand.fonte_id === "gabriel_curso_nutricao_funcional_2" && cand.pagina_pdf >= 24);
  }));
conferir("qualitativos do coprológico com esperado registrado, sem faixa inventada",
  ["amido-fecal", "flora-iodofila-fecal", "ovos-parasitas-fecais"].every((id) => {
    const m = buscarMarcador(id);
    return m.tipo_resultado === "qualitativo" && m.faixa_governante === null &&
      m.referencia_relatorio.texto.length > 0;
  }));
conferir("SIBO e lactulose/manitol registrados sem faixa única governante",
  buscarMarcador("teste-hidrogenio-expirado-sibo").faixa_governante === null &&
  buscarMarcador("teste-lactulose-manitol-urinario").tipo_resultado === "qualitativo" &&
  buscarMarcador("citrulina-plasmatica").faixa_governante.min === 20);
conferir("bloco intestino/fungos existente ligado ao painel, sem faixa nova",
  ["candida-albicans-igg-anticorpos-anti", "helicobacter-pylori-igg", "indican-pesquisa", "pesquisa-de-fungos"].every((id) => {
    const m = buscarMarcador(id);
    return m.faixa_governante === null &&
      m.camadas.interpretacao.fontes.some((f) => f.fonte_id === "gabriel_curso_nutricao_funcional_2");
  }));
const vitD = buscarMarcador("vitamina-d3-25-hidroxi");
conferir("Vitamina D 50–70 decidida intacta acima de tudo",
  vitD.faixa_governante.estado === "decidida" &&
  vitD.faixa_governante.min === 50 && vitD.faixa_governante.max === 70);

// Espécime hormonal
conferir("cortisol: soro 1h após acordar, saliva em curva, urina produção total",
  buscarMarcador("cortisol-basal").camadas.especime.amostra === "soro" &&
  buscarMarcador("cortisol-basal").camadas.especime.orientacao.includes("1 hora após acordar") &&
  buscarMarcador("cat-cortisol-livre-salivar").camadas.especime.amostra.includes("saliva") &&
  buscarMarcador("cat-cortisol-livre-salivar").camadas.especime.orientacao.toLowerCase().includes("curva") &&
  buscarMarcador("cat-cortisol-livre-urinario").camadas.especime.orientacao.includes("produção diária total"));
conferir("cortisol basal/DHEA salivar sem governante do curso; DHEA-S governa pela Pujol",
  buscarMarcador("cortisol-basal").faixa_governante === null &&
  buscarMarcador("dhea-s").faixa_governante.fonte_id === "pujol_valores_otimos_hormonais" &&
  buscarMarcador("dhea-salivar").faixa_governante === null &&
  buscarMarcador("dhea-salivar").camadas.especime.amostra.includes("saliva"));
conferir("razão cortisol/DHEA 2:1–3:1 registrada como candidata, sem governar",
  BANCO_MARCADORES_DADOS.gabriel_curso_razoes_candidatas.some((r) =>
    r.nome.includes("cortisol/DHEA") && r.ideal_texto.includes("2:1")));

// Matriz por sistemas
conferir("matriz: 8 sistemas e os 92 todos classificados",
  SISTEMAS_MATRIZ.length === 8 &&
  MARCADORES.every((m) => m.camadas.matriz.sistemas.length >= 1));
conferir("zonulina em Assimilação e Defesa e reparo",
  titulosSistemasDoMarcador(buscarMarcador("zonulina-fecal")).join("|") ===
    "Assimilação|Defesa e reparo");
const alterados = [
  { marcador: buscarMarcador("zonulina-fecal") },
  { marcador: buscarMarcador("glicose") },
  { marcador: buscarMarcador("tsh-ultrassensivel") },
];
const grupos = agruparAlteradosPorSistema(alterados);
conferir("alterados agrupados por sistema na ordem da matriz",
  grupos.map((g) => g.sistema.id).join(",") ===
    "assimilacao,defesa-reparo,energia,comunicacao",
  grupos.map((g) => g.sistema.id).join(","));
const linhas = linhasSistemasAlterados(alterados).join("\n");
conferir("linhas por sistema limpas para o PDF (sem fonte/técnica/anamnese)",
  linhas.includes("Assimilação") &&
  limparTextoParaPdf(linhas) === linhas &&
  !TERMOS_FORA_DO_PDF.some((termo) => linhas.toLowerCase().includes(termo)),
  linhas);

// Painéis autoimunes + Solicitar Exames
conferir("5 painéis autoimunes com ids existentes no banco",
  BANCO_MARCADORES_DADOS.paineis_autoimunes.length === 5 &&
  BANCO_MARCADORES_DADOS.paineis_autoimunes.every((painel) =>
    painel.exames_ids.every((id) => buscarMarcador(id))));
conferir("Solicitar Exames: coprológico, microbioma/SIBO, curva salivar e autoimunes editáveis",
  ["painel-intestinal-coprologico", "microbioma-sibo", "curva-salivar-adrenal",
   "autoimune-hashimoto", "autoimune-celiaca", "autoimune-artrite-reumatoide", "autoimune-graves"]
    .every((id) => PAINEIS_EXAMES.some((painel) => painel.id === id && painel.exames.length >= 4)));

if (falhas) { console.error(`${falhas} teste(s) falharam`); process.exit(1); }
console.log("Todos os testes do lote 1 do curso Gabriel de Carvalho passaram.");
