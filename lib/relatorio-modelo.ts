import { buscarAtivo, rotuloVia } from "@/lib/ativos";
import {
  montarComparativoCompleto,
  type ComparativoCompleto,
  type LinhaComparativoCompleta,
} from "@/lib/comparativo";
import {
  anamneseCompleta,
  formatarData,
  formatarNumero,
  idadeEmAnos,
  lerResultado,
  normalizarObjetivos,
  normalizarServicos,
  rotulosObjetivos,
  rotulosServicos,
  type Analise,
  type Paciente,
  type ResultadoAnalise,
} from "@/lib/fase-b";
import { buscarMarcador, faixaAnalisePara, type Marcador } from "@/lib/marcadores";
import { contextoCicloDaAnalise } from "@/lib/ciclo";
import { textoPlanoAlimentar } from "@/lib/plano-alimentar";
import { sugestaoMuriloRelatorio } from "@/lib/modelo-murilo-intestinal";
import {
  camadaDaSugestao,
  montarSugestoesPiramide,
  type CamadaPiramide,
} from "@/lib/modelos-gabriel-carvalho";
import { linhasSistemasAlterados } from "@/lib/matriz-sistemas";
import { linhasCorrelacaoQrm } from "@/lib/qrm";

/**
 * Relatório modelo editável — Fase 3 do relatório comparativo,
 * aprovada pela proprietária em 23/12/2026.
 *
 * O texto nasce por regras sobre números já confirmados no sistema:
 * cada alerta cita o critério visível que o gerou. Sem diagnóstico,
 * sem meta sem fonte e sem prescrição/dose automática. A tabela
 * evolutiva é montada dos dados e não é editável; só as seções de
 * texto são editáveis, então editar texto nunca altera um número.
 */

export type ConfigDocumento = {
  cabecalho_nome: string;
  cabecalho_subtitulo: string;
  cabecalho_contato: string;
  profissional_nome: string;
  registro_profissional: string;
  assinatura_texto: string;
};

export const CONFIG_DOCUMENTO_PADRAO: ConfigDocumento = {
  cabecalho_nome: "NutriExpert — Nutrição Funcional",
  cabecalho_subtitulo: "Seus exames, com o seu olhar funcional",
  cabecalho_contato: "",
  profissional_nome: "",
  registro_profissional: "",
  assinatura_texto: "",
};

export function normalizarConfigDocumento(
  valor: Partial<ConfigDocumento> | null | undefined,
): ConfigDocumento {
  return {
    cabecalho_nome: valor?.cabecalho_nome?.trim() || CONFIG_DOCUMENTO_PADRAO.cabecalho_nome,
    cabecalho_subtitulo:
      valor?.cabecalho_subtitulo?.trim() || CONFIG_DOCUMENTO_PADRAO.cabecalho_subtitulo,
    cabecalho_contato: valor?.cabecalho_contato?.trim() ?? "",
    profissional_nome: valor?.profissional_nome?.trim() ?? "",
    registro_profissional: valor?.registro_profissional?.trim() ?? "",
    assinatura_texto: valor?.assinatura_texto?.trim() ?? "",
  };
}

export const SECOES_RELATORIO_MODELO = [
  { id: "alertas", titulo: "Resumo clínico e principais alertas" },
  { id: "analise_integrada", titulo: "Análise integrada" },
  { id: "pontos_medica", titulo: "Conduta proposta" },
  { id: "sugestoes_suplementacao", titulo: "Suplementação oral" },
  { id: "injetaveis", titulo: "Injetáveis" },
  { id: "peptideos", titulo: "Peptídeos" },
  { id: "plano_alimentar", titulo: "Plano alimentar" },
  { id: "reavaliacao", titulo: "Reavaliação" },
] as const;

export type SecaoRelatorioModelo = (typeof SECOES_RELATORIO_MODELO)[number]["id"];

/** Seções que cada serviço escolhido coloca no relatório. */
export const SECOES_POR_SERVICO: Record<string, SecaoRelatorioModelo[]> = {
  exame: ["alertas", "analise_integrada", "pontos_medica", "reavaliacao"],
  plano_alimentar: ["plano_alimentar"],
  suplementacao_oral: ["sugestoes_suplementacao"],
  injetavel: ["injetaveis"],
  peptideos: ["peptideos"],
  // Legado: "plano" era plano + oral juntos; análise antiga
  // continua mostrando as duas seções, nada some.
  plano: ["sugestoes_suplementacao", "plano_alimentar"],
};

/**
 * Seções do relatório conforme os serviços marcados, na ordem do
 * modelo. Análise antiga sem serviço marcado mantém todas, para
 * nenhum texto já salvo sumir.
 */
