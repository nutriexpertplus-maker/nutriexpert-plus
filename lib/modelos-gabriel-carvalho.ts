import type { DadosMeuProtocolo, ItemMeuProtocolo } from "./meus-protocolos";
import { normalizar } from "./texto";

/**
 * Lote 3 do curso Nutrição Funcional 2.0 (Gabriel de Carvalho),
 * aprovado pela Lucimar em 30/12/2026: conduta.
 *
 * - Pirâmide de prioridades ordenando as sugestões do relatório, da
 *   base ao topo, sem prescrição automática.
 * - Cinco modelos editáveis de Meu Protocolo (6R, detox, inflamação,
 *   mitocôndria e adrenal), no molde do modelo Murilo: criar cópia
 *   editável, blocos, ativos ligados às fichas, itens sem ficha
 *   marcados e cada item com dose a conferir por ela.
 *
 * Síntese própria da estrutura dos temas; fórmulas e doses do curso
 * NÃO foram copiadas. Termos controversos (ex.: "fadiga adrenal")
 * entram rotulados como visão do curso, para ela validar — nunca
 * como fato ou diagnóstico do sistema.
 * Registro em docs/gabriel-curso-lote3-conduta.md.
 */

// ------------------------------------------------------------------
// Pirâmide de prioridades
// ------------------------------------------------------------------

export type CamadaPiramide = 1 | 2 | 3 | 4;

export const CAMADAS_PIRAMIDE_GABRIEL: {
  camada: CamadaPiramide;
  titulo: string;
  descricao: string;
}[] = [
  {
    camada: 1,
    titulo: "Base",
    descricao:
      "Alimentação, hidratação, sono, atividade física e emoções — revisar a base antes de suplementar.",
  },
  {
    camada: 2,
    titulo: "Sensibilidades, intestino e detoxificação",
    descricao:
      "Sensibilidades alimentares, saúde gastrointestinal e suporte à detoxificação.",
  },
  {
    camada: 3,
    titulo: "Inflamação, mitocôndria e estresse oxidativo",
    descricao:
      "Modulação da inflamação, suporte mitocondrial e equilíbrio do estresse oxidativo.",
  },
  {
    camada: 4,
    titulo: "Metilação, complexo B, vitaminas e minerais",
    descricao:
      "Detalhamento de metilação, vitaminas do complexo B, demais vitaminas e minerais.",
  },
];

const ATIVOS_CAMADA_2 =
  /glutamina|probiot|lactobacillus|bifidobacterium|saccharomyces|psyllium|inulina|fibregum|berberina|oregano|cranberry|silimarina|cardo-mariano|alcachofra|colageno|zinco-carnosina|betaina|(?<!co)enzima|alho|deglicirrizinado/;
const ATIVOS_CAMADA_3 =
  /omega|curcum|quercetina|resveratrol|coenzima|q10|carnitina|lipoico|creatina|ribose|n-acetilcisteina|gengibre|boswellia|ashwagandha|rhodiola|maca-peruana|melatonina|teanina|fosfatidilserina|triptofano|5-htp/;
const ATIVOS_CAMADA_4 =
  /vitamina|metilfolato|folato|folinico|riboflavina|biotina|pantoten|piridoxal|niacina|tiamina|zinco|selenio|magnesio|ferro|cobre|cromo|iodo|manganes|calcio|potassio|colina|taurina|glicina/;

/**
 * Camada da pirâmide de uma sugestão de suplementação, pelo ativo e,
 * na falta de regra do ativo, pelo grupo do marcador que a gerou.
 * Só ordena a leitura — não prescreve nada.
 */
