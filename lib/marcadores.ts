import dadosBanco from "@/data/banco-marcadores-camadas.json";
import {
  leituraDirecional,
  type ContextoCicloLeitura,
  type DirecaoQuartil,
} from "@/lib/quartis";

/**
 * Banco de marcadores em camadas (30/12/2026): identidade única
 * fundindo os 92 de análise, o catálogo de 831, a presença nos 14
 * livros e os 41 nomes novos (14 sinônimos, 27 candidatos; calcitriol sem alvo real no catálogo).
 *
 * Honestidade das faixas:
 * - referencia_relatorio é a faixa "ideal" impressa no relatório que a
 *   proprietária anexou, sem fonte — marcada "a confirmar";
 * - referência normal de livro é candidata até conferência na página;
 * - integrativa conhecida governa como PROVISÓRIA rotulada
 *   ("integrativa provisória, aguardando sua revisão"), por decisão
 *   dela; a faixa já decidida (Vitamina D 50–70) manda acima dela;
 * - faixa provisória por sexo só governa com o sexo conhecido.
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

/** Variante de faixa por contexto (lote Pujol): sexo, fase do
 * ciclo, menopausa, idade ou horário de coleta. Só governa com o
 * contexto conhecido na leitura — sem contexto, não inventa faixa. */
export type VarianteContexto = {
  rotulo: string;
  sexo: "masculino" | "feminino" | null;
  fases_ciclo: string[];
  situacao_ciclo: "menopausa" | "pre_menopausa" | null;
  idade_min: number | null;
  idade_max: number | null;
  horario_coleta: string | null;
  min: number | null;
  max: number | null;
  unidade: string;
};

/** Contexto da leitura para resolver variante: DUM/menopausa da
 * análise, idade da paciente e horário de coleta (curva salivar). */
export type ContextoLeituraFaixa = {
  situacao?: "dum" | "menopausa" | "nao_aplica" | null;
  fase?: string | null;
  idade?: number | null;
  horario_coleta?: string | null;
} | null;

export type FaixaGovernante = {
  min: number | null;
  max: number | null;
  unidade: string;
  fonte: string;
  fonte_id: string;
  estado: "decidida" | "provisoria";
  rotulo: string;
  texto_original: string;
  contexto: string;
  variantes_por_sexo: { sexo: "masculino" | "feminino"; min: number | null; max: number | null; unidade: string }[];
  variantes_contexto: VarianteContexto[];
  escolha_provisoria_motivo: string;
};

export type CandidataIntegrativa = {
  fonte_id: string;
  fonte: string;
  texto_original: string;
  pagina_pdf?: number | null;
  min: number | null;
  max: number | null;
  unidade: string;
  variantes_por_sexo: FaixaGovernante["variantes_por_sexo"];
  variantes_contexto: VarianteContexto[];
  contexto: string;
  estado: string;
  governante_provisoria: boolean;
  escolha_provisoria_motivo: string;
};

