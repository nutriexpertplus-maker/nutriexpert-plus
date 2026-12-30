import {
  limparRespostasAnamnese,
  respostaPreenchida,
  type PerguntaAnamnese,
  type RespostaAnamnese,
  type SecaoAnamnese,
} from "@/lib/anamnese";
import {
  SISTEMAS_MATRIZ,
  agruparAlteradosPorSistema,
} from "@/lib/matriz-sistemas";
import type { Marcador } from "@/lib/marcadores";

/**
 * Lote 2 do curso Gabriel de Carvalho (anamnese): Questionário de
 * Rastreamento Metabólico (QRM) pontuado por seção e questionários
 * dirigidos opcionais, em síntese própria.
 *
 * A apostila (módulo 1) apresenta o QRM como passo anterior à
 * consulta, com pontuação por seção e faixas de leitura do total,
 * mas não reproduz os itens do instrumento. Os itens abaixo são
 * redigidos em palavras próprias, por sistema corporal, mantendo a
 * lógica de pontuação: cada sintoma recebe 0–4 conforme frequência
 * e intensidade, a seção soma os itens e o total soma as seções.
 * As faixas do total e o destaque de seção (≥10 pontos ou 4 itens
 * marcados) seguem a referência do curso, rotuladas como tal —
 * quantificam queixas para a leitura da profissional, sem
 * diagnóstico automático e sem prescrição.
 *
 * As respostas moram no mesmo jsonb da anamnese completa
 * (`pacientes.anamnese.completa.respostas`), com ids prefixados
 * (`qrm_`, `dir_`), então dados antigos e as 78 perguntas seguem
 * intactos e o link público (7 dias, uso único, revisão antes de
 * aplicar) vale igual para estes blocos.
 */

export const ESCALA_QRM = [
  { valor: "0", rotulo: "Nunca ou raramente" },
  { valor: "1", rotulo: "Às vezes, leve" },
  { valor: "2", rotulo: "Às vezes, forte" },
  { valor: "3", rotulo: "Frequente, leve" },
  { valor: "4", rotulo: "Frequente, forte" },
] as const;

export type SecaoQrm = SecaoAnamnese & {
  /** Sistema da matriz funcional (lote 1) ao qual a seção se liga. */
  sistema: string;
};

const q = (id: string, rotulo: string): PerguntaAnamnese => ({
  id: `qrm_${id}`,
  rotulo,
  tipo: "pontuacao_qrm",
  origem: "gabriel_curso",
});

const secaoQrm = (
  id: string,
  titulo: string,
  sistema: string,
  itens: [string, string][],
): SecaoQrm => ({
  id: `qrm-${id}`,
  titulo,
  descricao: "Nos últimos meses, com que frequência e intensidade?",
  origem: "gabriel_curso",
  sistema,
  perguntas: itens.map(([itemId, rotulo]) => q(`${id}_${itemId}`, rotulo)),
});