export function secoesDoRelatorio(
  servicos: readonly string[] | null | undefined,
): SecaoRelatorioModelo[] {
  const escolhidos = normalizarServicos(servicos);
  // Sem serviço nenhum marcado (análise antiga) mantém todas; com
  // serviço marcado mas desconhecido, nenhuma seção é liberada —
  // mostrar tudo seria entregar o que ela não escolheu.
  if ((servicos ?? []).length === 0)
    return SECOES_RELATORIO_MODELO.map((s) => s.id);
  const incluidas = new Set(escolhidos.flatMap((id) => SECOES_POR_SERVICO[id]));
  return SECOES_RELATORIO_MODELO.map((s) => s.id).filter((id) => incluidas.has(id));
}
export type SecoesRelatorioModelo = Record<SecaoRelatorioModelo, string>;

export type EmissaoRelatorioModelo = {
  em: string;
  canal: "pdf_impressao" | "whatsapp" | "email";
  versao: number;
};

export type RelatorioModeloSalvo = {
  analise_id: string;
  versao: number;
  gerado_em: string;
  atualizado_em: string;
  /** Texto gerado por regras na última geração (base p/ detectar edição). */
  secoes_base: SecoesRelatorioModelo;
  /** Texto vigente, com as edições dela. */
  secoes: SecoesRelatorioModelo;
  emissoes?: EmissaoRelatorioModelo[];
};

export type ClasseValorRelatorio = "fora" | "limite" | "dentro" | "neutro";

export type LinhaTabelaModelo = {
  marcadorId: string;
  nome: string;
  unidade: string;
  /** Só os números da faixa, sem fonte nem rótulo técnico. */
  faixaTexto: string;
  /** Valor por analise_id; ausência vira "—" na tela. */
  valores: Record<string, { texto: string; classe: ClasseValorRelatorio }>;
  /** Leitura curta: tendência entre datas ou posição na faixa. */
  leitura: string;
  classeLeitura: ClasseValorRelatorio;
};

export type RelatorioModeloGerado = {
  pacienteNome: string;
  contextoPaciente: string;
  periodoTexto: string;
  servicosTexto: string;
  objetivosTexto: string;
  comparativo: ComparativoCompleto;
  gruposTabela: { grupo: string; linhas: LinhaTabelaModelo[] }[];
  secoesBase: SecoesRelatorioModelo;
};

function dataAnalise(analise: Analise): string {
  return analise.data_coleta ?? analise.created_at;
}

/**
 * Coletas que entram no relatório desta análise: ela e as anteriores
 * (um relatório antigo não passa a incluir coleta futura sozinho).
 */
export function analisesAteAtual(analises: Analise[], atual: Analise): Analise[] {
  const ordenadas = [...analises].sort(
    (a, b) =>
      dataAnalise(a).localeCompare(dataAnalise(b)) || a.created_at.localeCompare(b.created_at),
  );
  const indice = ordenadas.findIndex((a) => a.id === atual.id);
  return indice === -1 ? [atual] : ordenadas.slice(0, indice + 1);
}


/** Limites numéricos da faixa que governa a leitura, sem fonte. */
export function limitesFaixaLimpa(
  marcador: Marcador,
  sexo?: string | null,
): { min: number | null; max: number | null; unidade: string } | null {
  // Integrativa primeiro; sem ela, melhor normal conferida dos livros.
  const faixaAnalise = faixaAnalisePara(marcador, sexo);
  if (faixaAnalise) return { min: faixaAnalise.min, max: faixaAnalise.max, unidade: faixaAnalise.unidade };
  if (marcador.faixa_laboratorial) {
    return { ...marcador.faixa_laboratorial };
  }
  const ref = marcador.referencia_relatorio;
  if (ref.min !== undefined || ref.max !== undefined) {
    return { min: ref.min ?? null, max: ref.max ?? null, unidade: marcador.unidade_padrao };
  }
  return null;
}

/** Faixa em números limpos para a tabela do relatório. */
export function faixaLimpaTexto(marcador: Marcador, sexo?: string | null): string {
  const limites = limitesFaixaLimpa(marcador, sexo);
  if (limites) {
    const unidade = limites.unidade ? ` ${limites.unidade}` : "";
    if (limites.min !== null && limites.max !== null)
      return `${formatarNumero(limites.min)}–${formatarNumero(limites.max)}${unidade}`;
    if (limites.max !== null) return `< ${formatarNumero(limites.max)}${unidade}`;
    if (limites.min !== null) return `> ${formatarNumero(limites.min)}${unidade}`;
  }
  if (marcador.faixa_governante?.texto_original) return marcador.faixa_governante.texto_original;
  const texto = marcador.referencia_relatorio.texto?.trim() ?? "";
  return texto && texto.length <= 40 ? texto : "—";
}