export function camadaDaSugestao(entrada: {
  ativoId?: string | null;
  ativoNome?: string;
  marcadorGrupo?: string;
  marcadorId?: string;
}): CamadaPiramide {
  const ativo = normalizar(`${entrada.ativoId ?? ""} ${entrada.ativoNome ?? ""}`);
  if (ATIVOS_CAMADA_2.test(ativo)) return 2;
  if (ATIVOS_CAMADA_3.test(ativo)) return 3;
  if (ATIVOS_CAMADA_4.test(ativo)) return 4;
  const grupo = normalizar(entrada.marcadorGrupo ?? "");
  if (grupo.includes("intestino") || grupo.includes("hepatico")) return 2;
  if (
    grupo.includes("vitamina") ||
    grupo.includes("eletrolito") ||
    grupo.includes("mineral") ||
    grupo.includes("ferro")
  )
    return 4;
  return 3;
}

/**
 * Monta o texto das sugestões ordenado pela pirâmide: a base vem
 * primeiro (linha de revisão de hábitos, sem suplemento), depois as
 * camadas 2, 3 e 4 com as linhas de cada uma, na ordem recebida.
 * Sem itens, devolve texto vazio para quem chama decidir o padrão.
 */
export function montarSugestoesPiramide(
  itens: { camada: CamadaPiramide; linha: string }[],
): string {
  if (!itens.length) return "";
  const ordenados = itens
    .map((item, indice) => ({ ...item, indice }))
    .sort((a, b) => a.camada - b.camada || a.indice - b.indice);
  const linhas: string[] = [];
  for (const { camada, titulo, descricao } of CAMADAS_PIRAMIDE_GABRIEL) {
    const daCamada = ordenados.filter((i) => i.camada === camada);
    if (camada === 1 && !daCamada.length) {
      linhas.push(
        `**1 · ${titulo}**`,
        `- ${descricao}`,
      );
      continue;
    }
    if (!daCamada.length) continue;
    if (linhas.length) linhas.push("");
    linhas.push(`**${camada} · ${titulo}**`, ...daCamada.map((i) => i.linha));
  }
  return linhas.join("\n");
}

// ------------------------------------------------------------------
// Modelos editáveis (molde Murilo)
// ------------------------------------------------------------------

const SEM_FICHA =
  "Sem ficha na biblioteca — item marcado para sua revisão; dose a conferir e adaptar por você.";
const ORIENTACAO_SEM_FICHA =
  "Etapa de orientação/reavaliação, sem ativo e sem ficha na biblioteca — marcada para sua revisão e adaptação.";

function item(
  bloco: string,
  nome: string,
  ativo_id: string | null,
  observacao?: string,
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
      (ativo_id ? "Dose a conferir e adaptar por você." : SEM_FICHA),
  };
}

function orientacao(bloco: string, nome: string): ItemMeuProtocolo {
  return {
    nome,
    dose: "",
    via: "",
    frequencia: "",
    ativo_id: null,
    bloco,
    observacao: ORIENTACAO_SEM_FICHA,
  };
}

const FONTE =
  "Modelo a partir do curso Nutrição Funcional 2.0 do Gabriel de Carvalho, aprovado por você como Meu Protocolo editável em 30/12/2026 (lote 3 — conduta). Não é protocolo oficial; fórmulas e doses do curso não foram copiadas — cada item nasce com dose a conferir e adaptar por você. Itens sem ficha estão marcados.";

export const NOME_MODELO_6R = "Programa 6R — Gabriel de Carvalho";
export const NOME_MODELO_DETOX = "Suporte à Detoxificação — Gabriel de Carvalho";
export const NOME_MODELO_INFLAMACAO = "Modulação da Inflamação — Gabriel de Carvalho";
export const NOME_MODELO_MITOCONDRIA = "Suporte Mitocondrial — Gabriel de Carvalho";
export const NOME_MODELO_ADRENAL =
  "Equilíbrio Adrenal — Gabriel de Carvalho (visão do curso)";