export const SECOES_QRM: SecaoQrm[] = [
  secaoQrm("cabeca", "Cabeça", "comunicacao", [
    ["dor_cabeca", "Dor de cabeça"],
    ["tontura", "Tontura ou sensação de desmaio"],
    ["pressao_cabeca", "Sensação de pressão ou peso na cabeça"],
    ["enxaqueca", "Crises de enxaqueca"],
  ]),
  secaoQrm("olhos", "Olhos", "defesa-reparo", [
    ["coceira", "Olhos coçando, lacrimejando ou vermelhos"],
    ["inchaco_palpebras", "Pálpebras inchadas ou irritadas"],
    ["visao_embacada", "Visão embaçada ou turva"],
    ["sensibilidade_luz", "Incômodo com luz forte"],
  ]),
  secaoQrm("ouvidos", "Ouvidos", "defesa-reparo", [
    ["coceira", "Coceira nos ouvidos"],
    ["dor_infeccao", "Dor ou infecções de ouvido"],
    ["zumbido", "Zumbido ou sensação de ouvido tapado"],
    ["secrecao", "Secreção ou cera em excesso"],
  ]),
  secaoQrm("nariz", "Nariz", "defesa-reparo", [
    ["entupimento", "Nariz entupido"],
    ["sinusite", "Congestão ou dor nos seios da face"],
    ["espirros", "Crises de espirros"],
    ["muco", "Muco ou coriza em excesso"],
  ]),
  secaoQrm("boca_garganta", "Boca e garganta", "assimilacao", [
    ["pigarro", "Pigarro ou necessidade de limpar a garganta"],
    ["dor_garganta", "Dor de garganta, rouquidão ou perda da voz"],
    ["aftas", "Aftas ou feridas na boca"],
    ["lingua_saburrosa", "Língua esbranquiçada ou saburrosa"],
    ["gosto_metalico", "Gosto metálico ou alterado na boca"],
  ]),
  secaoQrm("pele", "Pele", "defesa-reparo", [
    ["acne", "Acne ou espinhas"],
    ["erupcoes", "Erupções, urticária ou vermelhidão na pele"],
    ["coceira", "Coceira na pele"],
    ["ressecamento", "Pele muito seca ou descamando"],
    ["suor_excessivo", "Suor excessivo"],
  ]),
  secaoQrm("coracao", "Coração e circulação", "transporte", [
    ["palpitacoes", "Palpitações ou coração acelerado"],
    ["batimento_irregular", "Batimento irregular ou falhando"],
    ["aperto_peito", "Dor ou aperto no peito"],
    ["inchaco_pernas", "Inchaço nas pernas ou tornozelos"],
  ]),
  secaoQrm("pulmoes", "Pulmões e respiração", "transporte", [
    ["falta_ar", "Falta de ar ou respiração curta"],
    ["chiado", "Chiado no peito"],
    ["tosse", "Tosse persistente"],
    ["congestao_peito", "Sensação de peito congestionado"],
  ]),
  secaoQrm("digestao", "Digestão e intestino", "assimilacao", [
    ["nausea", "Náusea ou vômito"],
    ["diarreia", "Fezes soltas ou diarreia"],
    ["prisao_ventre", "Intestino preso"],
    ["distensao", "Inchaço ou distensão abdominal"],
    ["gases", "Gases em excesso"],
    ["azia_refluxo", "Azia, queimação ou refluxo"],
    ["dor_estomago", "Dor ou desconforto no estômago"],
    ["eructacao", "Arrotos frequentes"],
  ]),
  secaoQrm("articulacoes_musculos", "Articulações e músculos", "estrutural", [
    ["dor_articular", "Dor nas articulações"],
    ["rigidez", "Rigidez ou limitação de movimento"],
    ["dor_muscular", "Dor muscular"],
    ["fraqueza", "Fraqueza ou cansaço muscular fácil"],
  ]),
  secaoQrm("peso", "Peso e apetite", "energia", [
    ["compulsao", "Compulsão ou vontade incontrolável de comer"],
    ["retencao", "Retenção de líquido ou inchaço no corpo"],
    ["dificuldade_perder", "Dificuldade para perder peso"],
    ["dificuldade_ganhar", "Dificuldade para ganhar ou manter peso"],
  ]),
  secaoQrm("energia", "Energia e disposição", "energia", [
    ["fadiga", "Cansaço ou fadiga ao longo do dia"],
    ["sonolencia", "Sonolência durante o dia"],
    ["agitacao", "Agitação ou hiperatividade"],
    ["inquietacao", "Inquietação, dificuldade de relaxar"],
  ]),
  secaoQrm("mente", "Mente e cognição", "mental-emocional", [
    ["memoria", "Memória fraca ou esquecimentos"],
    ["confusao", "Confusão mental ou mente nebulosa"],
    ["concentracao", "Dificuldade de concentração"],
    ["decisao", "Dificuldade para decidir ou organizar ideias"],
  ]),
  secaoQrm("emocoes", "Emoções", "mental-emocional", [
    ["oscilacao_humor", "Oscilações de humor"],
    ["ansiedade", "Ansiedade, medo ou nervosismo"],
    ["irritabilidade", "Irritabilidade ou impaciência"],
    ["tristeza", "Tristeza ou desânimo"],
  ]),
  secaoQrm("outros", "Outros sinais", "biotransformacao-eliminacao", [
    ["infeccoes_frequentes", "Infecções frequentes (garganta, urina, pele)"],
    ["miccao_frequente", "Vontade frequente ou urgente de urinar"],
    ["coceira_genital", "Coceira ou desconforto genital"],
    ["sede_fome", "Sede ou fome excessivas"],
    ["queda_cabelo", "Queda de cabelo ou unhas fracas"],
  ]),
];

