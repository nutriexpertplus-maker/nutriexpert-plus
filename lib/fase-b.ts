import { buscarMarcador, faixaAnalisePara, faixaGovernantePara, lerValor, textoFaixaAnalise, textoFaixaGovernante, type Marcador } from "@/lib/marcadores";
import { calcularRazoes } from "@/lib/quartis";
import { normalizar } from "@/lib/texto";
import { progressoAnamnese, type AnamneseCompletaDados } from "@/lib/anamnese";
import type { ExtensoesPaciente } from "@/lib/paciente-area";
import type { AuditoriaLaudoAnalise } from "@/lib/laudo-pdf";
import type { RelatorioModeloSalvo } from "@/lib/relatorio-modelo";
import type { PlanoAlimentarSalvo } from "@/lib/plano-alimentar";
import type { RascunhoNovaAnalise } from "@/lib/rascunho-analise";
import type {
  PerfilLeituraLaboratorio,
  RelatorioConjuntoSalvo,
} from "@/lib/analise-um-a-um";
import {
  contextoHormonioNaAnalise,
  resumoContextoCiclo,
  type ContextoCicloAnalise,
} from "@/lib/ciclo";

/**
 * Fase B da Nova Análise: tipos e lógica pura de pacientes, anamnese
 * resumida, lançamento manual e leitura do relatório.
 *
 * Regras de honestidade:
 * - faixa decidida pela proprietária (Vitamina D 50–70) manda acima
 *   de tudo; integrativa conhecida governa como provisória rotulada
 *   ("integrativa provisória, aguardando sua revisão"); sem nenhuma
 *   das duas, a leitura diz "faixa funcional pendente";
 * - quartil é leitura posicional dentro da faixa-base, rotulada
 *   como tal — não substitui a faixa funcional;
 * - ativos/protocolos relacionados são sugestão para avaliação
 *   clínica, nunca prescrição automática nem dose.
 */

export type Anamnese = {
  queixas_principais: string;
  historia_clinica: string;
  medicamentos_em_uso: string;
  suplementos_em_uso: string;
  alergias: string;
  habitos_sono_intestino: string;
  objetivo: string;
  /** Questionário completo por seções; convive com os campos resumidos. */
  completa?: AnamneseCompletaDados;
  /** Área do paciente: cadastro complementar, prontuário, prescrições e solicitações (jsonb). */
  cadastro?: ExtensoesPaciente["cadastro"];
  prontuario_evolucoes?: ExtensoesPaciente["prontuario_evolucoes"];
  prescricoes_manuais?: ExtensoesPaciente["prescricoes_manuais"];
  solicitacoes_exames?: ExtensoesPaciente["solicitacoes_exames"];
  /** Contexto do ciclo (DUM/menopausa/fase) de cada análise, por analise_id. */
  ciclos_analises?: ContextoCicloAnalise[];
  /** Auditoria extraído × confirmado do PDF do laudo, por analise_id. */
  auditorias_laudo?: AuditoriaLaudoAnalise[];
  /** Relatórios modelo editáveis (Fase 3), por analise_id. */
  relatorios_modelo?: RelatorioModeloSalvo[];
  /** Anamnese alimentar + plano montado a partir dos usuais. */
  plano_alimentar?: PlanoAlimentarSalvo;
  /** Rascunho da Nova Análise em andamento, para continuar depois. */
  rascunho_nova_analise?: RascunhoNovaAnalise;
  /** Referência/classificação editadas à mão no relatório, por resultado. */
  /** Relatórios completos/temporais gerados da seleção de individuais. */
  relatorios_conjuntos?: RelatorioConjuntoSalvo[];
  /** Padrão de leitura aprendido por laboratório (sem valores). */
  perfis_leitura_laboratorios?: PerfilLeituraLaboratorio[];
  /** Objetivos marcados mais recentemente para a paciente. */
  objetivos_paciente?: string[];
  /** Objetivos marcados em cada análise individual, por analise_id. */
  objetivos_analises?: Record<string, string[]>;
  edicoes_resultados?: Record<
    string,
    { referencia_texto?: string; classificacao?: string }
  >;
};