export const MODELO_6R_GABRIEL: DadosMeuProtocolo = {
  nome: NOME_MODELO_6R,
  tipo: "oral",
  objetivo:
    "Tratamento intestinal em seis etapas simultâneas (6R): remover, recolocar, reinocular, reparar, reequilibrar e reavaliar — para comparar e adaptar ao seu modo.",
  duracao: "A definir por você, com reavaliação ao fim do ciclo",
  forma: "Oral",
  ativos: [
    orientacao(
      "1 · Remover",
      "Retirar gatilhos: alimentos suspeitos, álcool e excesso de ultraprocessados (orientação)",
    ),
    item("1 · Remover", "Berberina", "berberina"),
    item("1 · Remover", "Óleo de orégano (carvacrol)", "oleo-de-oregano-carvacrol"),
    item("1 · Remover", "Alho (Allium sativum)", null),
    item("1 · Remover", "Cranberry", "cranberry"),

    item("2 · Recolocar", "Betaína HCl", null),
    item(
      "2 · Recolocar",
      "Pool de enzimas digestivas",
      null,
      "Enzimas citadas sem ficha própria na biblioteca — item marcado para sua revisão; dose a conferir e adaptar por você.",
    ),
    item("2 · Recolocar", "Gengibre", "gengibre"),
    item("2 · Recolocar", "Camomila", "camomila"),

    item("3 · Reinocular", "Lactobacillus acidophilus", "lactobacillus-acidophilus"),
    item("3 · Reinocular", "Bifidobacterium longum", "bifidobacterium-longum"),
    item("3 · Reinocular", "Saccharomyces boulardii", "saccharomyces-boulardii"),
    item("3 · Reinocular", "Psyllium", "psyllium"),
    item("3 · Reinocular", "Inulina", "inulina"),

    item("4 · Reparar", "Glutamina", "glutamina"),
    item("4 · Reparar", "Zinco carnosina", "zinco-carnosina"),
    item("4 · Reparar", "Vitamina A", "vitamina-a"),
    item("4 · Reparar", "Ômega 3", "omega-3"),
    item("4 · Reparar", "Colágeno hidrolisado", "colageno-hidrolisado"),

    item("5 · Reequilibrar", "Magnésio", "magnesio"),
    item("5 · Reequilibrar", "Vitamina D3", "vitamina-d3"),
    item("5 · Reequilibrar", "Ashwagandha", "ashwagandha"),
    item("5 · Reequilibrar", "L-Teanina", "l-teanina"),

    orientacao(
      "6 · Reavaliar",
      "Reavaliar sintomas, Bristol e marcadores intestinais antes de repetir ou encerrar",
    ),
  ],
  modo_uso:
    "Modelo 6R para você adaptar por paciente: as etapas caminham juntas, não como fila rígida. Doses, horários e tempos entram na sua conferência item a item — nada aqui é prescrição automática.",
  descricao: FONTE,
  contraindicacoes:
    "Revisar por você: antimicrobianos naturais e berberina pedem cautela com gestação, amamentação, anticoagulantes e medicamentos contínuos; betaína HCl não combina com úlcera/gastrite ativa nem inibidor de bomba de prótons sem avaliação; fibras pedem água e distância de medicamentos; probióticos pedem cautela em imunossupressão; vitamina A em dose alta é contraindicada na gestação.",
};

