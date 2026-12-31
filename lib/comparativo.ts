import type { Analise, Paciente, ResultadoAnalise } from "@/lib/fase-b";
import { buscarMarcador, faixaGovernantePara, lerValor, textoFaixaGovernante, type Marcador } from "@/lib/marcadores";
import { calcularRazoes, ROTULO_DIRECAO, type DirecaoQuartil } from "@/lib/quartis";
import {
  contextoCicloDaAnalise,
  ehHormonioFeminino,
  ehSexoMasculino,
  FASES_CICLO,
  type ContextoCicloAnalise,
} from "@/lib/ciclo";
import { normalizar } from "@/lib/texto";

/**
 * Comparativo de verdade entre coletas — Fase 1 do relatório
 * comparativo, aprovada pela proprietária em 23/12/2026 a partir da
 * proposta em proactivity/nutriexpert-relatorio-comparativo.
 *
 * Regras de honestidade:
 * - comparar é traduzir a variação pela direção desejável já
 *   cadastrada (sugestão aguardando revisão dela), nunca diagnosticar;
 * - "estável" usa tolerância declarada (TOLERANCIA_ESTAVEL_PCT) para
 *   ruído de laboratório não virar alerta — regra geral inicial, ela
 *   pode pedir ajuste por marcador depois;
 * - qualitativo, direção "não usar" e hormônio que depende da fase
 *   não recebem julgamento inventado: a variação aparece sem
 *   melhorou/piorou;
 * - faixa funcional só onde ela definiu (Vitamina D 50–70); nos
 *   demais, a referência impressa aparece rotulada "a confirmar";
 * - salto grande, laboratório/unidade diferentes e fases do ciclo
 *   diferentes geram alerta de comparabilidade, sem concluir causa;
 * - razão calculada evolui por data sem meta inventada.
 */

/** Variação percentual até aqui é lida como estável (regra inicial). */
export const TOLERANCIA_ESTAVEL_PCT = 5;
/** Salto percentual entre coletas vizinhas que pede conferência. */
export const SALTO_CONFERENCIA_PCT = 50;

export type LeituraVariacao = "melhorou" | "piorou" | "estavel" | "sem_julgamento";

export const ROTULO_LEITURA: Record<LeituraVariacao, string> = {
  melhorou: "melhorou",
  piorou: "piorou",
  estavel: "estável",
  sem_julgamento: "sem julgamento automático",
};

export type ColetaComparativo = {
  analiseId: string;
  data: string;
  laboratorio: string | null;
  ciclo: ContextoCicloAnalise | null;
  /** Ex.: "dia 20 · fase lútea", "menopausa", "sem DUM registrada". */
  rotuloCiclo: string | null;
};

export type PontoComparativo = {
  analiseId: string;
  data: string;
  valor: number | null;
  valorTexto: string | null;
  unidade: string;
  quartil: number | null;
  /** Posição curta: "2º quartil", "fora da faixa funcional" etc. */
  posicao: string | null;
  foraDaFaixa: boolean;
  quartilIndesejado: boolean;
};

export type VariacaoComparativo = {
  deAnaliseId: string;
  paraAnaliseId: string;
  deData: string;
  paraData: string;
  absoluta: number;
  percentual: number | null;
  leitura: LeituraVariacao;
  texto: string;
};

export type LinhaComparativoCompleta = {
  marcadorId: string;
  nome: string;
  grupo: string;
  unidade: string;
  direcao: DirecaoQuartil | undefined;
  referenciaTexto: string;
  hormonioFeminino: boolean;
  pontos: PontoComparativo[];
  /** Variações entre coletas vizinhas com valor numérico. */
  variacoes: VariacaoComparativo[];
  /** Primeira → última coleta numérica. */
  variacaoTotal: VariacaoComparativo | null;
  alertas: string[];
};

export type RazaoEvolutiva = {
  id: string;
  nome: string;
  leitura: string;
  pontos: { analiseId: string; data: string; valor: number; textoOrigem: string }[];
  variacaoTotal: { absoluta: number; percentual: number | null } | null;
};