export const ANAMNESE_VAZIA: Anamnese = {
  queixas_principais: "",
  historia_clinica: "",
  medicamentos_em_uso: "",
  suplementos_em_uso: "",
  alergias: "",
  habitos_sono_intestino: "",
  objetivo: "",
};

export type ChaveAnamneseResumida = Exclude<
  keyof Anamnese,
  | "completa"
  | "cadastro"
  | "prontuario_evolucoes"
  | "prescricoes_manuais"
  | "solicitacoes_exames"
  | "ciclos_analises"
  | "auditorias_laudo"
  | "relatorios_modelo"
  | "plano_alimentar"
  | "rascunho_nova_analise"
  | "relatorios_conjuntos"
  | "perfis_leitura_laboratorios"
  | "objetivos_paciente"
  | "objetivos_analises"
  | "edicoes_resultados"
>;

export const CAMPOS_ANAMNESE: { chave: ChaveAnamneseResumida; rotulo: string; dica: string }[] = [
  { chave: "queixas_principais", rotulo: "Queixas principais", dica: "Ex.: cansaço, queda de cabelo, intestino preso" },
  { chave: "historia_clinica", rotulo: "História clínica", dica: "Diagnósticos, cirurgias, histórico relevante" },
  { chave: "medicamentos_em_uso", rotulo: "Medicamentos em uso", dica: "Nome e dose, se souber" },
  { chave: "suplementos_em_uso", rotulo: "Suplementos em uso", dica: "O que já toma hoje" },
  { chave: "alergias", rotulo: "Alergias", dica: "Medicamentos, alimentos, outros" },
  { chave: "habitos_sono_intestino", rotulo: "Hábitos, sono e intestino", dica: "Sono, atividade física, funcionamento intestinal" },
  { chave: "objetivo", rotulo: "Objetivo", dica: "O que a pessoa busca com o acompanhamento" },
];

export type Paciente = {
  id: string;
  user_id: string;
  nome: string;
  data_nascimento: string | null;
  sexo: string | null;
  telefone: string | null;
  email: string | null;
  observacoes: string | null;
  anamnese: Partial<Anamnese> | null;
  created_at: string;
  updated_at: string;
};

export type DadosPaciente = {
  nome: string;
  data_nascimento: string | null;
  sexo: string | null;
  telefone: string | null;
  email: string | null;
  observacoes: string | null;
  anamnese: Anamnese;
};

export type Analise = {
  id: string;
  user_id: string;
  paciente_id: string;
  data_coleta: string | null;
  laboratorio: string | null;
  servicos: string[];
  status: string;
  relatorio_texto: string | null;
  created_at: string;
  updated_at: string;
};

export type ResultadoAnalise = {
  id: string;
  user_id: string;
  analise_id: string;
  marcador_id: string;
  valor: number | null;
  valor_texto: string | null;
  unidade: string | null;
  created_at: string;
};

/** Resultado ainda não salvo, durante o lançamento/conferência. */
export type ResultadoLancado = {
  marcador_id: string;
  valor: number | null;
  valor_texto: string | null;
  unidade: string;
};

/**
 * Cinco itens separados (redesenho de 30/12/2026): Plano Alimentar
 * e Suplementação Oral não são mais um item só. Análises e
 * rascunhos antigos guardam o id "plano", que significava os dois
 * juntos; `normalizarServicos` expande esse id legado para os dois
 * itens novos, sem apagar nem esconder nada do que já foi gerado.
 */
export const SERVICOS_ANALISE = [
  {
    id: "exame",
    titulo: "Análise de Exame Laboratorial",
    texto: "Um exame por vez, conferido item a item.",
  },
  {
    id: "plano_alimentar",
    titulo: "Plano Alimentar",
    texto: "Plano a partir dos alimentos usuais.",
  },
  {
    id: "suplementacao_oral",
    titulo: "Suplementação Oral",
    texto: "Sugestões orais para a sua avaliação.",
  },
  {
    id: "injetavel",
    titulo: "Suplementação Injetável",
    texto: "Protocolo injetável personalizado.",
  },
  {
    id: "peptideos",
    titulo: "Peptídeos",
    texto: "Peptídeos personalizados e monitoramento.",
  },
] as const;

export type ServicoAnaliseId = (typeof SERVICOS_ANALISE)[number]["id"];