export const MODELO_DETOX_GABRIEL: DadosMeuProtocolo = {
  nome: NOME_MODELO_DETOX,
  tipo: "oral",
  objetivo:
    "Suporte à detoxificação em camadas: reduzir exposição, apoiar fase 1 e fase 2 da biotransformação e garantir eliminação (intestino, rim e suor).",
  duracao: "A definir por você, com reavaliação ao fim do ciclo",
  forma: "Oral",
  ativos: [
    orientacao(
      "1 · Reduzir exposição",
      "Mapear e reduzir fontes de exposição (alimentos, água, cosméticos, ambiente) — orientação",
    ),
    orientacao(
      "1 · Reduzir exposição",
      "Base da pirâmide: hidratação, sono, atividade física e comida de verdade (orientação)",
    ),

    item("2 · Fase 1 — biotransformação", "Vitamina C", "vitamina-c"),
    item("2 · Fase 1 — biotransformação", "Vitamina E", "vitamina-e"),
    item("2 · Fase 1 — biotransformação", "Selênio", "selenio"),
    item("2 · Fase 1 — biotransformação", "Zinco quelado", "zinco-quelado"),
    item("2 · Fase 1 — biotransformação", "Cúrcuma", "curcuma"),

    item("3 · Fase 2 — conjugação", "N-AcetilCisteína (NAC)", "n-acetilcisteina"),
    item("3 · Fase 2 — conjugação", "Glicina", null),
    item("3 · Fase 2 — conjugação", "Taurina", "taurina"),
    item("3 · Fase 2 — conjugação", "Metilfolato", "metilfolato"),
    item("3 · Fase 2 — conjugação", "Vitamina B12", "vitamina-b12"),
    item("3 · Fase 2 — conjugação", "Colina", "colina"),
    item("3 · Fase 2 — conjugação", "Silimarina", "silimarina"),
    item("3 · Fase 2 — conjugação", "Cardo mariano", "cardo-mariano"),

    item("4 · Eliminação", "Psyllium", "psyllium"),
    item("4 · Eliminação", "Inulina", "inulina"),
    item("4 · Eliminação", "Magnésio", "magnesio"),
    item("4 · Eliminação", "Alcachofra", "alcachofra"),
    orientacao(
      "4 · Eliminação",
      "Garantir trânsito intestinal diário e hidratação antes de intensificar o suporte",
    ),
  ],
  modo_uso:
    "Modelo para você adaptar por paciente: sem eliminação funcionando, não intensificar fase 1. Doses, horários e tempos entram na sua conferência item a item — nada aqui é prescrição automática.",
  descricao: FONTE,
  contraindicacoes:
    "Revisar por você: suporte detox pede cautela com gestação, amamentação, doença hepática/renal e medicamentos contínuos (interação com metabolismo hepático); fibras pedem água e distância de medicamentos; selênio e zinco pedem atenção ao excesso e ao equilíbrio entre minerais.",
};

export const MODELO_INFLAMACAO_GABRIEL: DadosMeuProtocolo = {
  nome: NOME_MODELO_INFLAMACAO,
  tipo: "oral",
  objetivo:
    "Modulação da inflamação: base alimentar e de hábitos, equilíbrio ômega 6 × ômega 3, suporte antioxidante e reavaliação por marcadores.",
  duracao: "A definir por você, com reavaliação ao fim do ciclo",
  forma: "Oral",
  ativos: [
    orientacao(
      "1 · Base",
      "Base da pirâmide: alimentação anti-inflamatória, sono, atividade física e emoções (orientação)",
    ),
    orientacao(
      "1 · Base",
      "Reduzir fontes de ômega 6 em excesso e ultraprocessados (orientação)",
    ),

    item("2 · Modulação", "Ômega 3", "omega-3"),
    item("2 · Modulação", "Curcumina", "curcumina"),
    item("2 · Modulação", "Quercetina", "quercetina"),
    item("2 · Modulação", "Resveratrol", "resveratrol"),
    item("2 · Modulação", "Gengibre", "gengibre"),

    item("3 · Suporte antioxidante", "Vitamina C", "vitamina-c"),
    item("3 · Suporte antioxidante", "Vitamina E", "vitamina-e"),
    item("3 · Suporte antioxidante", "Selênio", "selenio"),
    item("3 · Suporte antioxidante", "N-AcetilCisteína (NAC)", "n-acetilcisteina"),
    item("3 · Suporte antioxidante", "Vitamina D3", "vitamina-d3"),
    item("3 · Suporte antioxidante", "Magnésio", "magnesio"),

    orientacao(
      "4 · Reavaliar",
      "Reavaliar marcadores inflamatórios e sintomas antes de manter ou ajustar",
    ),
  ],
  modo_uso:
    "Modelo para você adaptar por paciente, depois da base e do intestino/detox na ordem da pirâmide. Doses, horários e tempos entram na sua conferência item a item — nada aqui é prescrição automática.",
  descricao: FONTE,
  contraindicacoes:
    "Revisar por você: ômega 3, curcumina, quercetina, resveratrol e gengibre pedem cautela com anticoagulantes/antiagregantes e antes de cirurgia; gestação e amamentação pedem avaliação item a item; selênio pede atenção ao excesso.",
};

