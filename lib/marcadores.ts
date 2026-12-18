import dados from "@/data/marcadores.json";
import {
  leituraDirecional,
  type ContextoCicloLeitura,
  type DirecaoQuartil,
} from "@/lib/quartis";

/**
 * Banco de marcadores laboratoriais (Fase A da análise de exames).
 *
 * Honestidade das faixas:
 * - referencia_relatorio é a faixa "ideal" impressa no relatório que a
 *   proprietária anexou, sem fonte — fica marcada "a confirmar" e não
 *   é faixa laboratorial nem funcional.
 * - faixa_laboratorial e faixa_funcional só existem onde ela já
 *   definiu (Vitamina D 30–100 × funcional 50–70 ng/mL). As demais
 *   aguardam definição clínica com fonte; nada é inventado.
 */
export type Faixa = {
  min: number;
  max: number;
  unidade: string;
  fonte: string;
};

export type ReferenciaRelatorio = {
  texto: string;
  tipo: "faixa" | "limite" | "valor_unico" | "qualitativo" | "texto";
  min?: number;
  max?: number;
  valor?: number;
  esperado?: string;
  origem: string;
};

export type Marcador = {
  id: string;
  nome: string;
  sinonimos: string[];
  grupo: string;
  unidade_padrao: string;
  tipo_resultado: "quantitativo" | "qualitativo" | "titulo";
  referencia_relatorio: ReferenciaRelatorio;
  faixa_laboratorial: Faixa | null;
  faixa_funcional: Faixa | null;
  capitulo_livro_vol1: string | null;
  /** Sugestões para avaliação da proprietária, nunca prescrição. */
  ativos_relacionados: string[];
  categorias_protocolos_relacionadas: string[];
  pendencias: string[];
  /**
   * Direção de quartil sugerida (superior/inferior/meio/depende do
   * contexto/não usar), aguardando revisão da proprietária —
   * editável nos dados, sem migração. Não é faixa funcional.
   */
  direcao_quartil?: DirecaoQuartil;
  direcao_quartil_status?: string;
  direcao_quartil_origem?: string;
};

export const MARCADORES = (dados as { marcadores: Marcador[] }).marcadores;

export function buscarMarcador(id: string): Marcador | undefined {
  return MARCADORES.find((marcador) => marcador.id === id);
}

export type SegmentoBarra = {
  de: number;
  ate: number;
  classe: "fora" | "otimizar" | "funcional" | "referencia";
  rotulo: string;
};

export type LeituraValor = {
  escalaMin: number;
  escalaMax: number;
  segmentos: SegmentoBarra[];
  /** Posição do valor na barra, em % da escala (0–100). */
  posicaoPct: number;
  titulo: string;
  texto: string;
  /** Quartil dentro da faixa-base (1–4), quando o valor está nela. */
  quartil: number | null;
  rotuloFaixaBase: string;
  /** Leitura direcional do quartil (sugestão aguardando revisão). */
  textoDirecional: string | null;
};

