// Testes puros do lote Pujol (Valores Ótimos + Exames Hormonais):
// 3ª fonte integrativa provisória governando onde é melhor/única,
// confirmação onde coincide, divergência visível sem troca
// silenciosa, Vitamina D decidida intacta, faixas hormonais por
// sexo/idade/fase do ciclo ligadas ao DUM/menopausa, cortisol
// salivar em curva por horário, unidade ambígua sem governar,
// novos candidatos e painel hormonal no Solicitar Exames.
// Sem rede, sem paciente, sem reproduzir identificação do arquivo.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const raiz = new URL("..", import.meta.url).pathname;
const destino = "/tmp/nutriexpert-teste-pujol";
mkdirSync(`${destino}/lib`, { recursive: true });
mkdirSync(`${destino}/data`, { recursive: true });
cpSync(`${raiz}data/banco-marcadores-camadas.json`, `${destino}/data/banco-marcadores-camadas.json`);
cpSync(`${raiz}data/ativos.json`, `${destino}/data/ativos.json`);

const ts = createRequire(import.meta.url)("typescript");
for (const nome of [
  "texto", "quartis", "marcadores", "ativos", "anamnese", "paciente-area",
  "ciclo", "fase-b",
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
  BANCO_MARCADORES_DADOS, MARCADORES_LANCAVEIS, buscarMarcador,
  faixaGovernantePara, lerValor, textoFaixaGovernante,
} = req(`${destino}/lib/marcadores.js`);
const { contextoHormonioNaAnalise } = req(`${destino}/lib/ciclo.js`);
const { PAINEIS_EXAMES } = req(`${destino}/lib/paciente-area.js`);
const { lerResultado } = req(`${destino}/lib/fase-b.js`);

let falhas = 0;
function conferir(rotulo, condicao, detalhe = "") {
  if (condicao) console.log(`ok - ${rotulo}`);
  else { falhas++; console.error(`FALHOU - ${rotulo} ${detalhe}`); }
}
const PUJOL = "pujol_valores_otimos_hormonais";
const candPujol = (m) => m.camadas.integrativa.candidatas.filter((c) => c.fonte_id === PUJOL);

const c = BANCO_MARCADORES_DADOS.contagens;
conferir("cobertura: 70 itens (61 valores ótimos + 9 hormonais), 8 novos, 19 governando",
  c.pujol_itens === 70 && c.pujol_valores_otimos_itens === 61 &&
  c.pujol_hormonais_itens === 9 && c.pujol_novos === 8 &&
  c.pujol_governando === 19 && c.total_identidades === 949 &&
  c.com_provisoria_governando === 90 && c.com_faixa_decidida === 1,
  JSON.stringify(c));
conferir("só acréscimo hormonal do 2º documento: repetições não duplicam item",
  candPujol(buscarMarcador("ferritina-serica")).length === 1 &&
  candPujol(buscarMarcador("glicose")).length === 1 &&
  BANCO_MARCADORES_DADOS.pujol_nao_importados_doc2.length === 4 &&
  !buscarMarcador("colesterol-vldl").camadas.integrativa.candidatas.some((x) => x.fonte_id === PUJOL));
conferir("divergências internas visíveis na técnica (17 registradas)",
  c.pujol_divergencias_internas === 17 &&
  buscarMarcador("ferritina-serica").camadas.integrativa.divergencias.some((d) => d.includes("Divergência interna")) &&
  buscarMarcador("cat-t3-reverso").camadas.integrativa.divergencias.some((d) => d.includes("Divergência interna forte")));

const vitD = buscarMarcador("vitamina-d3-25-hidroxi");
conferir("Vitamina D decidida 50–70 intacta; Pujol 40–65 só candidata divergente",
  vitD.faixa_governante.estado === "decidida" &&
  vitD.faixa_governante.min === 50 && vitD.faixa_governante.max === 70 &&
  candPujol(vitD).some((x) => x.min === 40 && x.max === 65 && !x.governante_provisoria));

for (const id of ["acido-folico", "vitamina-c", "hemoglobina-glicada-a1c"]) {
  const m = buscarMarcador(id);
  conferir(`confirmação sem troca: ${id}`,
    m.faixa_governante.fonte_id !== PUJOL &&
    candPujol(m).some((x) => !x.governante_provisoria && x.contexto.includes("Confirma")));
}
const plaquetas = buscarMarcador("plaquetas");
conferir("divergência não troca governante em silêncio (vcm/ferritina)",
  buscarMarcador("vcm").faixa_governante.fonte_id === "ryuza_livro_vol1" &&
  buscarMarcador("ferritina-serica").faixa_governante.fonte_id === "ryuza_tabela_adulta" &&
  plaquetas.faixa_governante.min === 250000); // consenso integrativo, correção v5 30/12/2026

const ferro = buscarMarcador("ferro-serico");
conferir("única utilizável governa rotulada: ferro sérico 50–100",
  ferro.faixa_governante.fonte_id === PUJOL && ferro.faixa_governante.min === 50 &&
  ferro.faixa_governante.max === 100 &&
  textoFaixaGovernante(ferro).includes("integrativa provisória, aguardando sua revisão"));
const insulina = buscarMarcador("insulina-basal");
conferir("insulina <10 governa; candidatas mais estreitas seguem visíveis",
  insulina.faixa_governante.fonte_id === PUJOL && insulina.faixa_governante.max === 10 &&
  insulina.camadas.integrativa.candidatas.length >= 3 &&
  insulina.camadas.integrativa.divergencias.length >= 1);
const amm = buscarMarcador("cat-acido-metilmalonico");
conferir("AMM 0,08–0,56 µmol/L governa; Gabriel implausível não governa",
  amm.faixa_governante.fonte_id === PUJOL && amm.faixa_governante.min === 0.08 &&
  amm.unidade_padrao === "µmol/L" &&
  amm.camadas.integrativa.candidatas.some((x) => x.fonte_id === "gabriel_carvalho_tabela_ideais" && !x.governante_provisoria));

for (const id of ["folato-eritrocitario", "holotranscobalamina", "saturacao-transferrina",
  "capacidade-ligacao-ferro-tibc", "zinco-eritrocitario"]) {
  const m = buscarMarcador(id);
  conferir(`novo lançável governando provisório: ${id}`,
    m && m.situacao === "catalogo_expandido" && m.faixa_governante?.fonte_id === PUJOL &&
    MARCADORES_LANCAVEIS.some((x) => x.id === id));
}
conferir("segunda fonte nos novos (Gabriel saturação/TIBC/holo como candidata)",
  ["saturacao-transferrina", "capacidade-ligacao-ferro-tibc", "holotranscobalamina"].every((id) =>
    buscarMarcador(id).camadas.integrativa.candidatas.some(
      (x) => x.fonte_id === "gabriel_carvalho_tabela_ideais" && !x.governante_provisoria)));
for (const id of ["magnesio-urinario-24h", "magnesio-eritrocitario", "acido-ascorbico-linfocitos"]) {
  const m = buscarMarcador(id);
  conferir(`unidade ambígua não governa: ${id}`,
    m && !m.faixa_governante && candPujol(m).every((x) => !x.governante_provisoria) &&
    m.pendencias.some((p) => p.includes("Conferir unidade")));
}
conferir("ambíguos/método/risco não governam: PCR-us, anti-TPO, não-HDL, T3 livre/reverso",
  !buscarMarcador("cat-proteina-c-reativa-quantitativa-de-alta-sensibilidade").faixa_governante &&
  !buscarMarcador("anti-tpo").faixa_governante &&
  !buscarMarcador("colesterol-nao-hdl").faixa_governante &&
  buscarMarcador("cat-t3-livre").faixa_governante.fonte_id === "gabriel_carvalho_tabela_ideais" &&
  buscarMarcador("cat-t3-reverso").faixa_governante.fonte_id === "gabriel_carvalho_tabela_ideais");

// Hormônios por fase ligados ao DUM/menopausa
const estradiol = buscarMarcador("estradiol");
conferir("estradiol: sem contexto não governa; folicular/menopausa/homem resolvem",
  faixaGovernantePara(estradiol, "Feminino", null) === null &&
  faixaGovernantePara(estradiol, "Feminino", { situacao: "dum", fase: "folicular" }).max === 80 &&
  faixaGovernantePara(estradiol, "Feminino", { situacao: "dum", fase: "ovulatoria" }).min === 150 &&
  faixaGovernantePara(estradiol, "Feminino", { situacao: "menopausa", fase: null }).max === 47 &&
  faixaGovernantePara(estradiol, "Masculino", null).max === 47 &&
  faixaGovernantePara(estradiol, "Feminino", { situacao: "dum", fase: "menstrual" }) === null);
const fsh = buscarMarcador("fsh");
const lh = buscarMarcador("lh");
conferir("FSH/LH por fase e menopausa; nota LH/FSH na interpretação",
  faixaGovernantePara(fsh, "Feminino", { situacao: "menopausa" }).min === 23 &&
  faixaGovernantePara(lh, "Feminino", { situacao: "dum", fase: "ovulatoria" }).max === 76.3 &&
  lh.camadas.interpretacao.fontes.some((f) => f.fonte_id === PUJOL && f.uso.includes("LH/FSH")));
const shbg = buscarMarcador("shbg");
conferir("SHBG por sexo/idade/menopausa + nota clínica",
  faixaGovernantePara(shbg, "Masculino", { idade: 30 }).max === 94.6 &&
  faixaGovernantePara(shbg, "Masculino", { idade: 60 }).max === 113.1 &&
  faixaGovernantePara(shbg, "Masculino", null) === null &&
  faixaGovernantePara(shbg, "Feminino", { situacao: "dum", fase: "lutea" }).max === 157.7 &&
  faixaGovernantePara(shbg, "Feminino", { situacao: "menopausa" }).max === 159.1 &&
  shbg.camadas.interpretacao.fontes.some((f) => f.fonte_id === PUJOL && f.uso.includes("testosterona livre")));
const dhea = buscarMarcador("dhea-s");
conferir("DHEA-S por sexo/idade governa; leitura do curso segue divergente",
  faixaGovernantePara(dhea, "Feminino", { idade: 35 }).max === 270 &&
  faixaGovernantePara(dhea, "Feminino", null) === null &&
  faixaGovernantePara(dhea, "Masculino", null).max === 550 &&
  dhea.camadas.integrativa.candidatas.some((x) => x.fonte_id !== PUJOL && !x.governante_provisoria));
const testoLivre = buscarMarcador("cat-testosterona-livre-e-biodisponivel");
conferir("testosterona livre por idade/fase; unidade definida ng/dL",
  testoLivre.unidade_padrao === "ng/dL" &&
  faixaGovernantePara(testoLivre, "Masculino", { idade: 30 }).min === 17.4 &&
  faixaGovernantePara(testoLivre, "Feminino", { situacao: "dum", fase: "folicular" }).max === 1.68 &&
  faixaGovernantePara(testoLivre, "Feminino", { situacao: "menopausa" }).max === 2.06);
conferir("prolactina e DHT por sexo/menopausa",
  faixaGovernantePara(buscarMarcador("prolactina"), "Feminino", null).max === 26.53 &&
  faixaGovernantePara(buscarMarcador("di-hidrotestosterona-dht"), "Feminino", { situacao: "menopausa" }).max === 181 &&
  faixaGovernantePara(buscarMarcador("di-hidrotestosterona-dht"), "Feminino", null) === null);

const cortisol = buscarMarcador("cat-cortisol-livre-salivar");
conferir("cortisol salivar curva: só governa com horário; regra de queda registrada",
  cortisol.faixa_governante.fonte_id === PUJOL &&
  faixaGovernantePara(cortisol, "Feminino", null) === null &&
  faixaGovernantePara(cortisol, "Feminino", { horario_coleta: "manha_7_9" }).max === 0.736 &&
  faixaGovernantePara(cortisol, "Feminino", { horario_coleta: "tarde_16_17" }).max === 0.252 &&
  faixaGovernantePara(cortisol, "Feminino", { horario_coleta: "noite_23_24" }).max === 0.274 &&
  cortisol.camadas.interpretacao.fontes.some((f) => f.fonte_id === PUJOL && f.uso.includes("1/3")) &&
  candPujol(cortisol)[0].contexto.includes("tensão"));

// Leitura ponta a ponta com DUM
const leitura = lerResultado(estradiol, { valor: 50, valor_texto: null, unidade: "pg/mL" },
  { situacao: "dum", fase: "folicular", dia_ciclo: 8 }, "Feminino", 32);
conferir("lerResultado usa a fase do DUM (estradiol 50 dentro na folicular)",
  leitura.situacao === "dentro_funcional" && leitura.texto.includes("provisória"));
const leituraMenstrual = lerResultado(estradiol, { valor: 50, valor_texto: null, unidade: "pg/mL" },
  { situacao: "dum", fase: "menstrual", dia_ciclo: 3 }, "Feminino", 32);
conferir("fase menstrual sem faixa na fonte: não julga pela provisória",
  leituraMenstrual.situacao !== "dentro_funcional" && leituraMenstrual.situacao !== "fora_funcional");
conferir("contexto do hormônio cita a faixa por fase provisória",
  contextoHormonioNaAnalise("estradiol",
    { situacao: "dum", fase: "folicular", dia_ciclo: 8, dum: null, data_coleta: null })
    .includes("fonte Pujol"));
conferir("lerValor com contexto resolve variante (FSH menopausa)",
  lerValor(fsh, 50, { situacao: "menopausa", fase: null, dia_ciclo: null }, "Feminino")
    .titulo.includes("provisória"));

conferir("painéis hormonais no Solicitar Exames (fase e idade, editáveis)",
  PAINEIS_EXAMES.some((p) => p.id === "hormonal-fase-ciclo-pujol" &&
    p.exames.some((e) => e.includes("Cortisol salivar em curva (7–9h"))) &&
  PAINEIS_EXAMES.some((p) => p.id === "hormonal-masculino-idade-pujol"));
conferir("razões Pujol registradas sem governar (LH/FSH, T3/T4)",
  BANCO_MARCADORES_DADOS.pujol_razoes.length === 2);
const fonte = readFileSync(`${raiz}data/fontes-marcadores/pujol-valores-otimos-hormonais.json`, "utf8");
conferir("material licenciado: nenhuma identificação do arquivo reproduzida",
  !/@|Licen[çc]iado para|marca d/i.test(fonte.replace(/marca d'água nominal/g, "")));

if (falhas) { console.error(`\n${falhas} falha(s)`); process.exit(1); }
console.log("\nTodos os testes do lote Pujol passaram.");
