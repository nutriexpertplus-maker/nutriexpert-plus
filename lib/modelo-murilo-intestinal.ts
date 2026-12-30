import type { DadosMeuProtocolo, ItemMeuProtocolo } from "./meus-protocolos";
import { normalizar } from "./texto";

/**
 * Protocolo de Modulação Intestinal do Murilo Pereira, aprovado pela
 * Lucimar em 30/12/2026 como Meu Protocolo MODELO editável (não
 * oficial). Síntese própria da estrutura em quatro blocos; doses e
 * posologia NÃO foram copiadas — cada item nasce com dose vazia para
 * ela conferir e adaptar. Ativo com ficha na biblioteca entra ligado
 * (ativo_id); comercial/sem ficha fica marcado na observação.
 * Intest Booster aparece duas vezes no documento, com doses
 * diferentes: as duas entradas ficam, com a divergência visível para
 * ela resolver.
 *
 * Completado em 30/12/2026 com o caderno "Sugestões de Fórmulas —
 * Modulação Intestinal" do mesmo autor (aprovado por ela, proposta
 * seção 7): comerciais sem ficha ganharam ficha nova marcada com a
 * indicação declarada pelo autor/fornecedor (não evidência), as
 * alternativas "OU" do caderno viraram escolha editável por bloco
 * (campo alternativa) e as combinações declaradas entraram como
 * sinergia com fonte nas fichas. O Intest Booster foi conferido no
 * caderno: não aparece lá, então a divergência segue aberta, sem
 * presumir dose. Registro em docs/murilo-modulacao-intestinal.md e
 * docs/murilo-formulas-polivitaminico-lipodetox.md.
 */

export const NOME_MODELO_MURILO =
  "Modulação Intestinal Murilo Pereira";

const SEM_FICHA =
  "Sem ficha na biblioteca — item marcado para sua revisão; dose a conferir e adaptar por você.";

function item(
  bloco: string,
  nome: string,
  ativo_id: string | null,
  observacao?: string,
  alternativa?: string,
): ItemMeuProtocolo {
  return {
    nome,
    dose: "",
    via: "Oral",
    frequencia: "",
    ativo_id,
    bloco,
    observacao:
      observacao ??
      (ativo_id
        ? "Dose a conferir e adaptar por você."
        : SEM_FICHA),
    ...(alternativa ? { alternativa } : {}),
  };
}

const DECLARADO =
  "Indicação declarada pelo autor/fornecedor no caderno de fórmulas, não evidência do sistema; dose a conferir e adaptar por você.";
const FICHA_NOVA =
  "Ficha nova marcada na biblioteca, a revisar por você.";

const B1 = "1 · Reduzir carga microbiana";
const B2 = "2 · Digestão e proteção gástrica";
const B3 = "3 · Reparar barreira e nutrir mucosa";
const B4 = "4 · Repovoar e alimentar a microbiota";
const B5 = "5 · Coadjuvantes declarados (autoimunes/fibromialgia)";

