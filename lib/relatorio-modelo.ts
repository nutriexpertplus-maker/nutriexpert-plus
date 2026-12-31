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
  { id: "pontos_medica", titulo: "Pontos de atenção e conduta" },
  { id: "sugestoes_suplementacao", titulo: "Proposta de suplementação nutricional" },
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
  /** Alterados do exame mais recente, para o gerador de plano. */
  marcadoresAlterados: string[];
  comparativo: ComparativoCompleto;
  gruposTabela: { grupo: string; linhas: LinhaTabelaModelo[] }[];
  secoesBase: SecoesRelatorioModelo;
};

function dataAnalise(analise: Analise): string {
  return analise.data_coleta ?? analise.created_at;
}

/** Chave ordenável de data ISO ou dd/mm/aaaa (laudo pode vir assim). */
export function chaveDataColeta(valor: string): string {
  const texto = valor.trim();
  const br = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  return texto.slice(0, 10);
}

export function compararAnalisesPorColeta(a: Analise, b: Analise): number {
  return (
    chaveDataColeta(dataAnalise(a)).localeCompare(chaveDataColeta(dataAnalise(b))) ||
    a.created_at.localeCompare(b.created_at)
  );
}

/**
 * Coletas que entram no relatório desta análise: ela e as anteriores
 * (um relatório antigo não passa a incluir coleta futura sozinho).
 */