export type CamadasMarcador = {
  identidade: {
    amostra: string | null;
    contextos: string[];
    codigo_tuss: string | null;
    frequencia: string | null;
    resumo: string | null;
    componentes_ids: string[];
    variantes_ligadas_ids: string[];
    origens: string[];
    catalogo_ids_fundidos: string[];
  };
  referencia_normal_livros: {
    fonte_id: string;
    fonte: string;
    paginas_pdf: number[];
    faixas_candidatas: {
      texto_original: string;
      estado: string;
      utilizavel: boolean;
      conversao: { estado: string; valor_original: string; valor_convertido: string | null; motivo: string } | null;
    }[];
    estado: string;
    utilizavel: boolean;
  }[];
  referencia_normal_conferida: {
    estado: string;
    faixas_conferidas: {
      fonte_id: string; fonte: string; pagina_pdf: number; texto_original: string;
      min: number | null; max: number | null; limite: string | null; limite_valor: number | null;
      unidade_original: string; contexto: string; utilizavel: boolean;
      conversao: string | null; min_unidade_padrao: number | null;
      max_unidade_padrao: number | null; limite_unidade_padrao: number | null;
      observacao: string | null;
    }[];
    divergencias: string[]; pendencia: string | null;
  } | null;
  referencia_normal_estado: string;
  integrativa: {
    candidatas: CandidataIntegrativa[];
    governante: FaixaGovernante | null;
    divergencias: string[];
  };
  quartil: { direcao: DirecaoQuartil | null; estado: string | null; origem: string | null };
  /** Calixto-Lima obra completa: só ficha técnica, nunca PDF. */
  calixto_lima: {
    fonte_id: string; fonte: string; estado: string; metodo: string; regra: string;
    padroes: { id: string; titulo: string; localizacao: string; leitura: string; cuidados: string }[];
    referencia_normal: {
      marcador_id: string; texto_original: string; min: number | null; max: number | null;
      unidade: string; localizacao: string; pagina_pdf: number | null; estado: string;
      utilizavel: boolean; observacao: string;
    }[];
    divergencias: { titulo: string; detalhe: string }[];
    anexos: { id: string; titulo: string; uso: string }[];
  } | null;
  interpretacao: {
    estado: string; resumo: string | null;
    fontes: { fonte_id: string; fonte: string; uso: string }[];
    texto?: {
      o_que_avalia: string; leitura_baixo?: string; leitura_alto?: string;
      leitura_negativo?: string; leitura_positivo?: string;
      cuidados_interferencias: string; revisavel: boolean; status: string;
    };
  };
  /** Matriz da Nutrição Funcional (curso Gabriel, módulo 1). */
  matriz: { sistemas: string[] };
  /** Espécime hormonal soro/urina/saliva (curso Gabriel, módulo 3). */
  especime: {
    fonte_id: string; fonte: string; amostra: string;
    orientacao: string; modulo: number; pagina_pdf: number;
  } | null;
};

export type SituacaoMarcador =
  | "analise_principal"
  | "catalogo_expandido"
  | "painel"
  | "novo_aguardando_decisao";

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
  situacao: SituacaoMarcador;
  camadas: CamadasMarcador;
  faixa_governante: FaixaGovernante | null;
};

export type SistemaMatriz = {
  id: string; titulo: string; descricao: string;
  modulo: number; pagina_pdf: number; marcadores_ids: string[];
};

export type PainelAutoimune = {
  id: string; titulo: string; modulo: number; pagina_pdf: number;
  exames_ids: string[]; exames_nomes: string[];
  complementares_nomes: string[]; nota: string;
};

type DadosBanco = {
  contagens: Record<string, unknown>;
  fontes: { id: string; titulo: string; tipo: string; versao: number; estado: string }[];
  novos_classificados: { nome: string; classificacao: string; alvo_ids: string[]; pendencia: string | null }[];
  matriz_sistemas: SistemaMatriz[];
  paineis_autoimunes: PainelAutoimune[];
  especime_geral: { modulo: number; pagina_pdf: number; soro: string; urina: string; saliva: string };
  gabriel_curso_razoes_candidatas: {
    nome: string; ideal_texto: string; modulo: number; pagina_pdf: number;
    contexto: string; marcadores: string[];
  }[];
  pujol_razoes: {
    nome: string; ideal_texto: string; documento: string; pagina_pdf: number;
    marcadores: string[]; contexto: string;
  }[];
  pujol_nao_importados_doc2: { nome: string; pagina_pdf: number; motivo: string }[];
  marcadores: Marcador[];
};

export const BANCO_MARCADORES_DADOS = dadosBanco as unknown as DadosBanco;
export const BANCO_MARCADORES = BANCO_MARCADORES_DADOS.marcadores;
/** Os 92 de análise principal, ids e histórico intactos. */
export const MARCADORES = BANCO_MARCADORES.filter((m) => m.situacao === "analise_principal");
/** Lançáveis manualmente: análise principal + catálogo expandido. */
export const MARCADORES_LANCAVEIS = BANCO_MARCADORES.filter(
  (m) => m.situacao === "analise_principal" || m.situacao === "catalogo_expandido",
);
/**
 * Lote conferido do leitor de laudos: os 92 + catálogo presente nos
 * livros (nome longo e único é exigido no parser) + sinônimos novos.
 * Painel e candidato aguardando decisão nunca são reconhecidos.
 */
export const MARCADORES_RECONHECIVEIS_LAUDO = BANCO_MARCADORES.filter(
  (m) =>
    m.situacao === "analise_principal" ||
    (m.situacao === "catalogo_expandido" &&
      m.camadas.referencia_normal_livros.length > 0),
);