export const TOTAL_ITENS_QRM = SECOES_QRM.reduce(
  (total, secao) => total + secao.perguntas.length,
  0,
);

export type PontuacaoSecaoQrm = {
  id: string;
  titulo: string;
  sistema: string;
  pontos: number;
  maximo: number;
  marcados: number;
  respondidos: number;
  totalItens: number;
  /** Referência do curso: ≥10 pontos na seção ou 4 itens marcados. */
  destaque: boolean;
};

export type PontuacaoQrm = {
  respondido: boolean;
  total: number;
  maximo: number;
  respondidos: number;
  totalItens: number;
  secoes: PontuacaoSecaoQrm[];
  /** Seções ordenadas da maior para a menor carga (só com pontos). */
  maiorCarga: PontuacaoSecaoQrm[];
  leituraTotal: string;
};

/**
 * Leitura do total pelas faixas de referência do curso (módulo 1),
 * em palavras próprias e sem fechar diagnóstico: a faixa quantifica
 * a carga de queixas; a interpretação é da profissional.
 */
export function leituraTotalQrm(total: number): string {
  if (total < 20) return "carga baixa de queixas (referência do curso: abaixo de 20)";
  if (total <= 30) return "carga moderada de queixas (referência do curso: 20 a 30)";
  if (total <= 40) return "carga alta de queixas (referência do curso: acima de 30)";
  if (total <= 100) return "carga muito alta de queixas (referência do curso: acima de 40)";
  return "carga extrema de queixas (referência do curso: acima de 100)";
}

function valorPontuacao(resposta: RespostaAnamnese | undefined): number | null {
  if (typeof resposta !== "string") return null;
  if (!/^[0-4]$/.test(resposta.trim())) return null;
  return Number(resposta.trim());
}

export function pontuarQrm(
  respostas: Record<string, RespostaAnamnese> | null | undefined,
): PontuacaoQrm {
  const dados = respostas ?? {};
  const secoes = SECOES_QRM.map((secao) => {
    let pontos = 0;
    let marcados = 0;
    let respondidos = 0;
    for (const pergunta of secao.perguntas) {
      const valor = valorPontuacao(dados[pergunta.id]);
      if (valor === null) continue;
      respondidos++;
      pontos += valor;
      if (valor > 0) marcados++;
    }
    return {
      id: secao.id,
      titulo: secao.titulo,
      sistema: secao.sistema,
      pontos,
      maximo: secao.perguntas.length * 4,
      marcados,
      respondidos,
      totalItens: secao.perguntas.length,
      destaque: pontos >= 10 || marcados >= 4,
    };
  });
  const total = secoes.reduce((soma, secao) => soma + secao.pontos, 0);
  const respondidos = secoes.reduce((soma, secao) => soma + secao.respondidos, 0);
  return {
    respondido: respondidos > 0,
    total,
    maximo: TOTAL_ITENS_QRM * 4,
    respondidos,
    totalItens: TOTAL_ITENS_QRM,
    secoes,
    maiorCarga: secoes
      .filter((secao) => secao.pontos > 0)
      .sort((a, b) => b.pontos - a.pontos || b.marcados - a.marcados),
    leituraTotal: leituraTotalQrm(total),
  };
}

// ---------------------------------------------------------------------
// Questionários dirigidos opcionais: aplicados conforme a queixa,
// nunca obrigatórios. Pontuação descritiva (soma/contagem e itens
// em destaque), sem corte clínico inventado e sem diagnóstico.
// ---------------------------------------------------------------------

export type QuestionarioDirigido = SecaoAnamnese & {
  sistema: string;
  /** Como a pontuação é lida, em uma frase, para a tela. */
  leitura: string;
};

const d = (
  questionario: string,
  id: string,
  rotulo: string,
  tipo: PerguntaAnamnese["tipo"] = "pontuacao_qrm",
  opcoes?: string[],
): PerguntaAnamnese => ({
  id: `dir_${questionario}_${id}`,
  rotulo,
  tipo,
  opcoes,
  origem: "gabriel_curso",
});