/** Posição curta do valor: abaixo, acima ou dentro da faixa. */
export function posicaoLimpa(
  marcador: Marcador,
  valor: number,
  sexo?: string | null,
): { texto: string; classe: ClasseValorRelatorio } {
  const limites = limitesFaixaLimpa(marcador, sexo);
  if (!limites) return { texto: "—", classe: "neutro" };
  if (limites.min !== null && valor < limites.min) return { texto: "Abaixo", classe: "fora" };
  if (limites.max !== null && valor > limites.max) return { texto: "Acima", classe: "fora" };
  return { texto: "Dentro", classe: "dentro" };
}

/**
 * Termos técnicos que nunca saem no relatório baixado: fontes,
 * conferência, provisória, pendência e afins ficam só na tela,
 * na aba de detalhes. A proprietária pediu o PDF limpo.
 */
export const TERMOS_FORA_DO_PDF = [
  "provisóri",
  "provisori",
  "pendente",
  "pendência",
  "pendencia",
  "candidata",
  "conferência",
  "conferencia",
  "a confirmar",
  "aguardando sua revisão",
  "aguardando a sua revisão",
  "critério",
  "criterio",
  "fonte",
  "referência impressa",
  "faixa governando",
  "ryuza",
  "sara health",
  "quartil",
  // Dump de anamnese nunca vai ao relatório baixado (30/12/2026):
  // só a correlação queixas × alterados, em frase curta.
  "queixas principais:",
  "história clínica",
  "historia clinica",
  "medicamentos em uso:",
  "suplementos em uso:",
  "alergias:",
  "hábitos, sono e intestino:",
  "habitos, sono e intestino:",
  "objetivo:",
  "saúde da mulher (anamnese",
  "anamnese resumida",
  "anamnese completa",
  // Correção 30/12/2026: conduta pronta para avaliação dela, sem
  // deixar para o médico; anamnese nunca aparece no relatório —
  // só a correlação queixas × marcadores alterados.
  "alinhar conduta",
  "equipe médica",
  "equipe medica",
  "encaminhamento",
  "anamnese",
] as const;

/**
 * Limpa texto de relatório (novo, antigo ao abrir ou regenerado):
 * remove dump/resumo de anamnese e a frase de deixar a conduta
 * para o médico, preservando o restante — inclusive edição manual
 * dela. A correlação queixas × marcadores alterados fica.
 */