function formatar(numero: number): string {
  return numero.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

function quartilNaFaixa(valor: number, min: number, max: number): number | null {
  if (valor < min || valor > max || max <= min) return null;
  return Math.min(4, Math.floor(((valor - min) / (max - min)) * 4) + 1);
}

/**
 * Leitura de um valor testado na ficha do marcador, sem diagnóstico.
 * Com faixa laboratorial + funcional definidas (Vitamina D), a barra
 * é a da demonstração: fora da faixa lab. / lab. OK • otimizar /
 * faixa funcional, com quartil. Sem definição, a barra usa só a
 * referência impressa no relatório, rotulada como tal.
 */
export function lerValor(
  marcador: Marcador,
  valor: number,
  contextoCiclo?: ContextoCicloLeitura,
): LeituraValor | null {
  const unidade = marcador.unidade_padrao;
  const lab = marcador.faixa_laboratorial;
  const funcional = marcador.faixa_funcional;

  if (lab && funcional) {
    const amplitude = lab.max - lab.min;
    const escalaMin = lab.min < amplitude ? 0 : lab.min - amplitude * 0.5;
    const escalaMax = lab.max + amplitude * 0.3;
    const segmentos: SegmentoBarra[] = [
      { de: escalaMin, ate: lab.min, classe: "fora", rotulo: "Fora da faixa lab." },
      { de: lab.min, ate: funcional.min, classe: "otimizar", rotulo: "Lab. OK • otimizar" },
      { de: funcional.min, ate: funcional.max, classe: "funcional", rotulo: "Faixa funcional" },
      { de: funcional.max, ate: lab.max, classe: "otimizar", rotulo: "Lab. OK • otimizar" },
      { de: lab.max, ate: escalaMax, classe: "fora", rotulo: "Fora da faixa lab." },
    ];
    const quartil = quartilNaFaixa(valor, lab.min, lab.max);
    let titulo: string;
    let texto: string;
    if (valor >= funcional.min && valor <= funcional.max) {
      titulo = "Dentro da faixa funcional";
      texto = `O valor testado (${formatar(valor)} ${unidade}) está dentro da faixa funcional de ${formatar(funcional.min)}–${formatar(funcional.max)} ${unidade}.`;
    } else if (valor >= lab.min && valor <= lab.max) {
      titulo = "Lab. OK • otimizar";
      texto = `O valor testado (${formatar(valor)} ${unidade}) está dentro da faixa laboratorial de ${formatar(lab.min)}–${formatar(lab.max)} ${unidade}, mas fora da faixa funcional de ${formatar(funcional.min)}–${formatar(funcional.max)} ${unidade}.`;
    } else {
      titulo = "Fora da faixa laboratorial";
      texto = `O valor testado (${formatar(valor)} ${unidade}) está ${valor < lab.min ? "abaixo" : "acima"} da faixa laboratorial de ${formatar(lab.min)}–${formatar(lab.max)} ${unidade}.`;
    }
    return {
      escalaMin,
      escalaMax,
      segmentos,
      posicaoPct: Math.min(100, Math.max(0, ((valor - escalaMin) / (escalaMax - escalaMin)) * 100)),
      titulo,
      texto,
      quartil,
      textoDirecional: leituraDirecional(marcador, quartil, contextoCiclo),
      rotuloFaixaBase: `Quartil dentro da faixa laboratorial ${formatar(lab.min)}–${formatar(lab.max)} ${unidade}`,
    };
  }

  const ref = marcador.referencia_relatorio;
  if (ref.tipo === "faixa" && ref.min !== undefined && ref.max !== undefined) {
    const amplitude = ref.max - ref.min;
    const escalaMin = ref.min >= 0 ? Math.max(0, ref.min - amplitude * 0.6) : ref.min - amplitude * 0.6;
    const escalaMax = ref.max + amplitude * 0.6;
    const dentro = valor >= ref.min && valor <= ref.max;
    return {
      escalaMin,
      escalaMax,
      segmentos: [
        { de: escalaMin, ate: ref.min, classe: "otimizar", rotulo: "Abaixo da referência do relatório" },
        { de: ref.min, ate: ref.max, classe: "referencia", rotulo: "Referência do relatório" },
        { de: ref.max, ate: escalaMax, classe: "otimizar", rotulo: "Acima da referência do relatório" },
      ],
      posicaoPct: Math.min(100, Math.max(0, ((valor - escalaMin) / (escalaMax - escalaMin)) * 100)),
      titulo: dentro
        ? "Dentro da referência impressa no relatório"
        : valor < ref.min
          ? "Abaixo da referência impressa no relatório"
          : "Acima da referência impressa no relatório",
      texto: `O valor testado (${formatar(valor)} ${unidade}) comparado à referência impressa no relatório (${ref.texto}). Essa referência ainda não é a faixa laboratorial confirmada nem a faixa funcional — as duas aguardam definição.`,
      quartil: quartilNaFaixa(valor, ref.min, ref.max),
      textoDirecional: leituraDirecional(
        marcador,
        quartilNaFaixa(valor, ref.min, ref.max),
        contextoCiclo,
      ),
      rotuloFaixaBase: `Quartil dentro da referência impressa (${ref.texto})`,
    };
  }

  if (ref.tipo === "limite" && (ref.min !== undefined || ref.max !== undefined)) {
    const limite = (ref.max ?? ref.min) as number;
    const escalaMin = Math.min(0, limite * 0.2);
    const escalaMax = limite > 0 ? limite * 1.8 : 1;
    const dentro = ref.max !== undefined ? valor < ref.max : valor > (ref.min as number);
    const segmentos: SegmentoBarra[] =
      ref.max !== undefined
        ? [
            { de: escalaMin, ate: ref.max, classe: "referencia", rotulo: "Dentro do limite do relatório" },
            { de: ref.max, ate: escalaMax, classe: "otimizar", rotulo: "Acima do limite do relatório" },
          ]
        : [
            { de: escalaMin, ate: ref.min as number, classe: "otimizar", rotulo: "Abaixo do limite do relatório" },
            { de: ref.min as number, ate: escalaMax, classe: "referencia", rotulo: "Dentro do limite do relatório" },
          ];
    return {
      escalaMin,
      escalaMax,
      segmentos,
      posicaoPct: Math.min(100, Math.max(0, ((valor - escalaMin) / (escalaMax - escalaMin)) * 100)),
      titulo: dentro
        ? "Dentro do limite impresso no relatório"
        : "Fora do limite impresso no relatório",
      texto: `O valor testado (${formatar(valor)} ${unidade}) comparado ao limite impresso no relatório (${ref.texto}). Esse limite ainda não é a faixa laboratorial confirmada nem a faixa funcional — as duas aguardam definição.`,
      quartil: null,
      textoDirecional: leituraDirecional(marcador, null, contextoCiclo),
      rotuloFaixaBase: `Limite impresso no relatório: ${ref.texto}`,
    };
  }

  if (ref.tipo === "valor_unico" && ref.valor !== undefined) {
    const escalaMin = 0;
    const escalaMax = ref.valor > 0 ? ref.valor * 2 : 1;
    return {
      escalaMin,
      escalaMax,
      segmentos: [
        { de: escalaMin, ate: ref.valor, classe: "referencia", rotulo: "Até o valor de referência" },
        { de: ref.valor, ate: escalaMax, classe: "otimizar", rotulo: "Acima do valor de referência" },
      ],
      posicaoPct: Math.min(100, Math.max(0, ((valor - escalaMin) / (escalaMax - escalaMin)) * 100)),
      titulo:
        valor === ref.valor
          ? "Igual ao valor de referência impresso"
          : valor < ref.valor
            ? "Abaixo do valor de referência impresso"
            : "Acima do valor de referência impresso",
      texto: `O relatório traz um único valor de referência (${ref.texto}), sem faixa. Faixa laboratorial e faixa funcional aguardam definição.`,
      quartil: null,
      textoDirecional: leituraDirecional(marcador, null, contextoCiclo),
      rotuloFaixaBase: `Valor de referência impresso: ${ref.texto}`,
    };
  }

  return null;
}