/** Id legado: antes de 30/12/2026, "plano" era plano + oral juntos. */
export const SERVICO_LEGADO_PLANO = "plano";

export function rotuloServico(id: string): string {
  if (id === SERVICO_LEGADO_PLANO) return "Plano Alimentar + Suplementação Oral";
  return SERVICOS_ANALISE.find((s) => s.id === id)?.titulo ?? id;
}

/** Só serviços conhecidos, sem repetir, na ordem dos cartões. */
export function normalizarServicos(ids: readonly string[] | null | undefined): string[] {
  const pedidos = new Set(ids ?? []);
  if (pedidos.has(SERVICO_LEGADO_PLANO)) {
    pedidos.add("plano_alimentar");
    pedidos.add("suplementacao_oral");
  }
  return SERVICOS_ANALISE.map((s) => s.id).filter((id) => pedidos.has(id));
}

/** Rótulos já separados: o item legado aparece como os dois itens. */
export function rotulosServicos(ids: readonly string[] | null | undefined): string[] {
  return normalizarServicos(ids).map(rotuloServico);
}

/**
 * Objetivos marcáveis da paciente (lista pedida por ela em
 * 30/12/2026, do tipo da tela de referência, em palavras nossas).
 * Marcar objetivo orienta a leitura e o relatório; não prescreve.
 */
export const OBJETIVOS_PACIENTE = [
  { id: "perda-de-peso", rotulo: "Perda de peso" },
  { id: "ganho-de-massa-magra", rotulo: "Ganho de massa magra" },
  { id: "definicao-muscular", rotulo: "Definição muscular" },
  { id: "manutencao-de-peso", rotulo: "Manutenção de peso" },
  { id: "performance-esportiva", rotulo: "Performance esportiva" },
  { id: "saude-geral-longevidade", rotulo: "Saúde geral e longevidade" },
  { id: "controle-glicemico", rotulo: "Controle glicêmico" },
  { id: "saude-intestinal", rotulo: "Saúde intestinal" },
  { id: "desinflamacao", rotulo: "Desinflamação" },
  { id: "energia-disposicao", rotulo: "Energia e disposição" },
  { id: "imunidade", rotulo: "Imunidade" },
  { id: "saude-hormonal", rotulo: "Saúde hormonal" },
  { id: "melhora-do-sono", rotulo: "Melhora do sono" },
  { id: "saude-mental-cognitiva", rotulo: "Saúde mental e cognitiva" },
  { id: "detoxificacao", rotulo: "Detoxificação" },
  { id: "saude-cardiovascular", rotulo: "Saúde cardiovascular" },
  { id: "antienvelhecimento", rotulo: "Antienvelhecimento" },
  { id: "saude-da-pele", rotulo: "Saúde da pele" },
  { id: "saude-capilar", rotulo: "Saúde capilar" },
  { id: "fertilidade", rotulo: "Fertilidade" },
] as const;

export function normalizarObjetivos(ids: readonly string[] | null | undefined): string[] {
  const pedidos = new Set(ids ?? []);
  return OBJETIVOS_PACIENTE.map((o) => o.id).filter((id) => pedidos.has(id));
}

export function rotuloObjetivo(id: string): string {
  return OBJETIVOS_PACIENTE.find((o) => o.id === id)?.rotulo ?? id;
}

export function rotulosObjetivos(ids: readonly string[] | null | undefined): string[] {
  return normalizarObjetivos(ids).map(rotuloObjetivo);
}

export function anamneseCompleta(anamnese: Partial<Anamnese> | null | undefined): Anamnese {
  return { ...ANAMNESE_VAZIA, ...(anamnese ?? {}) };
}

/** Seções da anamnese completa com ao menos uma resposta, para resumos. */
export function secoesAnamnesePreenchidas(
  anamnese: Partial<Anamnese> | null | undefined,
): { titulo: string; respondidas: number; total: number }[] {
  return progressoAnamnese(anamnese?.completa).secoes.filter((secao) => secao.respondidas > 0);
}