export function buscarMarcador(id: string): Marcador | undefined {
  return BANCO_MARCADORES.find((marcador) => marcador.id === id);
}

export function rotuloSituacao(marcador: Marcador): string {
  return marcador.situacao === "analise_principal"
    ? "análise principal"
    : marcador.situacao === "catalogo_expandido"
      ? "catálogo expandido"
      : marcador.situacao === "painel"
        ? "painel"
        : "novo aguardando decisão";
}

export type FaixaGovernanteResolvida = FaixaGovernante & { min: number | null; max: number | null };

function sexoChave(sexo?: string | null): "masculino" | "feminino" | null {
  const normalizado = (sexo ?? "").toLowerCase();
  return normalizado.startsWith("masc") || normalizado === "m" || normalizado === "homem"
    ? "masculino"
    : normalizado.startsWith("fem") || normalizado === "f" || normalizado === "mulher"
      ? "feminino"
      : null;
}

/**
 * Resolve a governante; por sexo/contexto, só com o contexto
 * conhecido. Variante por fase do ciclo exige a fase vinda do
 * passo DUM/menopausa; por idade, a idade; curva salivar, o
 * horário de coleta. Sem o contexto, devolve null — a leitura cai
 * para a referência normal/laudo, sem inventar faixa.
 */
export function faixaGovernantePara(
  marcador: Marcador,
  sexo?: string | null,
  contexto?: ContextoLeituraFaixa,
): FaixaGovernanteResolvida | null {
  const governante = marcador.faixa_governante;
  if (!governante) return null;
  if (governante.variantes_contexto?.length > 0) {
    const chave = sexoChave(sexo);
    const variante = governante.variantes_contexto.find((v) => {
      if (v.sexo && v.sexo !== chave) return false;
      if (v.fases_ciclo.length > 0 && !(contexto?.fase && v.fases_ciclo.includes(contexto.fase))) return false;
      if (v.situacao_ciclo === "menopausa" && contexto?.situacao !== "menopausa") return false;
      if (v.situacao_ciclo === "pre_menopausa" && contexto?.situacao !== "dum") return false;
      if (v.idade_min !== null && (contexto?.idade == null || contexto.idade < v.idade_min)) return false;
      if (v.idade_max !== null && (contexto?.idade == null || contexto.idade > v.idade_max)) return false;
      if (v.horario_coleta && contexto?.horario_coleta !== v.horario_coleta) return false;
      return true;
    });
    if (!variante) return null;
    return {
      ...governante, min: variante.min, max: variante.max, unidade: variante.unidade,
      texto_original: `${variante.rotulo}: ${governante.texto_original}`,
    };
  }
  if (governante.variantes_por_sexo.length > 0) {
    const chave = sexoChave(sexo);
    const variante = governante.variantes_por_sexo.find((v) => v.sexo === chave);
    if (!variante) return null;
    return { ...governante, min: variante.min, max: variante.max, unidade: variante.unidade };
  }
  return governante;
}

export type FaixaAnalise = {
  min: number | null; max: number | null; unidade: string;
  tipo: "integrativa_decidida" | "integrativa_provisoria" | "normal_livros";
  rotulo: string; fonte: string; textoOriginal: string;
};

/**
 * Regra da proprietária (30/12/2026): a análise sempre prioriza a
 * integrativa (decidida por ela, depois provisória governando);
 * sem integrativa utilizável, usa a melhor referência normal
 * conferida dos livros — rotulada como normal na tela técnica,
 * nunca misturada como se fosse integrativa.
 */