export const MODELO_MURILO_INTESTINAL: DadosMeuProtocolo = {
  nome: NOME_MODELO_MURILO,
  tipo: "oral",
  objetivo:
    "Modulação intestinal em blocos: reduzir carga microbiana, digestão e proteção gástrica, reparar barreira, repovoar a microbiota e coadjuvantes declarados, com alternativas OU para você escolher por bloco.",
  duracao: "Ciclo em torno de 12 semanas, com reavaliação (a confirmar por você)",
  forma: "Oral",
  ativos: [
    item(
      B1,
      "Biointestil",
      "biointestil",
      `SIBO: no caderno, associado ao ômega 3 (bloco 3) — combinação declarada com fonte na ficha. ${FICHA_NOVA} ${DECLARADO}`,
      "SIBO: Biointestil + ômega 3 OU berberina",
    ),
    item(
      B1,
      "Berberina",
      "berberina",
      "Alternativa declarada no caderno para SIBO; no documento há esquema com pausa ao longo do ciclo. Dose e esquema a conferir e adaptar por você.",
      "SIBO: Biointestil + ômega 3 OU berberina",
    ),
    item(B1, "Óleo de orégano (carvacrol)", "oleo-de-oregano-carvacrol"),
    item(B1, "Alho (Allium sativum)", null),
    item(B1, "Cranberry", "cranberry"),

    item(
      B2,
      "Betaína HCl",
      "betaina-hcl",
      `${FICHA_NOVA} No caderno também entra na combinação declarada para fibromialgia (bloco 5). Dose a conferir e adaptar por você.`,
    ),
    item(
      B2,
      "Pool de enzimas digestivas",
      null,
      "Enzimas citadas sem ficha própria na biblioteca — item marcado para sua revisão; dose a conferir e adaptar por você.",
    ),
    item(
      B2,
      "Espinheira-santa (extrato seco)",
      "espinheira-santa",
      `${FICHA_NOVA} ${DECLARADO}`,
      "Digestão: espinheira-santa OU tintura digestiva",
    ),
    item(
      B2,
      "Tintura digestiva/protetora (guaçatonga, espinheira-santa, alecrim)",
      null,
      "Tintura como item está sem ficha na biblioteca — marcada para sua revisão; espinheira-santa tem ficha nova marcada. Dose a conferir e adaptar por você.",
      "Digestão: espinheira-santa OU tintura digestiva",
    ),
    item(
      B2,
      "Fórmula digestiva (hortelã, camomila, gengibre)",
      null,
      "Camomila e gengibre têm ficha na biblioteca; a fórmula como item está sem ficha na biblioteca — marcada para sua revisão; dose a conferir e adaptar por você.",
    ),
    item(
      B2,
      "Stomazinc",
      null,
      "Produto comercial sem ficha na biblioteca — possível relação com zinco carnosina a confirmar, sem fundir; não aparece no caderno de fórmulas conferido em 30/12/2026. Dose a conferir e adaptar por você.",
    ),
    item(
      B2,
      "Vitamina B12",
      "vitamina-b12",
      "No caderno, declarada indispensável para quem usa inibidor de bomba de prótons. Forma e dose a conferir e adaptar por você.",
    ),

    item(
      B3,
      "EpiCor",
      "epicor",
      `Protetor do intestino delgado (beta-glucanas) no caderno. ${FICHA_NOVA} ${DECLARADO}`,
      "Beta-glucanas: EpiCor OU Wellmune",
    ),
    item(
      B3,
      "Wellmune",
      "wellmune",
      "Protetor do intestino delgado (beta-glucanas) no caderno; ficha já existia na biblioteca. Dose a conferir e adaptar por você.",
      "Beta-glucanas: EpiCor OU Wellmune",
    ),
    item(B3, "Glutamina", "glutamina"),
    item(
      B3,
      "Siliciumax",
      "siliciumax",
      `Fórmula de reparo do epitélio declarada no caderno, com glutamina e glicina — combinação com fonte na ficha. ${FICHA_NOVA} ${DECLARADO}`,
    ),
    item(
      B3,
      "Glicina",
      null,
      "Sem ficha oral na biblioteca (só há apresentação injetável) — item marcado para sua revisão; dose a conferir e adaptar por você.",
    ),
    item(B3, "Silício orgânico", "silicio-organico"),
    item(
      B3,
      "BioSil",
      "biosil",
      `Silício orgânico comercial do caderno para reparo intestinal. ${FICHA_NOVA} ${DECLARADO}`,
      "Silício orgânico comercial: BioSil OU Exsynutriment OU Nutricolin",
    ),
    item(
      B3,
      "Exsynutriment",
      "exsynutriment",
      "Silício orgânico comercial do caderno para reparo intestinal; ficha já existia na biblioteca. Dose a conferir e adaptar por você.",
      "Silício orgânico comercial: BioSil OU Exsynutriment OU Nutricolin",
    ),
    item(
      B3,
      "Nutricolin",
      "nutricolin",
      "Silício orgânico comercial do caderno para reparo intestinal; ficha já existia na biblioteca. Dose a conferir e adaptar por você.",
      "Silício orgânico comercial: BioSil OU Exsynutriment OU Nutricolin",
    ),
    item(B3, "Magnésio", "magnesio"),
    item(B3, "Arginina", "arginina"),
    item(B3, "Vitamina A", "vitamina-a"),
    item(B3, "Vitamina D3", "vitamina-d3"),
    item(B3, "Zinco quelado", "zinco-quelado"),
    item(
      B3,
      "Ômega 3",
      "omega-3",
      "No caderno, associado ao Biointestil (bloco 1) na SIBO — combinação declarada com fonte na ficha do Biointestil. Dose a conferir e adaptar por você.",
    ),
    item(
      B3,
      "Ganoderma lucidum",
      "ganoderma-lucidum",
      `Prebiótico funcional no caderno. ${FICHA_NOVA} ${DECLARADO}`,
    ),

    item(
      B4,
      "Microbiomex",
      "microbiomex",
      `Prebiótico flavobiótico e precursor de butirato no caderno. ${FICHA_NOVA} ${DECLARADO}`,
    ),
    item(
      B4,
      "Intense",
      null,
      "Produto comercial sem ficha na biblioteca — marcado para sua revisão; não aparece no caderno de fórmulas conferido em 30/12/2026. Dose a conferir e adaptar por você.",
    ),
    item(
      B4,
      "Intest Booster",
      null,
      "DIVERGÊNCIA PARA VOCÊ RESOLVER: este produto aparece duas vezes no documento, com doses diferentes. Conferido no caderno de fórmulas em 30/12/2026: o produto não aparece lá, então nada foi presumido e a divergência segue aberta. Produto comercial sem ficha na biblioteca. Esta é a primeira entrada; confira qual vale antes de usar.",
    ),
    item(
      B4,
      "Intest Booster (segunda entrada no documento)",
      null,
      "DIVERGÊNCIA PARA VOCÊ RESOLVER: segunda entrada do mesmo produto, com dose diferente da primeira. Conferido no caderno de fórmulas em 30/12/2026: o produto não aparece lá, então nada foi presumido e a divergência segue aberta. Produto comercial sem ficha na biblioteca. Mantenha só a que você confirmar e apague a outra.",
    ),
    item(
      B4,
      "Lactobacillus acidophilus",
      "lactobacillus-acidophilus",
      "Pool de cepas declarado no caderno para recomposição da microbiota. Dose a conferir e adaptar por você.",
      "Recomposição: pool de cepas OU IBS Care",
    ),
    item(
      B4,
      "Bifidobacterium bifidum",
      "bifidobacterium-bifidum",
      "Pool de cepas declarado no caderno (grafado Bifidobacterium bifidus). Dose a conferir e adaptar por você.",
      "Recomposição: pool de cepas OU IBS Care",
    ),
    item(
      B4,
      "Streptococcus faecium",
      null,
      "Cepa do pool declarado no caderno, sem ficha na biblioteca — item marcado para sua revisão; dose a conferir e adaptar por você.",
      "Recomposição: pool de cepas OU IBS Care",
    ),
    item(
      B4,
      "Lactobacillus casei",
      "lactobacillus-casei",
      "Pool de cepas declarado no caderno para recomposição da microbiota. Dose a conferir e adaptar por você.",
      "Recomposição: pool de cepas OU IBS Care",
    ),
    item(
      B4,
      "IBS Care",
      "ibs-care",
      `${FICHA_NOVA} ${DECLARADO}`,
      "Recomposição: pool de cepas OU IBS Care",
    ),
    item(
      B4,
      "Inulina",
      "inulina",
      "Fibras prebióticas juntas declaradas no caderno (inulina, pectina, goma acácia e goma guar) para estímulo à produção de butirato — sinergia com fonte nas fichas novas. Dose a conferir e adaptar por você.",
    ),
    item(
      B4,
      "Pectina",
      "pectina",
      `${FICHA_NOVA} ${DECLARADO}`,
    ),
    item(
      B4,
      "Fibregum B (goma acácia)",
      "fibregum-b",
      "Goma acácia das fibras prebióticas juntas declaradas no caderno. Dose a conferir e adaptar por você.",
    ),
    item(
      B4,
      "Goma guar",
      "goma-guar",
      `${FICHA_NOVA} ${DECLARADO}`,
    ),
    item(B4, "FOS (fruto-oligossacarídeos)", null),

    item(
      B5,
      "Pool de BIO-MAMPs",
      "pool-bio-mamps",
      `Coadjuvante declarado em doenças autoimunes no caderno, com apresentação para crianças e adultos. ${FICHA_NOVA} ${DECLARADO}`,
    ),
    item(
      B5,
      "N-AcetilCisteína (NAC)",
      "n-acetilcisteina",
      "Combinação declarada no caderno como coadjuvante na fibromialgia: Biointestil (bloco 1) + NAC + cloridrato de betaína (bloco 2) — sinergia com fonte nas fichas. Dose a conferir e adaptar por você.",
    ),
  ],
  modo_uso:
    "Modelo em blocos para você adaptar por paciente: 1 reduzir carga microbiana; 2 digestão e proteção gástrica; 3 reparar barreira e nutrir mucosa; 4 repovoar e alimentar a microbiota; 5 coadjuvantes declarados. Itens com selo Alternativa OU são escolha sua dentro do bloco: mantenha o que escolher e apague os demais na sua cópia. Doses, horários e tempos entram na sua conferência item a item — nada aqui é prescrição automática.",
  descricao:
    "Modelo a partir do protocolo de modulação intestinal do Murilo Pereira, aprovado por você como Meu Protocolo editável em 30/12/2026 e completado no mesmo dia com o caderno de fórmulas do autor. Não é protocolo oficial. Comerciais ganharam ficha nova marcada com indicação declarada pelo autor/fornecedor, não evidência do sistema; os que seguem sem ficha estão marcados. O Intest Booster duplicado foi conferido no caderno, não aparece lá e segue como divergência visível para você resolver, sem dose presumida.",
  contraindicacoes:
    "Revisar por você: antimicrobianos naturais e berberina pedem cautela com gestação, amamentação, anticoagulantes e medicamentos contínuos; óleo de orégano e alho podem irritar mucosa; betaína HCl não combina com úlcera/gastrite ativa nem inibidor de bomba de prótons sem avaliação; espinheira-santa pede cautela na gestação; fibras pedem água e distância de medicamentos; probióticos e beta-glucanas pedem cautela em imunossupressão e alergia a levedura; ganoderma pede cautela com anticoagulantes; vitamina A em dose alta é contraindicada na gestação; coadjuvante em doença autoimune não substitui acompanhamento médico.",
};