/** Linhas preenchidas da anamnese, para resumo na tela e no relatório. */
export function resumoAnamnese(
  anamnese: Partial<Anamnese> | null | undefined,
): { rotulo: string; texto: string }[] {
  const completa = anamneseCompleta(anamnese);
  return CAMPOS_ANAMNESE.filter((campo) => completa[campo.chave].trim()).map((campo) => ({
    rotulo: campo.rotulo,
    texto: completa[campo.chave].trim(),
  }));
}

export function validarPaciente(dados: DadosPaciente): string | null {
  if (!dados.nome.trim()) return "Informe o nome da pessoa.";
  if (dados.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email.trim())) {
    return "Confira o e-mail: ele parece incompleto.";
  }
  if (dados.data_nascimento) {
    const data = new Date(`${dados.data_nascimento}T00:00:00`);
    if (Number.isNaN(data.getTime())) return "Confira a data de nascimento.";
    if (data.getTime() > Date.now()) return "A data de nascimento não pode estar no futuro.";
  }
  return null;
}

export function prepararPaciente(dados: DadosPaciente): DadosPaciente {
  const aparar = (valor: string | null) => {
    const texto = valor?.trim();
    return texto ? texto : null;
  };
  return {
    nome: dados.nome.trim(),
    data_nascimento: dados.data_nascimento || null,
    sexo: aparar(dados.sexo),
    telefone: aparar(dados.telefone),
    email: aparar(dados.email),
    observacoes: aparar(dados.observacoes),
    anamnese: {
      ...Object.fromEntries(
        CAMPOS_ANAMNESE.map((campo) => [
          campo.chave,
          anamneseCompleta(dados.anamnese)[campo.chave].trim(),
        ]),
      ),
      ...(dados.anamnese.completa ? { completa: dados.anamnese.completa } : {}),
      ...(dados.anamnese.cadastro ? { cadastro: dados.anamnese.cadastro } : {}),
      ...(dados.anamnese.prontuario_evolucoes
        ? { prontuario_evolucoes: dados.anamnese.prontuario_evolucoes }
        : {}),
      ...(dados.anamnese.prescricoes_manuais
        ? { prescricoes_manuais: dados.anamnese.prescricoes_manuais }
        : {}),
      ...(dados.anamnese.solicitacoes_exames
        ? { solicitacoes_exames: dados.anamnese.solicitacoes_exames }
        : {}),
      ...(dados.anamnese.ciclos_analises
        ? { ciclos_analises: dados.anamnese.ciclos_analises }
        : {}),
      ...(dados.anamnese.auditorias_laudo
        ? { auditorias_laudo: dados.anamnese.auditorias_laudo }
        : {}),
      ...(dados.anamnese.relatorios_modelo
        ? { relatorios_modelo: dados.anamnese.relatorios_modelo }
        : {}),
      ...(dados.anamnese.plano_alimentar
        ? { plano_alimentar: dados.anamnese.plano_alimentar }
        : {}),
      ...(dados.anamnese.rascunho_nova_analise
        ? { rascunho_nova_analise: dados.anamnese.rascunho_nova_analise }
        : {}),
      ...(dados.anamnese.relatorios_conjuntos
        ? { relatorios_conjuntos: dados.anamnese.relatorios_conjuntos }
        : {}),
      ...(dados.anamnese.perfis_leitura_laboratorios
        ? { perfis_leitura_laboratorios: dados.anamnese.perfis_leitura_laboratorios }
        : {}),
      ...(dados.anamnese.edicoes_resultados
        ? { edicoes_resultados: dados.anamnese.edicoes_resultados }
        : {}),
      ...(dados.anamnese.objetivos_paciente
        ? { objetivos_paciente: normalizarObjetivos(dados.anamnese.objetivos_paciente) }
        : {}),
      ...(dados.anamnese.objetivos_analises
        ? { objetivos_analises: dados.anamnese.objetivos_analises }
        : {}),
    } as Anamnese,
  };
}

/**
 * Converte o valor digitado em número, aceitando vírgula decimal e
 * ponto de milhar ("5.000" = 5000; "4,5" e "4.5" = 4.5).
 */
export function analisarNumero(texto: string): number | null {
  const bruto = texto.trim().replace(/\s/g, "");
  if (!bruto) return null;
  const limpo = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(bruto)
    ? bruto.replace(/\./g, "").replace(",", ".")
    : bruto.replace(",", ".");
  const numero = Number(limpo);
  return Number.isFinite(numero) ? numero : null;
}