export function limparTextoRelatorio(texto: string): string {
  const linhas: string[] = [];
  let pulandoBlocoAnamnese = false;
  for (const linhaOriginal of texto.split("\n")) {
    let linha = linhaOriginal
      .replace(/\s*[—-]\s*alinhar conduta com a equipe médica\.?/gi, " — conduta proposta para sua avaliação.")
      .replace(/alinhar conduta com a equipe médica/gi, "conduta proposta para sua avaliação")
      .replace(/alinhar conduta com a equipe medica/gi, "conduta proposta para sua avaliação")
      .replace(/pontos para conduta e encaminhamento/gi, "Conduta proposta")
      .replace(/sem pontos de encaminhamento nesta coleta\.?/gi, "Sem marcadores fora da faixa para conduta nesta coleta.");
    const baixa = linha.toLowerCase().trim();
    if (/^(anamnese( resumida| completa)?|resumo da anamnese)\s*:?\s*$/.test(baixa)) {
      pulandoBlocoAnamnese = true;
      continue;
    }
    if (pulandoBlocoAnamnese) {
      if (!baixa) { pulandoBlocoAnamnese = false; continue; }
      // Linha de correlação encerra o bloco e fica.
      if (!/queixas relatadas|queixas e marcadores/.test(baixa)) continue;
      pulandoBlocoAnamnese = false;
    }
    if (TERMOS_FORA_DO_PDF.some((termo) => baixa.includes(termo))) continue;
    linhas.push(linha);
  }
  return linhas.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** Remove linhas técnicas de um texto antes de imprimir/baixar. */
export function limparTextoParaPdf(texto: string): string {
  return limparTextoRelatorio(texto);
}

function nomeComUnidade(nome: string, unidade: string): string {
  return unidade && !nome.toLowerCase().includes(unidade.toLowerCase())
    ? `${nome} (${unidade})`
    : nome;
}

function tendenciaCurta(linha: LinhaComparativoCompleta): { texto: string; classe: ClasseValorRelatorio } {
  const variacao = linha.variacaoTotal;
  if (!variacao) return { texto: "—", classe: "neutro" };
  const pct =
    variacao.percentual !== null
      ? ` ${variacao.percentual > 0 ? "+" : ""}${formatarNumero(Math.round(variacao.percentual * 10) / 10)}%`
      : "";
  switch (variacao.leitura) {
    case "melhorou":
      return { texto: `Melhorou${pct}`, classe: "dentro" };
    case "piorou":
      return { texto: `Piorou${pct}`, classe: "fora" };
    case "estavel":
      return { texto: "Estável", classe: "neutro" };
    default:
      return { texto: pct.trim() || "—", classe: "neutro" };
  }
}

function linhaDeComparativo(
  linha: LinhaComparativoCompleta,
  sexo?: string | null,
): LinhaTabelaModelo {
  const marcador = buscarMarcador(linha.marcadorId);
  const valores: LinhaTabelaModelo["valores"] = {};
  for (const ponto of linha.pontos) {
    valores[ponto.analiseId] = {
      texto:
        ponto.valor !== null ? formatarNumero(ponto.valor) : (ponto.valorTexto ?? "—"),
      classe:
        ponto.valor !== null && marcador
          ? posicaoLimpa(marcador, ponto.valor, sexo).classe
          : "neutro",
    };
  }
  const tendencia = tendenciaCurta(linha);
  return {
    marcadorId: linha.marcadorId,
    nome: nomeComUnidade(linha.nome, linha.unidade),
    unidade: linha.unidade,
    faixaTexto: marcador ? faixaLimpaTexto(marcador, sexo) : "—",
    valores,
    leitura: tendencia.texto,
    classeLeitura: tendencia.classe,
  };
}

export function gerarRelatorioModelo(params: {
  paciente: Paciente;
  analise: Analise;
  analises: Analise[];
  resultados: ResultadoAnalise[];
  /**
   * Relatório gerado da seleção dela no histórico: TODAS as análises
   * passadas entram, mesmo duas com a mesma data de coleta. Sem
   * isto, o corte "até a atual" derrubava exame selecionado quando
   * a mais recente empatava em data com outra (30/12/2026).
   */
  incluirTodasAnalises?: boolean;
}): RelatorioModeloGerado {
  const { paciente, analise } = params;
  const analises = params.incluirTodasAnalises
    ? [...new Map(params.analises.map((a) => [a.id, a])).values()].sort(
        (a, b) =>
          dataAnalise(a).localeCompare(dataAnalise(b)) ||
          a.created_at.localeCompare(b.created_at),
      )
    : analisesAteAtual(params.analises, analise);
  const ids = new Set(analises.map((a) => a.id));
  const resultados = params.resultados.filter((r) => ids.has(r.analise_id));
  const comparativo = montarComparativoCompleto({ paciente, analises, resultados });

  // Leitura atual = resultado mais recente de CADA marcador entre as
  // coletas incluídas. No temporal, marcador que só aparece num
  // exame antigo continua analisado — não some porque a última
  // coleta não o tem.
  const ordemAnalise = new Map(analises.map((a, indice) => [a.id, indice]));
  const maisRecentePorMarcador = new Map<string, ResultadoAnalise>();
  for (const resultado of resultados) {
    const anterior = maisRecentePorMarcador.get(resultado.marcador_id);
    if (
      !anterior ||
      (ordemAnalise.get(resultado.analise_id) ?? -1) >=
        (ordemAnalise.get(anterior.analise_id) ?? -1)
    ) {
      maisRecentePorMarcador.set(resultado.marcador_id, resultado);
    }
  }
  const atuais = [...maisRecentePorMarcador.values()];
  const contextoCiclo = contextoCicloDaAnalise(
    paciente.anamnese?.ciclos_analises,
    analise.id,
  );
  const itensAtuais = atuais
    .map((resultado) => {
      const marcador = buscarMarcador(resultado.marcador_id);
      return marcador
        ? { marcador, resultado, leitura: lerResultado(marcador, resultado, contextoCiclo, paciente.sexo, idadeEmAnos(paciente.data_nascimento)) }
        : null;
    })
    .filter((item) => item !== null);

  // Tabela: linhas comparáveis do comparativo + marcadores de uma
  // coleta só, para nenhum número confirmado sumir do modelo.
  const gruposMap = new Map<string, LinhaTabelaModelo[]>();
  const jaNaTabela = new Set<string>();
  for (const grupo of comparativo.grupos) {
    gruposMap.set(grupo.grupo, grupo.linhas.map((l) => linhaDeComparativo(l, paciente.sexo)));
    for (const linha of grupo.linhas) jaNaTabela.add(linha.marcadorId);
  }
  const porMarcador = new Map<string, ResultadoAnalise[]>();
  for (const resultado of resultados) {
    const lista = porMarcador.get(resultado.marcador_id) ?? [];
    lista.push(resultado);
    porMarcador.set(resultado.marcador_id, lista);
  }
  for (const [marcadorId, lista] of porMarcador) {
    if (jaNaTabela.has(marcadorId)) continue;
    const marcador = buscarMarcador(marcadorId);
    if (!marcador) {
      // Resultado confirmado cujo marcador saiu do banco: o número
      // não some do relatório em silêncio — entra com o id e sem faixa.
      const valores: LinhaTabelaModelo["valores"] = {};
      for (const resultado of lista) {
        valores[resultado.analise_id] = {
          texto:
            resultado.valor !== null
              ? formatarNumero(resultado.valor)
              : (resultado.valor_texto ?? "—"),
          classe: "neutro",
        };
      }
      const grupo = gruposMap.get("Outros") ?? [];
      grupo.push({
        marcadorId,
        nome: nomeComUnidade(marcadorId, lista[0]?.unidade ?? ""),
        unidade: lista[0]?.unidade ?? "",
        faixaTexto: "—",
        valores,
        leitura: "—",
        classeLeitura: "neutro",
      });
      gruposMap.set("Outros", grupo);
      continue;
    }
    const valores: LinhaTabelaModelo["valores"] = {};
    let ultimaPosicao: { texto: string; classe: ClasseValorRelatorio } = {
      texto: "—",
      classe: "neutro",
    };
    for (const resultado of lista) {
      const posicao =
        resultado.valor !== null
          ? posicaoLimpa(marcador, resultado.valor, paciente.sexo)
          : { texto: "—", classe: "neutro" as ClasseValorRelatorio };
      ultimaPosicao = posicao;
      valores[resultado.analise_id] = {
        texto:
          resultado.valor !== null
            ? formatarNumero(resultado.valor)
            : (resultado.valor_texto ?? "—"),
        classe: posicao.classe,
      };
    }
    const linha: LinhaTabelaModelo = {
      marcadorId,
      nome: nomeComUnidade(marcador.nome, marcador.unidade_padrao),
      unidade: marcador.unidade_padrao,
      faixaTexto: faixaLimpaTexto(marcador, paciente.sexo),
      valores,
      leitura: ultimaPosicao.texto,
      classeLeitura: ultimaPosicao.classe,
    };
    const grupo = gruposMap.get(marcador.grupo) ?? [];
    grupo.push(linha);
    gruposMap.set(marcador.grupo, grupo);
  }
  const edicoes = paciente.anamnese?.edicoes_resultados ?? {};
  for (const grupo of gruposMap.values()) {
    for (const linha of grupo) {
      const atual = atuais.find((r) => r.marcador_id === linha.marcadorId);
      const edicao = atual ? edicoes[atual.id] : undefined;
      if (edicao?.referencia_texto?.trim()) linha.faixaTexto = edicao.referencia_texto.trim();
      if (edicao?.classificacao?.trim()) linha.leitura = edicao.classificacao.trim();
    }
  }
  const ordemGrupos = comparativo.grupos.map((g) => g.grupo);
  const gruposTabela = [...gruposMap.entries()]
    .sort(
      (a, b) =>
        (ordemGrupos.indexOf(a[0]) === -1 ? 99 : ordemGrupos.indexOf(a[0])) -
          (ordemGrupos.indexOf(b[0]) === -1 ? 99 : ordemGrupos.indexOf(b[0])) ||
        a[0].localeCompare(b[0], "pt-BR"),
    )
    .map(([grupo, linhas]) => ({
      grupo,
      linhas: linhas.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    }));

  // ---- Resumo e alertas: frases curtas, sem técnica interna ----
  const pioraramIds = new Set(comparativo.alertasPrioritarios.map((a) => a.marcadorId));
  const alertas: string[] = [];
  const atencao = itensAtuais.filter((item) => {
    if (item.resultado.valor === null) return false;
    return posicaoLimpa(item.marcador, item.resultado.valor, paciente.sexo).classe === "fora";
  });
  for (const item of atencao) {
    const valor = item.resultado.valor as number;
    const posicao = posicaoLimpa(item.marcador, valor, paciente.sexo);
    const unidade = item.resultado.unidade || item.marcador.unidade_padrao;
    alertas.push(
      `- **${item.marcador.nome}** ${posicao.texto.toLowerCase()} da faixa: ${formatarNumero(valor)} ${unidade} (faixa ${faixaLimpaTexto(item.marcador, paciente.sexo)})${pioraramIds.has(item.marcador.id) ? ", em piora no período" : ""}.`,
    );
  }
  for (const alerta of comparativo.alertasPrioritarios) {
    if (!atencao.some((i) => i.marcador.id === alerta.marcadorId)) {
      alertas.push(`- **${alerta.nome}** em piora no período.`);
    }
  }
  const totalMarcadoresPeriodo = new Set(resultados.map((r) => r.marcador_id)).size;
  const introResumo =
    analises.length > 1
      ? `Análise de ${totalMarcadoresPeriodo} marcadores em ${analises.length} coletas, com leitura integrada dos resultados.`
      : `Análise de ${totalMarcadoresPeriodo} marcadores desta coleta, com leitura integrada dos resultados.`;
  const textoAlertas = alertas.length
    ? [introResumo, "", "Pontos de atenção:", ...alertas].join("\n")
    : `${introResumo}\n\nNenhum marcador fora da faixa nesta coleta.`;

  // ---- Análise integrada: só correlação queixas × alterados ----
  const linhasIntegrada: string[] = [];
  const tendencias = comparativo.grupos.flatMap((g) => g.linhas);
  const melhoraram = tendencias.filter((l) => l.variacaoTotal?.leitura === "melhorou");
  const pioraram = tendencias.filter((l) => l.variacaoTotal?.leitura === "piorou");
  const estaveis = tendencias.filter((l) => l.variacaoTotal?.leitura === "estavel");
  if (tendencias.length) {
    linhasIntegrada.push(
      "",
      `Entre as datas, ${melhoraram.length} marcador(es) melhoraram, ${pioraram.length} pioraram e ${estaveis.length} ficaram estáveis.`,
    );
    if (melhoraram.length)
      linhasIntegrada.push(`- **Melhoraram:** ${melhoraram.map((l) => l.nome).join(", ")}.`);
    if (pioraram.length)
      linhasIntegrada.push(`- **Pioraram:** ${pioraram.map((l) => l.nome).join(", ")}.`);
  }
  // Matriz por sistemas funcionais (curso Gabriel, lote 1):
  // alterados agrupados por sistema, texto limpo para o PDF.
  if (atencao.length) {
    if (linhasIntegrada.length) linhasIntegrada.push("");
    linhasIntegrada.push(
      "Leitura por sistemas funcionais:",
      ...linhasSistemasAlterados(atencao),
    );
  }
  // Correlação queixa × marcador alterado (lote 2 do curso
  // Gabriel): seções do QRM com maior carga cruzadas com os
  // alterados do mesmo sistema funcional. Texto limpo para o PDF.
  const correlacaoQrm = linhasCorrelacaoQrm(
    paciente.anamnese?.completa?.respostas,
    atencao,
  );
  if (correlacaoQrm.length) {
    if (linhasIntegrada.length) linhasIntegrada.push("");
    linhasIntegrada.push("Queixas e marcadores no mesmo sistema:", ...correlacaoQrm);
  }
  const queixas = anamneseCompleta(paciente.anamnese).queixas_principais.trim();
  if (queixas && atencao.length) {
    if (linhasIntegrada.length) linhasIntegrada.push("");
    linhasIntegrada.push(
      `As queixas relatadas (${queixas}) conversam com os marcadores alterados desta coleta — ${atencao.map((i) => i.marcador.nome).join(", ")} —, que são os pontos a acompanhar na conduta.`,
    );
  }
  if (comparativo.razoes.length) {
    linhasIntegrada.push("", "Razões calculadas:");
    for (const razao of comparativo.razoes) {
      const pontos = razao.pontos
        .map((p) => `${formatarData(p.data)}: ${formatarNumero(p.valor)}`)
        .join(" → ");
      linhasIntegrada.push(`- **${razao.nome}:** ${pontos}.`);
    }
  }
  // Marcador por marcador (formato que ela aprovou no caderno):
  // valores por data, faixa que governa a leitura (integrativa
  // primeiro; sem ela, normal conferida dos livros), tendência e,
  // quando fora, a interpretação alto/baixo já cadastrada.
  const linhasMarcadores: string[] = [];
  for (const grupo of gruposTabela) {
    for (const linha of grupo.linhas) {
      const valoresTexto = comparativo.coletas
        .filter((coleta) => linha.valores[coleta.analiseId])
        .map(
          (coleta) =>
            `${formatarData(coleta.data)}: ${linha.valores[coleta.analiseId].texto}`,
        )
        .join(" → ");
      if (!valoresTexto) continue;
      const marcador = buscarMarcador(linha.marcadorId);
      const itemAtual = itensAtuais.find((i) => i.marcador.id === linha.marcadorId);
      const posicao =
        itemAtual && itemAtual.resultado.valor !== null
          ? posicaoLimpa(marcador as Marcador, itemAtual.resultado.valor, paciente.sexo)
          : null;
      let textoLinha = `- **${linha.nome}:** ${valoresTexto} (faixa ${linha.faixaTexto})`;
      if (analises.length > 1 && linha.leitura !== "—")
        textoLinha += ` — ${linha.leitura.toLowerCase()}`;
      if (posicao && posicao.classe === "fora") {
        textoLinha += `, ${posicao.texto.toLowerCase()} da faixa`;
        const interpretacao = marcador?.camadas?.interpretacao?.texto;
        const leitura =
          posicao.texto === "Abaixo"
            ? interpretacao?.leitura_baixo
            : interpretacao?.leitura_alto;
        if (leitura) textoLinha += `. ${leitura}`;
      }
      linhasMarcadores.push(`${textoLinha}.`);
    }
  }
  if (linhasMarcadores.length) {
    if (linhasIntegrada.length) linhasIntegrada.push("");
    linhasIntegrada.push("Marcador por marcador:", ...linhasMarcadores);
  }
  if (!linhasIntegrada.length) {
    linhasIntegrada.push("Sem marcadores alterados para correlacionar nesta coleta.");
  }

  // ---- Conduta proposta, pronta para avaliação dela ----
  // Material e referências do sistema bastam para propor a conduta;
  // nada é deixado para o médico. Quando o sistema tiver perfil
  // médico, a conduta segue o perfil de quem gera (30/12/2026).
  const pontosMedica: string[] = atencao.map((item) => {
    const valor = item.resultado.valor as number;
    const unidade = item.resultado.unidade || item.marcador.unidade_padrao;
    const posicao = posicaoLimpa(item.marcador, valor, paciente.sexo);
    const direcao =
      posicao.texto === "Abaixo"
        ? "elevar em direção à faixa"
        : "reduzir em direção à faixa";
    const suportes = item.marcador.ativos_relacionados
      .map((ativoId) => buscarAtivo(ativoId))
      .filter((ativo) => ativo !== undefined)
      .slice(0, 3)
      .map((ativo) => ativo.nome);
    const suporte = suportes.length
      ? `, com suporte de ${suportes.join(", ")}`
      : "";
    return `- **${item.marcador.nome}:** ${formatarNumero(valor)} ${unidade} (faixa ${faixaLimpaTexto(item.marcador, paciente.sexo)}), ${posicao.texto.toLowerCase()} da faixa. Conduta proposta para sua avaliação: ${direcao}${suporte} e reavaliar na próxima coleta.`;
  });
  const textoMedica = pontosMedica.length
    ? pontosMedica.join("\n")
    : "Sem marcadores fora da faixa para conduta nesta coleta.";

  // ---- Sugestões de suplementação, sem dose automática ----
  // Ordenadas pela pirâmide de prioridades (Gabriel de Carvalho,
  // lote 3): base → sensibilidades/intestino/detox → inflamação/
  // mitocôndria/estresse oxidativo → metilação/B/vitaminas/minerais.
  // A pirâmide só ordena a leitura; quem decide e monta é ela.
  const sugestoes = new Map<
    string,
    { camada: CamadaPiramide; linha: string }
  >();
  for (const item of atencao.length ? atencao : itensAtuais) {
    for (const ativoId of item.marcador.ativos_relacionados) {
      const ativo = buscarAtivo(ativoId);
      if (ativo && !sugestoes.has(ativo.id)) {
        sugestoes.set(ativo.id, {
          camada: camadaDaSugestao({
            ativoId: ativo.id,
            ativoNome: ativo.nome,
            marcadorGrupo: item.marcador.grupo,
            marcadorId: item.marcador.id,
          }),
          linha: `- **${ativo.nome}** (${rotuloVia(ativo.via).toLowerCase()}) — ${item.marcador.nome}.`,
        });
      }
    }
  }
  const respostasAnamnese = paciente.anamnese?.completa?.respostas ?? {};
  const textoResposta = (id: string) => {
    const r = respostasAnamnese[id];
    return typeof r === "string" ? r : "";
  };
  const linhaMurilo = sugestaoMuriloRelatorio({
    marcadoresAlterados: atencao.map((i) => ({
      id: i.marcador.id,
      nome: i.marcador.nome,
      grupo: i.marcador.grupo,
    })),
    queixas,
    habitosIntestino: anamneseCompleta(paciente.anamnese).habitos_sono_intestino,
    funcionamentoIntestinal: textoResposta("funcionamento_intestinal"),
    detalheIntestino: textoResposta("detalhe_intestino"),
  });
  const itensSugestoes = [
    ...(linhaMurilo
      ? [{ camada: 2 as CamadaPiramide, linha: linhaMurilo }]
      : []),
    ...[...sugestoes.values()].slice(0, 12),
  ];
  const textoSugestoes =
    montarSugestoesPiramide(itensSugestoes) || "Sem sugestão oral a partir dos marcadores desta coleta.";

  const sugestoesPorVia = (via: string): string => {
    const linhas: string[] = [];
    const vistos = new Set<string>();
    for (const item of atencao.length ? atencao : itensAtuais) {
      for (const ativoId of item.marcador.ativos_relacionados) {
        const ativo = buscarAtivo(ativoId);
        if (ativo && ativo.via === via && !vistos.has(ativo.id)) {
          vistos.add(ativo.id);
          linhas.push(
            `- **${ativo.nome}** (${rotuloVia(ativo.via).toLowerCase()}) — ${item.marcador.nome}. Conduta proposta para sua avaliação.`,
          );
        }
      }
    }
    return (
      linhas.slice(0, 12).join("\n") ||
      `Sem sugestão ${via === "injetavel" ? "injetável" : "de peptídeo"} a partir dos marcadores desta coleta.`
    );
  };

  const planoMontado = textoPlanoAlimentar(paciente.anamnese?.plano_alimentar);
  const textoPlano = planoMontado
    ? planoMontado
    : [
        "- Café da manhã:",
        "- Almoço:",
        "- Lanche:",
        "- Jantar:",
        "- Observações:",
      ]
        .filter((linha) => linha !== "")
        .join("\n");

  const idade = idadeEmAnos(paciente.data_nascimento);
  const contextoPaciente = [
    idade !== null ? `${idade} ano(s)` : null,
    paciente.sexo?.trim() || null,
    contextoCiclo?.situacao === "menopausa" ? "menopausa registrada nesta coleta" : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const datas = comparativo.coletas.map((c) => c.data);
  const periodoTexto =
    datas.length > 1
      ? `Período analisado: ${formatarData(datas[0])} a ${formatarData(datas[datas.length - 1])} (${datas.length} coletas)`
      : `Coleta em ${formatarData(dataAnalise(analise))}`;

  return {
    pacienteNome: paciente.nome,
    contextoPaciente,
    periodoTexto,
    servicosTexto: rotulosServicos(analise.servicos).join("; ") || "Sem item marcado",
    objetivosTexto: rotulosObjetivos(
      (analise as { objetivos?: string[] }).objetivos ??
        paciente.anamnese?.objetivos_analises?.[analise.id] ??
        paciente.anamnese?.objetivos_paciente,
    ).join("; "),
    comparativo,
    gruposTabela,
    secoesBase: {
      alertas: textoAlertas,
      analise_integrada: linhasIntegrada.join("\n"),
      pontos_medica: textoMedica,
      sugestoes_suplementacao: textoSugestoes,
      injetaveis: sugestoesPorVia("injetavel"),
      peptideos: sugestoesPorVia("peptideo"),
      plano_alimentar: textoPlano,
      reavaliacao:
        "Repetir os marcadores em atenção na próxima coleta, em prazo definido na consulta.",
    },
  };
}

/**
 * Completa relatório salvo antigo com seções novas, sem apagar
 * texto dela: seção igual à base antiga (não editada) recebe a
 * base nova limpa; seção editada à mão fica como ela escreveu.
 */
export function preencherSecoesRelatorio(
  secoes: Partial<SecoesRelatorioModelo> | null | undefined,
  base: SecoesRelatorioModelo,
  secoesBaseSalvas?: Partial<SecoesRelatorioModelo> | null,
): SecoesRelatorioModelo {
  const completas = { ...base };
  for (const { id } of SECOES_RELATORIO_MODELO) {
    completas[id] = limparTextoRelatorio(completas[id]);
    const salva = secoes?.[id];
    if (typeof salva !== "string") continue;
    const baseSalva = secoesBaseSalvas?.[id];
    if (typeof baseSalva === "string" && salva === baseSalva) continue;
    // Edição manual dela fica, sem reintroduzir anamnese nem a
    // frase de deixar a conduta para o médico.
    completas[id] = limparTextoRelatorio(salva);
  }
  return completas;
}

/** Seções que ela editou em relação à base gerada. */
export function secoesEditadasManualmente(
  salvo: Pick<RelatorioModeloSalvo, "secoes" | "secoes_base">,
): SecaoRelatorioModelo[] {
  return SECOES_RELATORIO_MODELO.map((s) => s.id).filter(
    (id) => (salvo.secoes[id] ?? "") !== (salvo.secoes_base[id] ?? ""),
  );
}

/**
 * Regenerar preservando as edições dela: seção editada à mão fica
 * como está; seção não editada recebe o texto novo das regras.
 */
export function mesclarRegeneracao(
  atual: SecoesRelatorioModelo,
  baseAnterior: SecoesRelatorioModelo,
  novaBase: SecoesRelatorioModelo,
): { secoes: SecoesRelatorioModelo; preservadas: SecaoRelatorioModelo[] } {
  const secoes = { ...novaBase };
  const preservadas: SecaoRelatorioModelo[] = [];
  for (const { id } of SECOES_RELATORIO_MODELO) {
    secoes[id] = limparTextoRelatorio(secoes[id]);
    if ((atual[id] ?? "") !== (baseAnterior[id] ?? "")) {
      secoes[id] = limparTextoRelatorio(atual[id]);
      preservadas.push(id);
    }
  }
  return { secoes, preservadas };
}

/**
 * Mensagem pronta de compartilhamento, sem valores de exame no link:
 * ela baixa o PDF, confere e anexa na conversa que abrir.
 */
export function montarMensagemCompartilhamento(params: {
  pacienteNome: string;
  periodoTexto: string;
}): { assunto: string; texto: string } {
  const primeiroNome = params.pacienteNome.trim().split(/\s+/)[0] || "";
  return {
    assunto: "Relatório de análise laboratorial — NutriExpert",
    texto: `Olá${primeiroNome ? `, ${primeiroNome}` : ""}! Segue o relatório da sua análise laboratorial (${params.periodoTexto.toLowerCase()}). Vou anexar o PDF aqui para você guardar. Qualquer dúvida, me chama.`,
  };
}