export const MODELO_MITOCONDRIA_GABRIEL: DadosMeuProtocolo = {
  nome: NOME_MODELO_MITOCONDRIA,
  tipo: "oral",
  objetivo:
    "Suporte mitocondrial e de energia: sono, exercício e janela alimentar como base, com suporte nutricional à produção de energia e ao estresse oxidativo.",
  duracao: "A definir por você, com reavaliação ao fim do ciclo",
  forma: "Oral",
  ativos: [
    orientacao(
      "1 · Base",
      "Base da pirâmide: sono, atividade física progressiva, luz natural e janela alimentar (orientação)",
    ),

    item("2 · Produção de energia", "Coenzima Q10", "coenzima-q10"),
    item("2 · Produção de energia", "L-Carnitina", "l-carnitina"),
    item("2 · Produção de energia", "Ácido alfa lipóico", "acido-alfa-lipoico"),
    item("2 · Produção de energia", "Creatina", "creatina"),
    item("2 · Produção de energia", "D-Ribose", "d-ribose"),
    item("2 · Produção de energia", "Magnésio", "magnesio"),

    item("3 · Cofatores e antioxidante", "Riboflavina (B2)", "riboflavina"),
    item("3 · Cofatores e antioxidante", "Vitamina B3", "vitamina-b3"),
    item("3 · Cofatores e antioxidante", "Resveratrol", "resveratrol"),
    item("3 · Cofatores e antioxidante", "N-AcetilCisteína (NAC)", "n-acetilcisteina"),
    item("3 · Cofatores e antioxidante", "Ômega 3", "omega-3"),

    orientacao(
      "4 · Reavaliar",
      "Reavaliar energia, sono, tolerância ao exercício e marcadores antes de manter ou ajustar",
    ),
  ],
  modo_uso:
    "Modelo para você adaptar por paciente, na camada de inflamação/mitocôndria da pirâmide. Doses, horários e tempos entram na sua conferência item a item — nada aqui é prescrição automática.",
  descricao: FONTE,
  contraindicacoes:
    "Revisar por você: creatina e carnitina pedem cautela com doença renal; ácido alfa lipóico pode afetar glicemia e tireoide; resveratrol e ômega 3 pedem cautela com anticoagulantes; gestação e amamentação pedem avaliação item a item.",
};