export function formatarNumero(numero: number): string {
  return numero.toLocaleString("pt-BR", { maximumFractionDigits: 4 });
}

export function formatarData(iso: string | null | undefined): string {
  if (!iso) return "—";
  const data = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(data.getTime())) return iso;
  return data.toLocaleDateString("pt-BR");
}

export function idadeEmAnos(dataNascimento: string | null | undefined): number | null {
  if (!dataNascimento) return null;
  const nascimento = new Date(`${dataNascimento}T00:00:00`);
  if (Number.isNaN(nascimento.getTime())) return null;
  const hoje = new Date();
  let idade = hoje.getFullYear() - nascimento.getFullYear();
  const aniversario = new Date(hoje.getFullYear(), nascimento.getMonth(), nascimento.getDate());
  if (hoje < aniversario) idade -= 1;
  return idade >= 0 ? idade : null;
}

/**
 * Aviso de valor possivelmente absurdo ou unidade trocada: compara
 * com a faixa-base conhecida (laboratorial, funcional ou referência
 * impressa) e avisa quando o valor está ordens de grandeza fora.
 * É só um alerta para conferir — nunca bloqueia o lançamento.
 */
export function avisoValorAbsurdo(marcador: Marcador, valor: number): string | null {
  if (valor < 0) {
    return "Valor negativo: confira se não foi erro de digitação.";
  }
  const ref = marcador.referencia_relatorio;
  const teto =
    marcador.faixa_laboratorial?.max ??
    marcador.faixa_governante?.max ??
    marcador.faixa_funcional?.max ??
    ref.max ??
    ref.valor;
  const piso =
    marcador.faixa_laboratorial?.min ?? marcador.faixa_governante?.min ?? marcador.faixa_funcional?.min ?? ref.min;
  if (teto !== undefined && teto > 0 && valor > teto * 20) {
    return `Valor muito acima do esperado para ${marcador.nome} em ${marcador.unidade_padrao}: confira a unidade do laudo e a digitação.`;
  }
  if (piso !== undefined && piso > 0 && valor > 0 && valor < piso / 50) {
    return `Valor muito abaixo do esperado para ${marcador.nome} em ${marcador.unidade_padrao}: confira a unidade do laudo e a digitação.`;
  }
  if (valor === 0) {
    return "Valor zero: confira se o laudo traz mesmo 0 ou se é resultado qualitativo.";
  }
  return null;
}

export type SituacaoResultado =
  | "dentro_funcional"
  | "fora_funcional"
  | "fora_laboratorial"
  | "dentro_normal"
  | "fora_normal"
  | "faixa_pendente"
  | "qualitativo";

export type LeituraResultado = {
  situacao: SituacaoResultado;
  titulo: string;
  texto: string;
  quartil: number | null;
  rotuloQuartil: string | null;
};

/**
 * Leitura de um resultado lançado, sem diagnóstico. Com faixa
 * funcional definida, compara laboratorial × funcional; sem ela,
 * diz "faixa funcional pendente" e usa a referência impressa só
 * como posição (quartil), rotulada.
 */