export const TIPOS_BRISTOL = [
  "Tipo 1 — bolinhas duras e separadas, difíceis de eliminar",
  "Tipo 2 — formato de salsicha, mas irregular e duro",
  "Tipo 3 — formato de salsicha com rachaduras na superfície",
  "Tipo 4 — formato de salsicha ou cobra, liso e macio",
  "Tipo 5 — pedaços macios com bordas bem definidas",
  "Tipo 6 — pedaços fofos, bordas irregulares, pastoso",
  "Tipo 7 — totalmente líquido, sem pedaços sólidos",
] as const;

export const QUESTIONARIOS_DIRIGIDOS: QuestionarioDirigido[] = [
  {
    id: "dir-sono",
    titulo: "Sono",
    descricao: "Qualidade e ritmo do sono nas últimas semanas. Opcional, conforme a queixa.",
    origem: "gabriel_curso",
    sistema: "energia",
    leitura: "Soma de 0 a 32; itens marcados 3 ou 4 merecem conversa na consulta.",
    perguntas: [
      d("sono", "demora_pegar", "Demora para pegar no sono"),
      d("sono", "acorda_noite", "Acorda durante a noite e custa a voltar a dormir"),
      d("sono", "acorda_cedo", "Acorda muito cedo, antes do necessário"),
      d("sono", "ronco_pausas", "Ronco forte ou pausas na respiração dormindo"),
      d("sono", "acorda_cansado", "Acorda cansada(o), como se não tivesse descansado"),
      d("sono", "sonolencia_dia", "Sonolência ou cochilos durante o dia"),
      d("sono", "estimulantes_noite", "Cafeína, telas ou exercício intenso à noite atrapalham o sono"),
      d("sono", "horario_irregular", "Horários de dormir e acordar muito irregulares"),
    ],
  },
  {
    id: "dir-fungica",
    titulo: "Sinais de síndrome fúngica",
    descricao: "Sinais que podem acompanhar desequilíbrio fúngico. Opcional; não fecha diagnóstico.",
    origem: "gabriel_curso",
    sistema: "defesa-reparo",
    leitura: "Contagem de sinais presentes; a leitura conjunta é da profissional.",
    perguntas: [
      d("fungica", "candidiase_recorrente", "Candidíase ou corrimento com coceira recorrente", "sim_nao"),
      d("fungica", "micose", "Micose em unhas, pés ou dobras da pele", "sim_nao"),
      d("fungica", "caspa_coceira", "Caspa ou coceira persistente no couro cabeludo", "sim_nao"),
      d("fungica", "vontade_doce", "Vontade intensa de doces e carboidratos", "sim_nao"),
      d("fungica", "inchaco_carboidrato", "Inchaço abdominal após massas, pães ou doces", "sim_nao"),
      d("fungica", "antibiotico_repetido", "Uso repetido ou prolongado de antibiótico", "sim_nao"),
      d("fungica", "corticoide", "Uso de corticoide (oral, inalatório ou tópico frequente)", "sim_nao"),
      d("fungica", "lingua_saburrosa", "Língua esbranquiçada com frequência", "sim_nao"),
      d("fungica", "infeccao_urinaria", "Infecção urinária recorrente", "sim_nao"),
      d("fungica", "coceira_ouvido_pele", "Coceira recorrente em ouvidos ou pele", "sim_nao"),
    ],
  },
  {
    id: "dir-permeabilidade",
    titulo: "Sinais de hiperpermeabilidade intestinal",
    descricao: "Sinais digestivos e reativos ligados à barreira intestinal. Opcional.",
    origem: "gabriel_curso",
    sistema: "assimilacao",
    leitura: "Soma de 0 a 32; itens marcados 3 ou 4 merecem conversa na consulta.",
    perguntas: [
      d("permeabilidade", "distensao_refeicao", "Distensão ou gases logo após as refeições"),
      d("permeabilidade", "fezes_soltas", "Fezes soltas ou urgência para evacuar"),
      d("permeabilidade", "sensibilidade_alimentos", "Reação a vários alimentos (desconforto, pele, dor de cabeça)"),
      d("permeabilidade", "dor_abdominal", "Dor ou cólica abdominal recorrente"),
      d("permeabilidade", "refluxo", "Refluxo, azia ou má digestão frequente"),
      d("permeabilidade", "pele_reativa", "Pele reativa: acne, eczema ou urticária recorrentes"),
      d("permeabilidade", "cansaco_pos_refeicao", "Cansaço ou sonolência depois de comer"),
      d("permeabilidade", "dor_articular", "Dores articulares sem causa clara"),
    ],
  },
  {
    id: "dir-toxinas",
    titulo: "Exposição a toxinas e sinais de detoxificação lenta",
    descricao:
      "Sinais e exposições do dia a dia (módulo 2, em palavras próprias). Opcional.",
    origem: "gabriel_curso",
    sistema: "biotransformacao-eliminacao",
    leitura:
      "Contagem de sinais e de exposições; no curso, vários sinais juntos sugerem investigar a detoxificação.",
    perguntas: [
      d("toxinas", "sinal_cafe_sono", "Café à tarde tira o sono", "sim_nao"),
      d("toxinas", "sinal_acorda_inchado", "Acorda inchada(o)", "sim_nao"),
      d("toxinas", "sinal_cheiros", "Passa mal com cheiros de tinta, gasolina ou produtos de limpeza", "sim_nao"),
      d("toxinas", "sinal_dor_cabeca_fadiga", "Dor de cabeça junto com fadiga", "sim_nao"),
      d("toxinas", "sinal_gosto_metalico", "Gosto metálico na boca", "sim_nao"),
      d("toxinas", "sinal_efeito_medicamento", "Medicamento em dose comum causa efeito forte, a ponto de precisar reduzir", "sim_nao"),
      d("toxinas", "exp_trabalho_quimico", "Trabalho ou hobby com químicos, solventes, tintas ou poeiras", "sim_nao"),
      d("toxinas", "exp_agrotoxico", "Contato com agrotóxicos ou alimentos sem lavar bem", "sim_nao"),
      d("toxinas", "exp_peixe_grande", "Peixes grandes/predadores com frequência (atum, cação etc.)", "sim_nao"),
      d("toxinas", "exp_mofo", "Mofo visível em casa ou no trabalho", "sim_nao"),
      d("toxinas", "exp_cosmeticos_limpeza", "Muitos cosméticos, perfumes e produtos de limpeza fortes no dia a dia", "sim_nao"),
      d("toxinas", "exp_plastico_quente", "Comida quente ou bebida em plástico com frequência", "sim_nao"),
    ],
  },
  {
    id: "dir-bristol",
    titulo: "Escala de Bristol e hábito intestinal",
    descricao: "Formato habitual das fezes e ritmo de evacuação. Opcional.",
    origem: "gabriel_curso",
    sistema: "assimilacao",
    leitura: "O tipo 4 é a referência de fezes bem formadas; tipos 1–2 indicam ressecamento e 5–7, fezes soltas.",
    perguntas: [
      d("bristol", "tipo", "Qual tipo melhor descreve suas fezes na maioria dos dias?", "escolha_unica", [...TIPOS_BRISTOL]),
      d("bristol", "frequencia", "Quantas vezes evacua, em geral?", "escolha_unica", [
        "Menos de 3 vezes por semana",
        "Dia sim, dia não",
        "1 vez por dia",
        "2 a 3 vezes por dia",
        "Mais de 3 vezes por dia",
      ]),
      d("bristol", "esforco", "Precisa fazer esforço ou sente evacuação incompleta?", "escolha_unica", [
        "Não, evacua com facilidade",
        "Às vezes",
        "Quase sempre",
      ]),
    ],
  },
];