export function faixaAnalisePara(marcador: Marcador, sexo?: string | null, contexto?: ContextoLeituraFaixa): FaixaAnalise | null {
  const governante = faixaGovernantePara(marcador, sexo, contexto);
  if (governante) {
    return {
      min: governante.min, max: governante.max, unidade: governante.unidade,
      tipo: governante.estado === "decidida" ? "integrativa_decidida" : "integrativa_provisoria",
      rotulo: governante.rotulo, fonte: governante.fonte,
      textoOriginal: governante.texto_original,
    };
  }
  const conferidas = marcador.camadas.referencia_normal_conferida?.faixas_conferidas ?? [];
  const utilizaveis = conferidas.filter((f) => f.utilizavel && (
    f.min_unidade_padrao !== null || f.max_unidade_padrao !== null || f.limite_unidade_padrao !== null
  ));
  if (!utilizaveis.length) return null;
  const sexoNorm = (sexo ?? "").toLowerCase();
  const querHomem = sexoNorm.startsWith("masc") || sexoNorm === "m" || sexoNorm === "homem";
  const querMulher = sexoNorm.startsWith("fem") || sexoNorm === "f" || sexoNorm === "mulher";
  const pontuar = (f: (typeof utilizaveis)[number]) => {
    const ctx = f.contexto.toLowerCase();
    let pontos = 0;
    if (f.min_unidade_padrao !== null && f.max_unidade_padrao !== null) pontos += 4;
    if (querHomem && /homens|masculino/.test(ctx)) pontos += 6;
    if (querMulher && /mulheres|feminino/.test(ctx) && !/pós-menopausa|pos-menopausa|fase|pico/.test(ctx)) pontos += 6;
    if (/adultos|geral|valores normais|referência|referencia/.test(ctx)) pontos += 2;
    if (/pós-menopausa|pos-menopausa|fase folicular|fase lútea|fase lutea|pico|gestan|criança|crianca|recém|recem/.test(ctx)) pontos -= 5;
    if ((querHomem && /mulheres|feminino/.test(ctx)) || (querMulher && /homens|masculino/.test(ctx))) pontos -= 10;
    return pontos;
  };
  const melhor = [...utilizaveis].sort((a, b) => pontuar(b) - pontuar(a))[0];
  const limite = melhor.limite_unidade_padrao;
  const ehTeto = melhor.limite?.trim().startsWith("<") || /limite superior/.test(melhor.contexto.toLowerCase());
  return {
    min: melhor.min_unidade_padrao ?? (limite !== null && !ehTeto ? limite : null),
    max: melhor.max_unidade_padrao ?? (limite !== null && ehTeto ? limite : null),
    unidade: marcador.unidade_padrao,
    tipo: "normal_livros",
    rotulo: "referência normal dos livros (sem integrativa cadastrada)",
    fonte: melhor.fonte,
    textoOriginal: melhor.texto_original,
  };
}

export function textoFaixaAnalise(marcador: Marcador, sexo?: string | null, contexto?: ContextoLeituraFaixa): string | null {
  const faixa = faixaAnalisePara(marcador, sexo, contexto);
  if (!faixa) return null;
  const numeros = faixa.min !== null && faixa.max !== null
    ? `${formatar(faixa.min)}–${formatar(faixa.max)} ${faixa.unidade}`
    : faixa.max !== null ? `< ${formatar(faixa.max)} ${faixa.unidade}` : `> ${formatar(faixa.min as number)} ${faixa.unidade}`;
  return `${numeros} (${faixa.rotulo}; fonte: ${faixa.fonte})`;
}