export function lerResultado(
  marcador: Marcador,
  resultado: { valor: number | null; valor_texto: string | null; unidade: string | null },
  contextoCiclo?: ContextoCicloAnalise | null,
  sexo?: string | null,
  idade?: number | null,
): LeituraResultado {
  // Faixas por contexto (lote Pujol): fase/menopausa vêm do passo
  // DUM obrigatório; idade, do cadastro. Sem contexto, não governa.
  const contextoFaixa = contextoCiclo
    ? { situacao: contextoCiclo.situacao, fase: contextoCiclo.fase, idade: idade ?? null }
    : idade != null
      ? { idade }
      : null;
  if (marcador.tipo_resultado !== "quantitativo" || resultado.valor === null) {
    const esperado =
      marcador.referencia_relatorio.esperado ?? marcador.referencia_relatorio.texto;
    const lancado = resultado.valor_texto?.trim() || "—";
    const confere = normalizar(lancado) === normalizar(esperado);
    return {
      situacao: "qualitativo",
      titulo: confere
        ? "Resultado igual ao esperado no relatório"
        : "Resultado diferente do esperado no relatório",
      texto: `Resultado lançado: ${lancado}. Esperado na referência impressa: ${esperado} (a confirmar contra o laudo). Faixa funcional pendente de definição com fonte.`,
      quartil: null,
      rotuloQuartil: null,
    };
  }

  const valor = resultado.valor;
  const unidade = resultado.unidade || marcador.unidade_padrao;
  const leitura = lerValor(marcador, valor, contextoCiclo ?? null, sexo, idade);
  const funcional = marcador.faixa_funcional;
  const laboratorial = marcador.faixa_laboratorial;
  const governante = faixaGovernantePara(marcador, sexo, contextoFaixa);

  if (governante && governante.estado === "provisoria") {
    const dentro =
      (governante.min === null || valor >= governante.min) &&
      (governante.max === null || valor <= governante.max);
    return {
      situacao: dentro ? "dentro_funcional" : "fora_funcional",
      titulo: leitura?.titulo ?? (dentro ? "Dentro da integrativa provisória" : "Fora da integrativa provisória"),
      texto: `${formatarNumero(valor)} ${unidade}. Faixa governando a leitura: ${textoFaixaGovernante(marcador, sexo, contextoFaixa)}. Referência impressa no relatório: ${marcador.referencia_relatorio.texto} (a confirmar contra o laudo).`,
      quartil: leitura?.quartil ?? null,
      rotuloQuartil: leitura?.textoDirecional ?? null,
    };
  }

  const faixaAnalise = faixaAnalisePara(marcador, sexo, contextoFaixa);
  if (faixaAnalise?.tipo === "normal_livros") {
    const dentro = (faixaAnalise.min === null || valor >= faixaAnalise.min) && (faixaAnalise.max === null || valor <= faixaAnalise.max);
    return {
      situacao: dentro ? "dentro_normal" : "fora_normal",
      titulo: leitura?.titulo ?? (dentro ? "Dentro da referência normal" : "Fora da referência normal"),
      texto: `${formatarNumero(valor)} ${unidade}. Sem integrativa cadastrada, faixa da leitura: ${textoFaixaAnalise(marcador, sexo, contextoFaixa)}.`,
      quartil: leitura?.quartil ?? null,
      rotuloQuartil: leitura?.textoDirecional ?? null,
    };
  }

  if (funcional && laboratorial) {
    const dentroFuncional = valor >= funcional.min && valor <= funcional.max;
    const dentroLab = valor >= laboratorial.min && valor <= laboratorial.max;
    return {
      situacao: dentroFuncional
        ? "dentro_funcional"
        : dentroLab
          ? "fora_funcional"
          : "fora_laboratorial",
      titulo: leitura?.titulo ?? "",
      texto: `${formatarNumero(valor)} ${unidade}. Faixa laboratorial ${formatarNumero(laboratorial.min)}–${formatarNumero(laboratorial.max)} ${laboratorial.unidade}; faixa funcional ${formatarNumero(funcional.min)}–${formatarNumero(funcional.max)} ${funcional.unidade} (fonte: ${funcional.fonte}).`,
      quartil: leitura?.quartil ?? null,
      rotuloQuartil: leitura?.textoDirecional ?? null,
    };
  }

  return {
    situacao: "faixa_pendente",
    titulo: "Faixa funcional pendente",
    texto: `${formatarNumero(valor)} ${unidade}. Referência impressa no relatório: ${marcador.referencia_relatorio.texto} (a confirmar contra o laudo). ${marcador.faixa_governante ? `Há faixa integrativa provisória por sexo (${marcador.faixa_governante.texto_original}; ${marcador.faixa_governante.rotulo}), mas sem o sexo conhecido ela não governa esta leitura.` : "Faixa funcional pendente: aguarda definição clínica com fonte — nenhuma leitura de ideal é inventada."}`,
    quartil: leitura?.quartil ?? null,
    rotuloQuartil: leitura?.textoDirecional ?? null,
  };
}

export type ItemRelatorio = {
  marcador: Marcador;
  resultado: ResultadoLancado;
  leitura: LeituraResultado;
};

/**
 * Texto inicial do relatório, gerado para a proprietária editar:
 * correlaciona só as queixas com marcadores alterados e lista os resultados por grupo, sem prescrição.
 */