export type PontuacaoDirigido = {
  id: string;
  titulo: string;
  sistema: string;
  respondido: boolean;
  respondidos: number;
  totalItens: number;
  /** Soma (0–4) ou contagem de "Sim", conforme o questionário. */
  pontos: number;
  maximo: number;
  /** Rótulos dos itens em destaque (3–4 na escala, ou "Sim"). */
  destaques: string[];
  leitura: string;
  /** Só Bristol: tipo escolhido (1–7) e leitura curta. */
  bristol?: { tipo: number; leitura: string };
  /** Só toxinas: sinais e exposições separados. */
  toxinas?: { sinais: number; sinaisTotal: number; exposicoes: number; exposicoesTotal: number };
};

export function leituraBristol(tipo: number): string {
  if (tipo <= 2) return "fezes ressecadas, trânsito lento";
  if (tipo === 3) return "fezes formadas, levemente ressecadas";
  if (tipo === 4) return "fezes bem formadas (referência da escala)";
  if (tipo === 5) return "fezes macias, trânsito acelerado";
  return "fezes soltas a líquidas";
}

export function pontuarDirigidos(
  respostas: Record<string, RespostaAnamnese> | null | undefined,
): PontuacaoDirigido[] {
  const dados = respostas ?? {};
  return QUESTIONARIOS_DIRIGIDOS.map((questionario) => {
    let pontos = 0;
    let maximo = 0;
    let respondidos = 0;
    const destaques: string[] = [];
    for (const pergunta of questionario.perguntas) {
      const resposta = dados[pergunta.id];
      if (!respostaPreenchida(resposta)) continue;
      respondidos++;
      if (pergunta.tipo === "pontuacao_qrm") {
        maximo += 4;
        const valor = valorPontuacao(resposta) ?? 0;
        pontos += valor;
        if (valor >= 3) destaques.push(pergunta.rotulo);
      } else if (pergunta.tipo === "sim_nao") {
        maximo += 1;
        if (resposta === "Sim") {
          pontos += 1;
          destaques.push(pergunta.rotulo);
        }
      }
    }
    const resultado: PontuacaoDirigido = {
      id: questionario.id,
      titulo: questionario.titulo,
      sistema: questionario.sistema,
      respondido: respondidos > 0,
      respondidos,
      totalItens: questionario.perguntas.length,
      pontos,
      maximo,
      destaques,
      leitura: questionario.leitura,
    };
    if (questionario.id === "dir-bristol") {
      const escolha = dados["dir_bristol_tipo"];
      const tipo = typeof escolha === "string" ? Number(escolha.match(/^Tipo (\d)/)?.[1]) : NaN;
      if (tipo >= 1 && tipo <= 7) {
        resultado.bristol = { tipo, leitura: leituraBristol(tipo) };
      }
    }
    if (questionario.id === "dir-toxinas") {
      const sinais = questionario.perguntas.filter((p) => p.id.includes("_sinal_"));
      const exposicoes = questionario.perguntas.filter((p) => p.id.includes("_exp_"));
      resultado.toxinas = {
        sinais: sinais.filter((p) => dados[p.id] === "Sim").length,
        sinaisTotal: sinais.length,
        exposicoes: exposicoes.filter((p) => dados[p.id] === "Sim").length,
        exposicoesTotal: exposicoes.length,
      };
    }
    return resultado;
  });
}

