/**
 * Quartis direcionais e razões calculadas — decisão da proprietária
 * (17/12/2026): "constrói direção dos quartis e razões com suas
 * sugestões, eu reviso depois".
 *
 * Regras de honestidade:
 * - a direção de cada marcador é SUGESTÃO aguardando revisão dela,
 *   marcada nos dados (data/marcadores.json) e editável sem migração;
 * - quartil é leitura posicional dentro da faixa-base (laboratorial
 *   quando definida; senão a referência impressa, a confirmar) —
 *   direção NÃO vira faixa funcional inventada;
 * - onde ela já definiu faixa funcional (Vitamina D 50–70), a faixa
 *   continua mandando e a direção é só leitura complementar;
 * - hormônio que depende da fase do ciclo não recebe direção
 *   forçada: com DUM/menopausa da análise, a leitura cita a fase;
 *   sem contexto, diz honestamente que depende da fase;
 * - razão calculada só aparece quando os dois marcadores estão na
 *   mesma coleta, mostra os valores de origem e não inventa meta
 *   ("meta a definir por você" até ela decidir com fonte).
 */

export type DirecaoQuartil =
  | "superior"
  | "inferior"
  | "meio"
  | "depende_contexto"
  | "nao_usar";

export const ROTULO_DIRECAO: Record<DirecaoQuartil, string> = {
  superior: "olhar o quartil superior",
  inferior: "olhar o quartil inferior",
  meio: "olhar o meio da faixa",
  depende_contexto: "depende da fase do ciclo / contexto",
  nao_usar: "sem quartil (qualitativo)",
};

export type MarcadorDirecao = {
  id: string;
  nome: string;
  direcao_quartil?: DirecaoQuartil;
  faixa_funcional?: { min: number; max: number; unidade: string } | null;
  faixa_governante?: {
    min: number | null; max: number | null; unidade: string;
    estado: "decidida" | "provisoria"; rotulo: string; texto_original: string;
  } | null;
};

/** Contexto mínimo do ciclo para a leitura direcional (ver lib/ciclo). */
export type ContextoCicloLeitura = {
  situacao: "dum" | "menopausa" | "nao_aplica";
  dia_ciclo: number | null;
  fase: string | null;
} | null;

const ROTULO_FASE: Record<string, string> = {
  menstrual: "menstrual",
  folicular: "folicular",
  ovulatoria: "ovulatória",
  lutea: "lútea",
};

/**
 * Frase de leitura direcional de um valor já posicionado num quartil
 * (1–4) da faixa-base. Retorna null quando não há quartil nem
 * direção aplicável (qualitativo / valor fora da faixa-base).
 */
export function leituraDirecional(
  marcador: MarcadorDirecao,
  quartil: number | null,
  contextoCiclo?: ContextoCicloLeitura,
): string | null {
  const direcao = marcador.direcao_quartil;
  if (!direcao || direcao === "nao_usar") return null;
  if (quartil === null) {
    // Referência em limite (ex.: LDL < 100) ou valor fora da
    // faixa-base: não há posição de quartil para inventar, mas a
    // direção sugerida continua visível para a revisão dela.
    return `Sem quartil nesta leitura (a referência é um limite ou o valor está fora da faixa-base); direção sugerida para ${marcador.nome}: ${ROTULO_DIRECAO[direcao]} (aguardando a sua revisão). É leitura de posição, não faixa funcional.`;
  }

  const base = `Valor no ${quartil}º quartil da faixa-base`;
  const sugestao = "direção sugerida, aguardando a sua revisão";

  if (direcao === "depende_contexto") {
    if (contextoCiclo?.situacao === "menopausa") {
      return `${base}. Para ${marcador.nome} a direção depende do contexto; nesta análise foi marcada menopausa, então a leitura é sem fase do ciclo e sem direção forçada (${sugestao}).`;
    }
    if (contextoCiclo?.situacao === "nao_aplica") {
      return `${base}. Para ${marcador.nome} a direção depende do contexto; nesta análise o ciclo foi marcado como “não se aplica”, então a leitura é sem fase e sem direção forçada (${sugestao}).`;
    }
    if (contextoCiclo?.situacao === "dum" && contextoCiclo.fase) {
      const fase = ROTULO_FASE[contextoCiclo.fase] ?? contextoCiclo.fase;
      return `${base}. Para ${marcador.nome} a direção depende da fase do ciclo — coleta no dia ${contextoCiclo.dia_ciclo}, fase ${fase}: leia o quartil junto da fase, sem direção única forçada (${sugestao}).`;
    }
    if (contextoCiclo?.situacao === "dum" && contextoCiclo.dia_ciclo) {
      return `${base}. Para ${marcador.nome} a direção depende da fase do ciclo — coleta no dia ${contextoCiclo.dia_ciclo}, acima dos 28 dias do ciclo médio, sem fase atribuída: leitura sem direção forçada (${sugestao}).`;
    }
    return `${base}. Para ${marcador.nome} a direção depende da fase do ciclo/contexto — sem DUM ou menopausa registrados nesta leitura, nenhuma direção é forçada (${sugestao}).`;
  }

  const olhar =
    direcao === "superior"
      ? "para este marcador você olha o quartil superior"
      : direcao === "inferior"
        ? "para este marcador você olha o quartil inferior"
        : "para este marcador você olha o meio da faixa";
  const faixaManda = marcador.faixa_governante
    ? marcador.faixa_governante.estado === "decidida"
      ? ` A faixa funcional que você definiu (${marcador.faixa_governante.texto_original}) continua mandando; o quartil é só leitura de posição.`
      : ` A faixa ${marcador.faixa_governante.texto_original} governa como ${marcador.faixa_governante.rotulo}; o quartil é só leitura de posição.`
    : " É leitura de posição, não faixa funcional.";
  return `${base}; ${olhar} (${sugestao}).${faixaManda}`;
}