export function gerarTextoRelatorio(params: {
  paciente: Paciente;
  servicos: string[];
  dataColeta: string | null;
  laboratorio: string | null;
  itens: ItemRelatorio[];
  contextoCiclo?: ContextoCicloAnalise | null;
  objetivos?: string[];
}): string {
  const { paciente, servicos, dataColeta, laboratorio, itens, contextoCiclo, objetivos } = params;
  const linhas: string[] = [];
  linhas.push(`Análise laboratorial — ${paciente.nome}`);
  const contexto = [
    dataColeta ? `Coleta em ${formatarData(dataColeta)}` : null,
    laboratorio ? `Laboratório: ${laboratorio}` : null,
    servicos.length
      ? `Itens: ${rotulosServicos(servicos).join("; ")}`
      : null,
    objetivos?.length
      ? `Objetivos: ${rotulosObjetivos(objetivos).join("; ")}`
      : null,
  ].filter(Boolean);
  if (contexto.length) linhas.push(contexto.join(" · "));
  const resumoCiclo = resumoContextoCiclo(contextoCiclo ?? null);
  if (resumoCiclo) linhas.push(resumoCiclo);
  linhas.push("");

  const foraFuncional = itens.filter((item) => item.leitura.situacao === "fora_funcional");
  const foraLab = itens.filter((item) => ["fora_laboratorial", "fora_normal"].includes(item.leitura.situacao));
  const pendentes = itens.filter((item) => item.leitura.situacao === "faixa_pendente");
  const dentro = itens.filter((item) => item.leitura.situacao === "dentro_funcional");
  linhas.push("Resumo da leitura:");
  linhas.push(
    `- ${itens.length} marcador(es) lançado(s): ${dentro.length} dentro da faixa funcional definida, ${foraFuncional.length} dentro do laboratório mas fora da faixa funcional, ${foraLab.length} fora da faixa laboratorial e ${pendentes.length} com faixa funcional pendente de definição.`,
  );
  const queixas = anamneseCompleta(paciente.anamnese).queixas_principais.trim();
  if (queixas && (foraFuncional.length || foraLab.length)) {
    const nomes = [...foraLab, ...foraFuncional]
      .map((item) => item.marcador.nome)
      .join(", ");
    linhas.push(
      `- As queixas relatadas (${queixas}) conversam com os marcadores alterados — ${nomes} —, pontos a acompanhar na conduta.`,
    );
  }
  linhas.push("");
  linhas.push("Marcador a marcador:");
  let grupoAtual = "";
  const ordenados = [...itens].sort((a, b) =>
    a.marcador.grupo === b.marcador.grupo
      ? a.marcador.nome.localeCompare(b.marcador.nome, "pt-BR")
      : a.marcador.grupo.localeCompare(b.marcador.grupo, "pt-BR"),
  );
  for (const item of ordenados) {
    if (item.marcador.grupo !== grupoAtual) {
      grupoAtual = item.marcador.grupo;
      linhas.push(`\n${grupoAtual}:`);
    }
    linhas.push(`- ${item.marcador.nome}: ${item.leitura.texto}`);
    if (item.leitura.rotuloQuartil) {
      linhas.push(`  Quartil direcional: ${item.leitura.rotuloQuartil}`);
    }
    const contextoHormonio = contextoHormonioNaAnalise(
      item.marcador.id,
      contextoCiclo ?? null,
    );
    if (contextoHormonio) linhas.push(`  Contexto do ciclo: ${contextoHormonio}`);
  }
  const razoes = calcularRazoes(
    itens.map((item) => item.resultado),
    (marcadorId) => buscarMarcador(marcadorId)?.unidade_padrao ?? "",
  );
  if (razoes.length) {
    linhas.push("");
    linhas.push("Razões calculadas da mesma coleta:");
    for (const razao of razoes) linhas.push(`- ${razao.texto}`);
  }
  linhas.push("");
  linhas.push(
    "Observações: leitura com olhar funcional (Saúde Integrativa e quartis como leitura posicional), sem substituir a avaliação clínica. Ativos e protocolos relacionados na tela são sugestões para avaliação, não prescrição automática.",
  );
  return linhas.join("\n");
}