/** Todas as seções pontuadas/dirigidas, para validação e revisão. */
export const SECOES_QUESTIONARIOS: SecaoAnamnese[] = [
  ...SECOES_QRM,
  ...QUESTIONARIOS_DIRIGIDOS,
];

const PERGUNTAS_QUESTIONARIOS = new Map<string, PerguntaAnamnese>(
  SECOES_QUESTIONARIOS.flatMap((secao) =>
    secao.perguntas.map((pergunta) => [pergunta.id, pergunta] as const),
  ),
);

/**
 * Limpa as respostas guardadas mantendo as 78 da anamnese e os
 * blocos pontuados/dirigidos válidos; o resto é descartado, como
 * já acontecia com ids desconhecidos.
 */
export function limparRespostasQuestionario(
  respostas: Record<string, RespostaAnamnese>,
): Record<string, RespostaAnamnese> {
  const limpas = limparRespostasAnamnese(respostas);
  for (const [id, resposta] of Object.entries(respostas)) {
    const pergunta = PERGUNTAS_QUESTIONARIOS.get(id);
    if (!pergunta || typeof resposta !== "string") continue;
    const texto = resposta.trim();
    if (!texto) continue;
    if (pergunta.tipo === "pontuacao_qrm") {
      if (/^[0-4]$/.test(texto)) limpas[id] = texto;
    } else if (pergunta.tipo === "sim_nao") {
      if (texto === "Sim" || texto === "Não") limpas[id] = texto;
    } else if (pergunta.tipo === "escolha_unica") {
      if ((pergunta.opcoes ?? []).includes(texto)) limpas[id] = texto;
    }
  }
  return limpas;
}

/** Rótulo legível de uma resposta pontuada, para a revisão do link. */
export function textoRespostaQuestionario(
  pergunta: PerguntaAnamnese,
  resposta: RespostaAnamnese | undefined,
): string {
  if (pergunta.tipo === "pontuacao_qrm") {
    const valor = valorPontuacao(resposta);
    if (valor === null) return "";
    return `${valor} — ${ESCALA_QRM[valor].rotulo}`;
  }
  return typeof resposta === "string" ? resposta.trim() : "";
}