/** Selo curto da direção, para ficha do marcador e listas. */
export function seloDirecao(marcador: MarcadorDirecao): string | null {
  const direcao = marcador.direcao_quartil;
  if (!direcao || direcao === "nao_usar") return null;
  return `Quartil: ${ROTULO_DIRECAO[direcao]} (sugestão, revisar)`;
}

export type DefinicaoRazao = {
  id: string;
  nome: string;
  numeradorId: string;
  denominadorId: string;
  numeradorNome: string;
  denominadorNome: string;
  /** O que a razão ajuda a olhar, em síntese própria, sem meta. */
  leitura: string;
};

/**
 * Razões da primeira leva (sugestão aprovada): só as que usam
 * marcadores que já lançamos. Segmentados são os neutrófilos do
 * hemograma lançado em %.
 */
export const RAZOES: DefinicaoRazao[] = [
  {
    id: "tg-hdl",
    nome: "Razão triglicerídeos/HDL",
    numeradorId: "triglicerideos",
    denominadorId: "hdl-colesterol",
    numeradorNome: "Triglicerídeos",
    denominadorNome: "HDL-colesterol",
    leitura:
      "Ajuda a olhar o perfil lipídico além dos valores isolados (resistência insulínica e partículas aterogênicas entram na avaliação clínica).",
  },
  {
    id: "neutrofilo-linfocito",
    nome: "Razão neutrófilo/linfócito",
    numeradorId: "segmentados",
    denominadorId: "linfocitos",
    numeradorNome: "Segmentados (neutrófilos)",
    denominadorNome: "Linfócitos",
    leitura:
      "Ajuda a olhar o equilíbrio inflamatório do leucograma além dos percentuais isolados.",
  },
  {
    id: "tgo-tgp",
    nome: "Razão TGO/TGP",
    numeradorId: "tgo-ast",
    denominadorId: "tgp-alt",
    numeradorNome: "TGO (AST)",
    denominadorNome: "TGP (ALT)",
    leitura:
      "Ajuda a olhar o padrão das enzimas hepáticas além dos valores isolados.",
  },
];

export type RazaoCalculada = {
  definicao: DefinicaoRazao;
  valor: number;
  numeradorValor: number;
  numeradorUnidade: string;
  denominadorValor: number;
  denominadorUnidade: string;
  /** Texto completo, com origem e meta honesta. */
  texto: string;
};

function formatar(numero: number): string {
  return numero.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

export type ResultadoParaRazao = {
  marcador_id: string;
  valor: number | null;
  unidade?: string | null;
};

/**
 * Calcula as razões cujos dois marcadores estão lançados na mesma
 * coleta com valor numérico. Divisão por zero (ou denominador
 * negativo) não gera razão — nada de número inventado.
 */
export function calcularRazoes(
  resultados: ResultadoParaRazao[],
  unidadePadrao: (marcadorId: string) => string,
): RazaoCalculada[] {
  const porId = new Map(resultados.map((r) => [r.marcador_id, r]));
  const razoes: RazaoCalculada[] = [];
  for (const definicao of RAZOES) {
    const numerador = porId.get(definicao.numeradorId);
    const denominador = porId.get(definicao.denominadorId);
    if (
      !numerador ||
      !denominador ||
      numerador.valor === null ||
      denominador.valor === null ||
      !Number.isFinite(numerador.valor) ||
      !Number.isFinite(denominador.valor) ||
      denominador.valor <= 0 ||
      numerador.valor < 0
    ) {
      continue;
    }
    const valor = numerador.valor / denominador.valor;
    const numeradorUnidade =
      numerador.unidade || unidadePadrao(definicao.numeradorId);
    const denominadorUnidade =
      denominador.unidade || unidadePadrao(definicao.denominadorId);
    razoes.push({
      definicao,
      valor,
      numeradorValor: numerador.valor,
      numeradorUnidade,
      denominadorValor: denominador.valor,
      denominadorUnidade,
      texto:
        `${definicao.nome}: ${formatar(valor)} ` +
        `(${definicao.numeradorNome} ${formatar(numerador.valor)} ${numeradorUnidade} ÷ ` +
        `${definicao.denominadorNome} ${formatar(denominador.valor)} ${denominadorUnidade}, mesma coleta). ` +
        `${definicao.leitura} Meta a definir por você, com fonte — nenhuma meta é inventada.`,
    });
  }
  return razoes;
}