/** Cópia nova do modelo, para salvar como Meu Protocolo dela. */
export function copiaModeloMurilo(): DadosMeuProtocolo {
  return {
    ...MODELO_MURILO_INTESTINAL,
    ativos: MODELO_MURILO_INTESTINAL.ativos.map((a) => ({ ...a })),
  };
}

const TERMOS_QUEIXA_INTESTINAL = [
  "intestino preso",
  "constipacao",
  "diarreia",
  "gases",
  "distensao",
  "inchaco abdominal",
  "dor abdominal",
  "colica",
  "refluxo",
  "azia",
  "disbiose",
  "candida",
  "sibo",
  "intestino irritavel",
  "fezes",
  "evacuacao",
];

/**
 * Linha de sugestão para o relatório: só quando há marcador
 * intestinal alterado ou queixa intestinal. Sem dose, sem
 * prescrição automática — quem decide e monta é ela.
 */
export function sugestaoMuriloRelatorio(entrada: {
  marcadoresAlterados: { id: string; nome: string; grupo: string }[];
  queixas?: string;
  habitosIntestino?: string;
  funcionamentoIntestinal?: string;
  detalheIntestino?: string;
}): string | null {
  const marcadorIntestinal = entrada.marcadoresAlterados.some(
    (m) =>
      normalizar(m.grupo).includes("intestino") ||
      /candida|helicobacter|calprotectina|indican|fungos|sangue-oculto/.test(m.id),
  );
  const textoQueixas = normalizar(
    [entrada.queixas, entrada.habitosIntestino, entrada.detalheIntestino]
      .filter(Boolean)
      .join(" "),
  );
  const queixaIntestinal =
    TERMOS_QUEIXA_INTESTINAL.some((termo) => textoQueixas.includes(termo)) ||
    (Boolean(entrada.funcionamentoIntestinal?.trim()) &&
      !normalizar(entrada.funcionamentoIntestinal ?? "").startsWith("diario"));
  if (!marcadorIntestinal && !queixaIntestinal) return null;
  return "- Avaliar protocolo de modulação intestinal (modelo Murilo, adaptado por você) — sugestão para sua avaliação, sem prescrição automática.";
}