/**
 * Correlação queixa × marcador alterado para o relatório: cruza as
 * seções do QRM com maior carga (destaque do curso ou as três
 * maiores) com os marcadores alterados do mesmo sistema funcional.
 * Texto limpo, sem fonte e sem despejar anamnese — seguro para o
 * PDF baixado. Sem QRM respondido ou sem cruzamento, volta vazio.
 */
export function linhasCorrelacaoQrm<T extends { marcador: Marcador }>(
  respostas: Record<string, RespostaAnamnese> | null | undefined,
  alterados: T[],
): string[] {
  const qrm = pontuarQrm(respostas);
  if (!qrm.respondido || !alterados.length) return [];
  const secoesRelevantes = qrm.maiorCarga.filter(
    (secao, indice) => secao.destaque || indice < 3,
  );
  const grupos = agruparAlteradosPorSistema(alterados);
  const linhas: string[] = [];
  for (const sistema of SISTEMAS_MATRIZ) {
    const secoes = secoesRelevantes.filter((secao) => secao.sistema === sistema.id);
    const grupo = grupos.find((g) => g.sistema.id === sistema.id);
    if (!secoes.length || !grupo) continue;
    const queixas = secoes
      .map((secao) => `${secao.titulo.toLowerCase()} (${secao.pontos} pontos)`)
      .join(", ");
    const nomes = grupo.itens.map((item) => item.marcador.nome).join(", ");
    linhas.push(
      `- **${sistema.titulo}:** queixas mais pontuadas em ${queixas} e marcadores alterados no mesmo sistema — ${nomes} —, para acompanhar em conjunto.`,
    );
  }
  return linhas;
}

export type LinhaFotoFuncional = {
  sistemaId: string;
  titulo: string;
  descricao: string;
  /** Carga do QRM no sistema (soma das seções ligadas). */
  qrmPontos: number;
  qrmSecoes: { titulo: string; pontos: number; destaque: boolean }[];
  /** Questionários dirigidos respondidos ligados ao sistema. */
  dirigidos: { titulo: string; resumo: string }[];
  /** Marcadores alterados da coleta mais recente no sistema. */
  alterados: string[];
};

/**
 * Foto funcional da paciente: por sistema da matriz, junta a carga
 * de queixas do QRM, os questionários dirigidos respondidos e os
 * marcadores alterados já lançados. Só organiza o que existe —
 * sem diagnóstico e sem prescrição.
 */
export function montarFotoFuncional<T extends { marcador: Marcador }>(
  respostas: Record<string, RespostaAnamnese> | null | undefined,
  alterados: T[],
): LinhaFotoFuncional[] {
  const qrm = pontuarQrm(respostas);
  const dirigidos = pontuarDirigidos(respostas).filter((d) => d.respondido);
  const grupos = agruparAlteradosPorSistema(alterados);
  return SISTEMAS_MATRIZ.map((sistema) => {
    const secoes = qrm.secoes.filter(
      (secao) => secao.sistema === sistema.id && secao.respondidos > 0,
    );
    return {
      sistemaId: sistema.id,
      titulo: sistema.titulo,
      descricao: sistema.descricao,
      qrmPontos: secoes.reduce((soma, secao) => soma + secao.pontos, 0),
      qrmSecoes: secoes.map((secao) => ({
        titulo: secao.titulo,
        pontos: secao.pontos,
        destaque: secao.destaque,
      })),
      dirigidos: dirigidos
        .filter((d) => d.sistema === sistema.id)
        .map((d) => ({
          titulo: d.titulo,
          resumo: d.bristol
            ? `Bristol tipo ${d.bristol.tipo} — ${d.bristol.leitura}`
            : d.toxinas
              ? `${d.toxinas.sinais}/${d.toxinas.sinaisTotal} sinais e ${d.toxinas.exposicoes}/${d.toxinas.exposicoesTotal} exposições`
              : `${d.pontos} de ${d.maximo} pontos`,
        })),
      alterados:
        grupos
          .find((g) => g.sistema.id === sistema.id)
          ?.itens.map((item) => item.marcador.nome) ?? [],
    };
  });
}