export function textoFaixaGovernante(marcador: Marcador, sexo?: string | null, contexto?: ContextoLeituraFaixa): string | null {
  const governante = marcador.faixa_governante;
  if (!governante) return null;
  const resolvida = faixaGovernantePara(marcador, sexo, contexto);
  const faixa = resolvida
    ? resolvida.min !== null && resolvida.max !== null
      ? `${formatar(resolvida.min)}–${formatar(resolvida.max)} ${resolvida.unidade}`
      : resolvida.max !== null
        ? `< ${formatar(resolvida.max)} ${resolvida.unidade}`
        : `> ${formatar(resolvida.min as number)} ${resolvida.unidade}`
    : governante.texto_original;
  return `${faixa} (${governante.rotulo}; fonte: ${governante.fonte})`;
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
  sexo?: string | null,
  idade?: number | null,
): LeituraValor | null {
  const contextoFaixa: ContextoLeituraFaixa = contextoCiclo
    ? { situacao: contextoCiclo.situacao, fase: contextoCiclo.fase, idade: idade ?? null }
    : idade != null
      ? { idade }
      : null;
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
  const governante = faixaGovernantePara(marcador, sexo, contextoFaixa);
  if (governante && marcador.faixa_governante?.estado === "provisoria") {
    const dentro =
      (governante.min === null || valor >= governante.min) &&
      (governante.max === null || valor <= governante.max);
    const baseMin = governante.min ?? Math.min(0, valor, (governante.max as number) * 0.5);
    const baseMax = governante.max ?? Math.max(valor, (governante.min as number) * 1.5, 1);
    const amplitude = Math.max(baseMax - baseMin, Math.abs(baseMax) * 0.2, 1);
    const escalaMin = Math.min(baseMin - amplitude * 0.6, valor);
    const escalaMax = Math.max(baseMax + amplitude * 0.6, valor);
    const quartil =
      ref.tipo === "faixa" && ref.min !== undefined && ref.max !== undefined
        ? quartilNaFaixa(valor, ref.min, ref.max)
        : null;
    return {
      escalaMin,
      escalaMax,
      segmentos: (
        [
          { de: escalaMin, ate: baseMin, classe: "otimizar", rotulo: "Fora da integrativa provisória" },
          { de: baseMin, ate: baseMax, classe: "funcional", rotulo: "Integrativa provisória" },
          { de: baseMax, ate: escalaMax, classe: "otimizar", rotulo: "Fora da integrativa provisória" },
        ] as SegmentoBarra[]
      ).filter((segmento) => segmento.ate > segmento.de),
      posicaoPct: Math.min(100, Math.max(0, ((valor - escalaMin) / (escalaMax - escalaMin)) * 100)),
      titulo: dentro
        ? "Dentro da integrativa provisória"
        : "Fora da integrativa provisória",
      texto: `O valor testado (${formatar(valor)} ${unidade}) está ${dentro ? "dentro" : "fora"} da faixa ${textoFaixaGovernante(marcador, sexo, contextoFaixa)}. Ela governa a leitura como provisória até a sua revisão; referência normal do laudo continua sendo a impressa no exame.`,
      quartil,
      textoDirecional: leituraDirecional(marcador, quartil, contextoCiclo),
      rotuloFaixaBase:
        ref.tipo === "faixa"
          ? `Quartil dentro da referência impressa (${ref.texto})`
          : "Sem quartil nesta leitura",
    };
  }
  const faixaAnalise = faixaAnalisePara(marcador, sexo, contextoFaixa);
  if (faixaAnalise?.tipo === "normal_livros") {
    const dentro = (faixaAnalise.min === null || valor >= faixaAnalise.min) && (faixaAnalise.max === null || valor <= faixaAnalise.max);
    const baseMin = faixaAnalise.min ?? Math.min(0, valor, (faixaAnalise.max as number) * 0.5);
    const baseMax = faixaAnalise.max ?? Math.max(valor, (faixaAnalise.min as number) * 1.5, 1);
    const amplitude = Math.max(baseMax - baseMin, Math.abs(baseMax) * 0.2, 1);
    const escalaMin = Math.min(baseMin - amplitude * 0.6, valor);
    const escalaMax = Math.max(baseMax + amplitude * 0.6, valor);
    return {
      escalaMin, escalaMax,
      segmentos: ([
        { de: escalaMin, ate: baseMin, classe: "otimizar", rotulo: "Fora da referência normal" },
        { de: baseMin, ate: baseMax, classe: "referencia", rotulo: "Referência normal dos livros" },
        { de: baseMax, ate: escalaMax, classe: "otimizar", rotulo: "Fora da referência normal" },
      ] as SegmentoBarra[]).filter((segmento) => segmento.ate > segmento.de),
      posicaoPct: Math.min(100, Math.max(0, ((valor - escalaMin) / (escalaMax - escalaMin)) * 100)),
      titulo: dentro ? "Dentro da referência normal" : "Fora da referência normal",
      texto: `O valor testado (${formatar(valor)} ${unidade}) está ${dentro ? "dentro" : "fora"} da faixa ${textoFaixaAnalise(marcador, sexo, contextoFaixa)}. Sem integrativa cadastrada, a leitura usa a melhor referência normal conferida dos livros.`,
      quartil: quartilNaFaixa(valor, baseMin, baseMax),
      textoDirecional: leituraDirecional(marcador, quartilNaFaixa(valor, baseMin, baseMax), contextoCiclo),
      rotuloFaixaBase: "Quartil dentro da referência normal dos livros",
    };
  }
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