export function analisesAteAtual(analises: Analise[], atual: Analise): Analise[] {
  const ordenadas = [...analises].sort(compararAnalisesPorColeta);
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
  // Conduta genérica rejeitada pela proprietária (30/12/2026):
  "reduzir em direção à faixa",
  "elevar em direção à faixa",
  "conduta proposta para sua avaliação:",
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
        compararAnalisesPorColeta,
      )
    : analisesAteAtual(params.analises, analise);
  const ids = new Set(analises.map((a) => a.id));
  // Mesmo marcador lançado duas vezes na mesma coleta: vale o
  // lançamento mais recente, nunca o primeiro que apareceu.
  const porColetaMarcador = new Map<string, ResultadoAnalise>();
  for (const resultado of params.resultados.filter((r) => ids.has(r.analise_id))) {
    const chave = `${resultado.analise_id}|${resultado.marcador_id}`;
    const anterior = porColetaMarcador.get(chave);
    if (!anterior || resultado.created_at >= anterior.created_at) {
      porColetaMarcador.set(chave, resultado);
    }
  }
  const resultados = [...porColetaMarcador.values()];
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

  // ---- Resumo clínico: histórico, pesando o exame mais recente ----
  // Correção 30/12/2026: o resumo citava valor de coleta antiga
  // como se fosse o atual. Agora o ponto de atenção principal é o
  // marcador alterado NA coleta mais recente selecionada, com a
  // data ao lado; marcador alterado só em coleta antiga entra como
  // contexto histórico datado, nunca como resultado de hoje.
  const ultimaAnalise = analises[analises.length - 1];
  const dataUltima = ultimaAnalise ? formatarData(dataAnalise(ultimaAnalise)) : "";
  const idsUltimaColeta = new Set(
    resultados.filter((r) => r.analise_id === ultimaAnalise?.id).map((r) => r.marcador_id),
  );
  const dataDoResultado = (resultado: ResultadoAnalise): string => {
    const coleta = analises.find((a) => a.id === resultado.analise_id);
    return coleta ? formatarData(dataAnalise(coleta)) : "";
  };
  const linhaTendencia = (marcadorId: string) =>
    comparativo.grupos.flatMap((g) => g.linhas).find((l) => l.marcadorId === marcadorId);
  const contextoTendencia = (marcadorId: string): string => {
    const linha = linhaTendencia(marcadorId);
    const numericos = linha?.pontos.filter((ponto) => ponto.valor !== null) ?? [];
    if (!linha || numericos.length < 2) return "";
    const primeiro = numericos[0];
    const ultimo = numericos[numericos.length - 1];
    const leitura =
      linha.variacaoTotal?.leitura === "melhorou"
        ? "melhorando no período"
        : linha.variacaoTotal?.leitura === "piorou"
          ? "piorando no período"
          : linha.variacaoTotal?.leitura === "estavel"
            ? "estável no período"
            : "em acompanhamento no período";
    return ` No histórico, saiu de ${formatarNumero(primeiro.valor as number)} em ${formatarData(primeiro.data)} para ${formatarNumero(ultimo.valor as number)} em ${formatarData(ultimo.data)} — ${leitura}.`;
  };
  const atencaoTodos = itensAtuais.filter((item) => {
    if (item.resultado.valor === null) return false;
    return posicaoLimpa(item.marcador, item.resultado.valor, paciente.sexo).classe === "fora";
  });
  // Alterados da coleta mais recente mandam no resumo e na conduta;
  // os só históricos ficam como contexto, sem virar prescrição atual.
  const atencao = atencaoTodos.filter((item) => idsUltimaColeta.has(item.marcador.id));
  const atencaoHistorica = atencaoTodos.filter(
    (item) => !idsUltimaColeta.has(item.marcador.id),
  );
  const alertas: string[] = atencao.map((item) => {
    const valor = item.resultado.valor as number;
    const posicao = posicaoLimpa(item.marcador, valor, paciente.sexo);
    const unidade = item.resultado.unidade || item.marcador.unidade_padrao;
    return `- **${item.marcador.nome}** ${posicao.texto.toLowerCase()} da faixa no exame mais recente (${dataUltima}): ${formatarNumero(valor)} ${unidade} (faixa ${faixaLimpaTexto(item.marcador, paciente.sexo)}).${contextoTendencia(item.marcador.id)}`;
  });
  const totalMarcadoresPeriodo = new Set(resultados.map((r) => r.marcador_id)).size;
  const introResumo =
    analises.length > 1
      ? `Leitura de ${totalMarcadoresPeriodo} marcadores em ${analises.length} coletas, com o exame mais recente (${dataUltima}) pesando na conduta e o histórico como contexto da evolução.`
      : `Leitura de ${totalMarcadoresPeriodo} marcadores desta coleta (${dataUltima}), com leitura integrada dos resultados.`;
  const partesResumo = [introResumo];
  if (alertas.length) partesResumo.push("", "Pontos de atenção do exame mais recente:", ...alertas);
  else partesResumo.push("", `Nenhum marcador fora da faixa no exame mais recente (${dataUltima}).`);
  if (atencaoHistorica.length) {
    partesResumo.push(
      "",
      "No histórico, sem resultado na coleta mais recente (acompanhar na próxima):",
      ...atencaoHistorica.map((item) => {
        const valor = item.resultado.valor as number;
        const posicao = posicaoLimpa(item.marcador, valor, paciente.sexo);
        const unidade = item.resultado.unidade || item.marcador.unidade_padrao;
        return `- **${item.marcador.nome}** estava ${posicao.texto.toLowerCase()} da faixa em ${dataDoResultado(item.resultado)}: ${formatarNumero(valor)} ${unidade} (faixa ${faixaLimpaTexto(item.marcador, paciente.sexo)}).`;
      }),
    );
  }
  const textoAlertas = partesResumo.join("\n");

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

  // ---- Pontos de atenção e conduta, sem frase genérica ----
  // Correção 30/12/2026: "reduzir em direção à faixa e reavaliar"
  // não interessa. Cada ponto traz o valor do exame mais recente,
  // a interpretação cadastrada e os suportes do banco de ativos
  // com dose da ficha — conduta pronta para ela ajustar.
  const doseDoAtivo = (ativo: NonNullable<ReturnType<typeof buscarAtivo>>): string => {
    const porIndicacao = ativo.ficha.dose_por_indicacao?.find((d) => d.dose?.trim());
    if (porIndicacao) {
      return `${porIndicacao.dose.trim()}${porIndicacao.frequencia ? `, ${porIndicacao.frequencia.trim()}` : ""}`;
    }
    return ativo.dose_tipica?.trim() || "dose a conferir na ficha";
  };
  const suportesDoItem = (
    item: (typeof atencao)[number],
    via?: string,
  ) =>
    item.marcador.ativos_relacionados
      .map((ativoId) => buscarAtivo(ativoId))
      .filter((ativo): ativo is NonNullable<typeof ativo> => ativo !== undefined && (!via || ativo.via === via))
      .slice(0, 4);
  const pontosMedica: string[] = atencao.map((item) => {
    const valor = item.resultado.valor as number;
    const unidade = item.resultado.unidade || item.marcador.unidade_padrao;
    const posicao = posicaoLimpa(item.marcador, valor, paciente.sexo);
    const interpretacao = item.marcador.camadas?.interpretacao?.texto;
    const leitura =
      posicao.texto === "Abaixo"
        ? interpretacao?.leitura_baixo
        : interpretacao?.leitura_alto;
    const suportes = suportesDoItem(item)
      .map((ativo) => `${ativo.nome} ${doseDoAtivo(ativo)}`)
      .join("; ");
    return `- **${item.marcador.nome} — ${formatarNumero(valor)} ${unidade} em ${dataUltima}** (faixa ${faixaLimpaTexto(item.marcador, paciente.sexo)}), ${posicao.texto.toLowerCase()} da faixa.${leitura ? ` ${leitura}` : ""}${suportes ? ` Suportes do banco para este marcador: ${suportes}.` : ""}`;
  });
  const textoMedica = pontosMedica.length
    ? pontosMedica.join("\n")
    : `Sem marcadores fora da faixa no exame mais recente (${dataUltima}) para conduta.`;

  // ---- Proposta de suplementação, formato do relatório modelo ----
  // Agrupada por sistema/grupo do marcador alterado, com ativo,
  // dose e posologia vindos da ficha/protocolo do banco — nada
  // inventado e tudo editável por ela antes de entregar.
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
  const prescricaoPorVia = (via: string): string => {
    const grupos = new Map<string, { camada: CamadaPiramide; linha: string }>();
    const vistos = new Set<string>();
    for (const item of atencao) {
      const ativos = suportesDoItem(item, via).filter((ativo) => !vistos.has(ativo.id));
      if (!ativos.length) continue;
      for (const ativo of ativos) vistos.add(ativo.id);
      const formula = ativos
        .map((ativo) => {
          const notaIodo =
            ativo.id === "iodo"
              ? " (apresentação em solução do banco: Iodeto de Potássio 10% + Iodo Ressublimado 5% em Água Bidestilada qsp 30 ml — 2 gotas em copo com no mínimo 300 ml de água, 1x/dia, uso diário e contínuo, somente se esta for a apresentação escolhida)"
              : "";
          return `${ativo.nome} ${doseDoAtivo(ativo)}${notaIodo}`;
        })
        .join(" + ");
      const grupo = item.marcador.grupo;
      const existente = grupos.get(grupo);
      const linhaGrupo = `- **${grupo}:** ${formula} — para ${item.marcador.nome} (${formatarNumero(item.resultado.valor as number)} ${item.resultado.unidade || item.marcador.unidade_padrao} em ${dataUltima}).`;
      if (existente) existente.linha += `\n${linhaGrupo}`;
      else
        grupos.set(grupo, {
          camada: camadaDaSugestao({
            ativoId: ativos[0]!.id,
            ativoNome: ativos[0]!.nome,
            marcadorGrupo: grupo,
            marcadorId: item.marcador.id,
          }),
          linha: linhaGrupo,
        });
    }
    const itens = [
      ...(via === "oral" && linhaMurilo
        ? [{ camada: 2 as CamadaPiramide, linha: linhaMurilo }]
        : []),
      ...grupos.values(),
    ];
    if (!itens.length) {
      return via === "oral"
        ? "Sem proposta oral a partir dos marcadores alterados do exame mais recente."
        : `Sem proposta ${via === "injetavel" ? "injetável" : "de peptídeo"} a partir dos marcadores alterados do exame mais recente.`;
    }
    const intro =
      via === "oral"
        ? `Proposta a partir dos marcadores alterados do exame mais recente (${dataUltima}), com doses das fichas e protocolos do banco de ativos. Ajuste dose, horário e duração antes de entregar:`
        : `Proposta a partir dos marcadores alterados do exame mais recente (${dataUltima}), com doses das fichas do banco. Ajuste antes de entregar:`;
    return [intro, "", montarSugestoesPiramide(itens)].join("\n");
  };
  const textoSugestoes = prescricaoPorVia("oral");
  const sugestoesPorVia = prescricaoPorVia;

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
    marcadoresAlterados: atencao.map((item) => item.marcador.nome),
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