export const MODELO_ADRENAL_GABRIEL: DadosMeuProtocolo = {
  nome: NOME_MODELO_ADRENAL,
  tipo: "oral",
  objetivo:
    "Equilíbrio do eixo adrenal e do ritmo circadiano na visão do curso: sono e ritmo primeiro, adaptógenos e nutrientes de suporte depois, tratando a causa.",
  duracao: "A definir por você, com reavaliação ao fim do ciclo",
  forma: "Oral",
  ativos: [
    orientacao(
      "1 · Ritmo e sono",
      "Regular ritmo circadiano: luz de manhã, telas à noite, horário de sono (orientação)",
    ),
    item("1 · Ritmo e sono", "Magnésio glicina", "magnesio-glicina"),
    item("1 · Ritmo e sono", "L-Teanina", "l-teanina"),
    item(
      "1 · Ritmo e sono",
      "Melatonina",
      "melatonina",
      "Uso e dose a conferir e adaptar por você; avaliar necessidade antes de incluir.",
    ),

    item("2 · Adaptógenos (visão do curso)", "Ashwagandha", "ashwagandha"),
    item("2 · Adaptógenos (visão do curso)", "Rhodiola rosea", "rhodiola-rosea"),
    item("2 · Adaptógenos (visão do curso)", "Maca peruana", "maca-peruana"),
    item(
      "2 · Adaptógenos (visão do curso)",
      "Deglicirrizinado de alcaçuz",
      "deglicirrizinado-de-alcacuz",
    ),

    item("3 · Nutrientes de suporte", "Vitamina C", "vitamina-c"),
    item("3 · Nutrientes de suporte", "Pantotenato de cálcio (B5)", "pantotenato-de-calcio"),
    item("3 · Nutrientes de suporte", "Magnésio", "magnesio"),
    item("3 · Nutrientes de suporte", "Fosfatidilserina", "fosfatidilserina"),

    orientacao(
      "4 · Reavaliar",
      "Reavaliar sono, energia ao longo do dia e, se indicado, cortisol/DHEA no espécime certo",
    ),
  ],
  modo_uso:
    "Modelo para você adaptar por paciente: primeiro ritmo e sono (base da pirâmide), depois o suporte. Doses, horários e tempos entram na sua conferência item a item — nada aqui é prescrição automática.",
  descricao: `${FONTE} O termo "fadiga adrenal" e o enquadramento deste modelo são visão do curso, tema controverso: entram rotulados para sua validação, nunca como diagnóstico ou fato do sistema.`,
  contraindicacoes:
    "Revisar por você: adaptógenos pedem cautela com gestação, amamentação, tireoide, pressão arterial e medicamentos contínuos (sedativos, antidepressivos, imunossupressores); alcaçuz, mesmo deglicirrizinado, pede cautela com pressão e potássio; melatonina pede avaliação de necessidade e interação.",
};

export const MODELOS_GABRIEL_CARVALHO: {
  nome: string;
  resumo: string;
  modelo: DadosMeuProtocolo;
}[] = [
  {
    nome: NOME_MODELO_6R,
    resumo:
      "Seis etapas simultâneas — remover, recolocar, reinocular, reparar, reequilibrar e reavaliar. Ativos com ficha entram ligados; itens sem ficha ficam marcados. Doses entram na sua conferência.",
    modelo: MODELO_6R_GABRIEL,
  },
  {
    nome: NOME_MODELO_DETOX,
    resumo:
      "Reduzir exposição, fase 1, fase 2 e eliminação. Ativos com ficha entram ligados; itens sem ficha ficam marcados. Doses entram na sua conferência.",
    modelo: MODELO_DETOX_GABRIEL,
  },
  {
    nome: NOME_MODELO_INFLAMACAO,
    resumo:
      "Base, modulação (ômega 3, curcumina e afins), suporte antioxidante e reavaliação. Ativos com ficha entram ligados; doses entram na sua conferência.",
    modelo: MODELO_INFLAMACAO_GABRIEL,
  },
  {
    nome: NOME_MODELO_MITOCONDRIA,
    resumo:
      "Base de sono/exercício, produção de energia, cofatores e reavaliação. Ativos com ficha entram ligados; doses entram na sua conferência.",
    modelo: MODELO_MITOCONDRIA_GABRIEL,
  },
  {
    nome: NOME_MODELO_ADRENAL,
    resumo:
      "Ritmo e sono, adaptógenos e nutrientes de suporte — termo e enquadramento rotulados como visão do curso, para sua validação. Doses entram na sua conferência.",
    modelo: MODELO_ADRENAL_GABRIEL,
  },
];

/** Cópia nova de um modelo, para salvar como Meu Protocolo dela. */
export function copiaModeloGabriel(modelo: DadosMeuProtocolo): DadosMeuProtocolo {
  return { ...modelo, ativos: modelo.ativos.map((a) => ({ ...a })) };
}