export type ComparativoCompleto = {
  coletas: ColetaComparativo[];
  grupos: { grupo: string; linhas: LinhaComparativoCompleta[] }[];
  razoes: RazaoEvolutiva[];
  /** Alertas prioritários: piorou + fora de faixa/quartil indesejado. */
  alertasPrioritarios: { marcadorId: string; nome: string; texto: string }[];
  criterioAlertas: string;
};

const ORDEM_GRUPOS = [
  "Hemograma — série vermelha",
  "Hemograma — série branca",
  "Plaquetas e coagulação",
  "Ferro / anemia",
  "Cardiovascular / lipídios",
  "Perfil metabólico / glicêmico",
  "Hepático",
  "Proteínas",
  "Renal",
  "Eletrólitos e minerais",
  "Vitaminas",
  "Tireoide",
  "Hormônios",
  "Intestino / fungos / imunidade",
];

function formatar(numero: number): string {
  return numero.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

function formatarAssinado(numero: number): string {
  return `${numero > 0 ? "+" : ""}${formatar(numero)}`;
}

function rotuloCicloColeta(ciclo: ContextoCicloAnalise | null): string | null {
  if (!ciclo) return null;
  if (ciclo.situacao === "menopausa") return "menopausa";
  if (ciclo.situacao === "nao_aplica") return "ciclo não se aplica";
  const fase = ciclo.fase ? FASES_CICLO.find((f) => f.id === ciclo.fase) : null;
  if (fase && ciclo.dia_ciclo) return `dia ${ciclo.dia_ciclo} · fase ${fase.rotulo.toLowerCase()}`;
  if (ciclo.dia_ciclo) return `dia ${ciclo.dia_ciclo} · sem fase atribuída (>28 dias)`;
  return "DUM registrada";
}

/**
 * Distância normalizada até a zona olhada do marcador: 0 dentro da
 * zona, maior quanto mais longe. Zona = faixa funcional dela quando
 * existe; senão o quartil desejado da faixa-base (superior: 4º,
 * inferior: 1º, meio: 2º–3º) ou o lado certo de um limite impresso.
 * Null quando não há zona definível sem inventar.
 */
function distanciaZona(marcador: Marcador, valor: number, sexo?: string | null): number | null {
  const direcao = marcador.direcao_quartil;
  if (!direcao || direcao === "nao_usar" || direcao === "depende_contexto") return null;

  const funcional = faixaGovernantePara(marcador, sexo);
  if (funcional && funcional.min !== null && funcional.max !== null) {
    const amplitude = funcional.max - funcional.min;
    if (amplitude <= 0) return null;
    if (valor < funcional.min) return (funcional.min - valor) / amplitude;
    if (valor > funcional.max) return (valor - funcional.max) / amplitude;
    return 0;
  }
  if (funcional && funcional.max !== null && valor > funcional.max) {
    return (valor - funcional.max) / Math.abs(funcional.max || 1);
  }
  if (funcional && funcional.min !== null && valor < funcional.min) {
    return (funcional.min - valor) / Math.abs(funcional.min || 1);
  }
  if (funcional) return 0;

  const lab = marcador.faixa_laboratorial;
  const ref = marcador.referencia_relatorio;
  const faixa =
    lab ??
    (ref.tipo === "faixa" && ref.min !== undefined && ref.max !== undefined
      ? { min: ref.min, max: ref.max }
      : null);
  if (faixa && faixa.max > faixa.min) {
    const amplitude = faixa.max - faixa.min;
    const zona =
      direcao === "superior"
        ? { min: faixa.min + amplitude * 0.75, max: faixa.max }
        : direcao === "inferior"
          ? { min: faixa.min, max: faixa.min + amplitude * 0.25 }
          : { min: faixa.min + amplitude * 0.25, max: faixa.min + amplitude * 0.75 };
    if (valor < zona.min) return (zona.min - valor) / amplitude;
    if (valor > zona.max) return (valor - zona.max) / amplitude;
    return 0;
  }

  if (ref.tipo === "limite") {
    // Limite impresso: inferior olha abaixo do teto, superior acima
    // do piso. Distância relativa ao próprio limite.
    if (direcao === "inferior" && ref.max !== undefined && ref.max !== 0) {
      return valor <= ref.max ? 0 : (valor - ref.max) / Math.abs(ref.max);
    }
    if (direcao === "superior" && ref.min !== undefined && ref.min !== 0) {
      return valor >= ref.min ? 0 : (ref.min - valor) / Math.abs(ref.min);
    }
  }
  return null;
}

function posicaoPonto(
  marcador: Marcador,
  valor: number,
  ciclo: ContextoCicloAnalise | null,
  sexo?: string | null,
): { quartil: number | null; posicao: string | null; foraDaFaixa: boolean; quartilIndesejado: boolean } {
  const leitura = lerValor(marcador, valor, ciclo, sexo);
  const quartil = leitura?.quartil ?? null;
  const funcional = faixaGovernantePara(marcador, sexo,
    ciclo ? { situacao: ciclo.situacao, fase: ciclo.fase } : null);
  const lab = marcador.faixa_laboratorial;
  let posicao: string | null = quartil ? `${quartil}º quartil` : null;
  let foraDaFaixa = false;
  const foraGovernante =
    funcional &&
    ((funcional.min !== null && valor < funcional.min) ||
      (funcional.max !== null && valor > funcional.max));
  if (funcional && foraGovernante) {
    foraDaFaixa = true;
    posicao = lab && (valor < lab.min || valor > lab.max)
      ? "fora da faixa laboratorial"
      : funcional.estado === "provisoria"
        ? "fora da integrativa provisória"
        : "fora da faixa funcional";
  } else if (funcional) {
    const rotuloDentro = funcional.estado === "provisoria" ? "na integrativa provisória" : "na faixa funcional";
    posicao = quartil ? `${rotuloDentro} · ${quartil}º quartil` : rotuloDentro;
  } else if (!quartil && leitura) {
    posicao = leitura.titulo.toLowerCase();
  }
  const direcao = marcador.direcao_quartil;
  const quartilIndesejado =
    quartil !== null &&
    ((direcao === "superior" && quartil === 1) ||
      (direcao === "inferior" && quartil === 4) ||
      (direcao === "meio" && (quartil === 1 || quartil === 4)));
  return { quartil, posicao, foraDaFaixa, quartilIndesejado };
}

/**
 * Traduz uma variação em melhorou/piorou/estável pela direção do
 * marcador. Exportada para teste puro.
 */
export function lerVariacao(
  marcador: Marcador,
  de: number,
  para: number,
  sexo?: string | null,
): { absoluta: number; percentual: number | null; leitura: LeituraVariacao } {
  const absoluta = para - de;
  const percentual = de !== 0 ? (absoluta / Math.abs(de)) * 100 : null;
  const direcao = marcador.direcao_quartil;
  if (
    marcador.tipo_resultado !== "quantitativo" ||
    !direcao ||
    direcao === "nao_usar" ||
    direcao === "depende_contexto"
  ) {
    return { absoluta, percentual, leitura: "sem_julgamento" };
  }
  if (absoluta === 0 || (percentual !== null && Math.abs(percentual) <= TOLERANCIA_ESTAVEL_PCT)) {
    return { absoluta, percentual, leitura: "estavel" };
  }
  const distanciaDe = distanciaZona(marcador, de, sexo);
  const distanciaPara = distanciaZona(marcador, para, sexo);
  if (distanciaDe !== null && distanciaPara !== null) {
    if (distanciaPara < distanciaDe) return { absoluta, percentual, leitura: "melhorou" };
    if (distanciaPara > distanciaDe) return { absoluta, percentual, leitura: "piorou" };
    // Mesma distância (ex.: os dois dentro da zona olhada): o
    // movimento não aproxima nem afasta — estável na zona.
    return { absoluta, percentual, leitura: "estavel" };
  }
  // Sem zona definível, a direção sozinha orienta: superior quer
  // subir, inferior quer descer, meio sem faixa não julga.
  if (direcao === "superior") {
    return { absoluta, percentual, leitura: absoluta > 0 ? "melhorou" : "piorou" };
  }
  if (direcao === "inferior") {
    return { absoluta, percentual, leitura: absoluta < 0 ? "melhorou" : "piorou" };
  }
  return { absoluta, percentual, leitura: "sem_julgamento" };
}

function textoVariacao(
  marcador: Marcador,
  de: PontoComparativo,
  para: PontoComparativo,
  variacao: ReturnType<typeof lerVariacao>,
): string {
  const unidade = para.unidade || marcador.unidade_padrao;
  const pct =
    variacao.percentual !== null ? ` (${formatarAssinado(variacao.percentual)}%)` : "";
  const base = `${formatar(de.valor as number)} → ${formatar(para.valor as number)} ${unidade}: ${formatarAssinado(variacao.absoluta)} ${unidade}${pct}`;
  if (variacao.leitura === "sem_julgamento") {
    const motivo =
      marcador.direcao_quartil === "depende_contexto"
        ? "a direção depende da fase do ciclo/contexto, então não há melhorou/piorou automático"
        : "sem direção de leitura aplicável, então não há melhorou/piorou automático";
    return `${base} — ${motivo}.`;
  }
  if (variacao.leitura === "estavel") {
    return `${base} — estável (variação dentro da tolerância de ${TOLERANCIA_ESTAVEL_PCT}% ou sem afastar da zona olhada).`;
  }
  return `${base} — ${ROTULO_LEITURA[variacao.leitura]} na direção desejável (${ROTULO_DIRECAO[marcador.direcao_quartil as DirecaoQuartil]}, sugestão aguardando sua revisão). Leitura de tendência, não diagnóstico.`;
}

function montarVariacao(
  marcador: Marcador,
  de: PontoComparativo,
  para: PontoComparativo,
  sexo?: string | null,
): VariacaoComparativo {
  const variacao = lerVariacao(marcador, de.valor as number, para.valor as number, sexo);
  return {
    deAnaliseId: de.analiseId,
    paraAnaliseId: para.analiseId,
    deData: de.data,
    paraData: para.data,
    absoluta: variacao.absoluta,
    percentual: variacao.percentual,
    leitura: variacao.leitura,
    texto: textoVariacao(marcador, de, para, variacao),
  };
}

/**
 * Comparativo completo do paciente: coletas ordenadas, linhas por
 * grupo/sistema só com marcadores lançados em 2+ coletas, razões
 * evoluindo e alertas prioritários por critério visível.
 */
export function montarComparativoCompleto(params: {
  paciente: Paciente;
  analises: Analise[];
  resultados: ResultadoAnalise[];
}): ComparativoCompleto {
  const { paciente, analises, resultados } = params;
  const ciclos = paciente.anamnese?.ciclos_analises;
  const chaveData = (valor: string) => {
    const br = valor.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    return br ? `${br[3]}-${br[2]}-${br[1]}` : valor.slice(0, 10);
  };
  const analisesOrdenadas = [...analises].sort(
    (a, b) =>
      chaveData(a.data_coleta ?? a.created_at).localeCompare(
        chaveData(b.data_coleta ?? b.created_at),
      ) || a.created_at.localeCompare(b.created_at),
  );
  const porAnalise = new Map(analisesOrdenadas.map((a) => [a.id, a]));
  const coletas: ColetaComparativo[] = analisesOrdenadas.map((analise) => {
    const ciclo = contextoCicloDaAnalise(ciclos, analise.id);
    return {
      analiseId: analise.id,
      data: analise.data_coleta ?? analise.created_at,
      laboratorio: analise.laboratorio,
      ciclo,
      rotuloCiclo: rotuloCicloColeta(ciclo),
    };
  });
  const coletaPorId = new Map(coletas.map((c) => [c.analiseId, c]));

  const resultadosPorMarcador = new Map<string, ResultadoAnalise[]>();
  for (const resultado of resultados) {
    if (!porAnalise.has(resultado.analise_id)) continue;
    const lista = resultadosPorMarcador.get(resultado.marcador_id) ?? [];
    lista.push(resultado);
    resultadosPorMarcador.set(resultado.marcador_id, lista);
  }

  const linhas: LinhaComparativoCompleta[] = [];
  for (const [marcadorId, lista] of resultadosPorMarcador) {
    const coletasDoMarcador = new Set(lista.map((r) => r.analise_id));
    if (coletasDoMarcador.size < 2) continue;
    const marcador = buscarMarcador(marcadorId);
    const nome = marcador?.nome ?? marcadorId;
    const grupo = marcador?.grupo ?? "Outros";
    const unidadePadrao = marcador?.unidade_padrao ?? "";

    // Duplicado na mesma coleta: vale o lançamento mais recente.
    const semDuplicados = [
      ...lista
        .reduce((mapa, resultado) => {
          const anterior = mapa.get(resultado.analise_id);
          if (!anterior || resultado.created_at >= anterior.created_at) {
            mapa.set(resultado.analise_id, resultado);
          }
          return mapa;
        }, new Map<string, ResultadoAnalise>())
        .values(),
    ];
    const pontos: PontoComparativo[] = semDuplicados
      .map((resultado) => {
        const coleta = coletaPorId.get(resultado.analise_id) as ColetaComparativo;
        const posicao =
          marcador && resultado.valor !== null
            ? posicaoPonto(marcador, resultado.valor, coleta.ciclo, paciente.sexo)
            : { quartil: null, posicao: null, foraDaFaixa: false, quartilIndesejado: false };
        return {
          analiseId: resultado.analise_id,
          data: coleta.data,
          valor: resultado.valor,
          valorTexto: resultado.valor_texto,
          unidade: resultado.unidade || unidadePadrao,
          ...posicao,
        };
      })
      .sort((a, b) => chaveData(a.data).localeCompare(chaveData(b.data)));

    const numericos = pontos.filter((p) => p.valor !== null);
    const variacoes: VariacaoComparativo[] = [];
    if (marcador) {
      for (let i = 1; i < numericos.length; i++) {
        variacoes.push(montarVariacao(marcador, numericos[i - 1], numericos[i], paciente.sexo));
      }
    }
    const variacaoTotal =
      marcador && numericos.length >= 2
        ? montarVariacao(marcador, numericos[0], numericos[numericos.length - 1], paciente.sexo)
        : null;

    const alertas: string[] = [];
    const laboratorios = [
      ...new Set(
        pontos
          .map((p) => coletaPorId.get(p.analiseId)?.laboratorio?.trim())
          .filter((l): l is string => Boolean(l)),
      ),
    ];
    if (new Set(laboratorios.map(normalizar)).size > 1) {
      alertas.push(
        `Laboratórios diferentes entre as coletas (${laboratorios.join(" × ")}): método e referência podem mudar — compare com cautela.`,
      );
    }
    const unidades = [...new Set(pontos.map((p) => p.unidade).filter(Boolean))];
    if (new Set(unidades.map(normalizar)).size > 1) {
      alertas.push(
        `Unidades diferentes entre as coletas (${unidades.join(" × ")}): confira a conversão antes de comparar os números.`,
      );
    }
    for (const variacao of variacoes) {
      if (variacao.percentual !== null && Math.abs(variacao.percentual) >= SALTO_CONFERENCIA_PCT) {
        alertas.push(
          `Salto de ${formatarAssinado(variacao.percentual)}% entre coletas vizinhas: confira laboratório, unidade, jejum e digitação antes de interpretar — o sistema não conclui a causa.`,
        );
        break;
      }
    }
    const idsComPonto = new Set(pontos.map((p) => p.analiseId));
    const primeira = pontos[0]?.data;
    const ultima = pontos[pontos.length - 1]?.data;
    const ausentes = coletas.filter(
      (c) => c.data >= primeira && c.data <= ultima && !idsComPonto.has(c.analiseId),
    );
    if (ausentes.length) {
      alertas.push(
        `Não lançado em ${ausentes.length} coleta(s) do período — ausência de lançamento não é conclusão sobre o marcador.`,
      );
    }

    const hormonio = ehHormonioFeminino(marcadorId);
    if (hormonio && !ehSexoMasculino(paciente.sexo)) {
      const rotulos = pontos.map((p) => coletaPorId.get(p.analiseId)?.rotuloCiclo ?? null);
      if (rotulos.some((r) => r === null)) {
        alertas.push(
          "Coleta sem DUM/menopausa registrada: hormônio feminino sem fase do ciclo ao lado pede cautela na comparação.",
        );
      }
      const fases = new Set(
        pontos
          .map((p) => coletaPorId.get(p.analiseId)?.ciclo)
          .filter((c): c is ContextoCicloAnalise => Boolean(c))
          .map((c) => (c.situacao === "dum" ? (c.fase ?? "sem_fase") : c.situacao)),
      );
      if (fases.size > 1) {
        alertas.push(
          "Fases/contextos do ciclo diferentes entre as coletas: comparar hormônio entre fases diferentes é delicado — a variação pode ser do ciclo, não do tratamento.",
        );
      }
    }

    linhas.push({
      marcadorId,
      nome,
      grupo,
      unidade: unidadePadrao,
      direcao: marcador?.direcao_quartil,
      referenciaTexto: marcador?.faixa_governante
        ? `Faixa governando: ${textoFaixaGovernante(marcador, paciente.sexo)}`
        : marcador
          ? `Referência impressa: ${marcador.referencia_relatorio.texto} (a confirmar)`
          : "Sem referência cadastrada",
      hormonioFeminino: hormonio,
      pontos,
      variacoes,
      variacaoTotal,
      alertas,
    });
  }

  const gruposMap = new Map<string, LinhaComparativoCompleta[]>();
  for (const linha of linhas) {
    const lista = gruposMap.get(linha.grupo) ?? [];
    lista.push(linha);
    gruposMap.set(linha.grupo, lista);
  }
  const grupos = [...gruposMap.entries()]
    .sort((a, b) => {
      const ia = ORDEM_GRUPOS.indexOf(a[0]);
      const ib = ORDEM_GRUPOS.indexOf(b[0]);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a[0].localeCompare(b[0], "pt-BR");
    })
    .map(([grupo, lista]) => ({
      grupo,
      linhas: lista.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    }));

  // Razões evoluindo por data: só coletas com os dois marcadores.
  const razoesMap = new Map<string, RazaoEvolutiva>();
  for (const coleta of coletas) {
    const daColeta = resultados.filter((r) => r.analise_id === coleta.analiseId);
    for (const razao of calcularRazoes(
      daColeta,
      (id) => buscarMarcador(id)?.unidade_padrao ?? "",
    )) {
      const existente = razoesMap.get(razao.definicao.id) ?? {
        id: razao.definicao.id,
        nome: razao.definicao.nome,
        leitura: razao.definicao.leitura,
        pontos: [],
        variacaoTotal: null,
      };
      existente.pontos.push({
        analiseId: coleta.analiseId,
        data: coleta.data,
        valor: razao.valor,
        textoOrigem: `${razao.definicao.numeradorNome} ${formatar(razao.numeradorValor)} ${razao.numeradorUnidade} ÷ ${razao.definicao.denominadorNome} ${formatar(razao.denominadorValor)} ${razao.denominadorUnidade}`,
      });
      razoesMap.set(razao.definicao.id, existente);
    }
  }
  const razoes = [...razoesMap.values()]
    .filter((r) => r.pontos.length >= 2)
    .map((r) => {
      const primeiro = r.pontos[0].valor;
      const ultimo = r.pontos[r.pontos.length - 1].valor;
      return {
        ...r,
        variacaoTotal: {
          absoluta: ultimo - primeiro,
          percentual: primeiro !== 0 ? ((ultimo - primeiro) / Math.abs(primeiro)) * 100 : null,
        },
      };
    });

  const alertasPrioritarios: ComparativoCompleto["alertasPrioritarios"] = [];
  for (const linha of linhas) {
    const ultimoPonto = [...linha.pontos].reverse().find((p) => p.valor !== null);
    if (
      linha.variacaoTotal?.leitura === "piorou" &&
      ultimoPonto &&
      (ultimoPonto.foraDaFaixa || ultimoPonto.quartilIndesejado)
    ) {
      alertasPrioritarios.push({
        marcadorId: linha.marcadorId,
        nome: linha.nome,
        texto: `${linha.nome}: ${linha.variacaoTotal.texto} Última coleta ${ultimoPonto.posicao ?? ""}. Ponto de atenção para sua avaliação — sem diagnóstico automático.`,
      });
    }
  }

  return {
    coletas,
    grupos,
    razoes,
    alertasPrioritarios,
    criterioAlertas:
      "Critério visível: marcador cuja variação primeira → última piorou na direção desejável e cuja última coleta está fora da faixa definida ou no quartil oposto ao olhado. Estável = variação de até " +
      `${TOLERANCIA_ESTAVEL_PCT}% (regra inicial, ajustável).`,
  };
}
