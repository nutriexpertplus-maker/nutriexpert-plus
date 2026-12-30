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
  resumoAnamnese,
  rotuloServico,
  type Analise,
  type Paciente,
  type ResultadoAnalise,
} from "@/lib/fase-b";
import { buscarMarcador, textoFaixaGovernante } from "@/lib/marcadores";
import { contextoCicloDaAnalise, saudeMulherAnamnese } from "@/lib/ciclo";
import { textoPlanoAlimentar } from "@/lib/plano-alimentar";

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
  { id: "analise_integrada", titulo: "Análise integrada: exames e anamnese" },
  { id: "pontos_medica", titulo: "Pontos prioritários para conduta e encaminhamento" },
  { id: "sugestoes_suplementacao", titulo: "Suplementação oral para sua avaliação" },
  { id: "injetaveis", titulo: "Injetáveis para sua avaliação" },
  { id: "peptideos", titulo: "Peptídeos para sua avaliação" },
  { id: "plano_alimentar", titulo: "Plano alimentar" },
  { id: "reavaliacao", titulo: "Reavaliação" },
] as const;

export type SecaoRelatorioModelo = (typeof SECOES_RELATORIO_MODELO)[number]["id"];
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

export type LinhaTabelaModelo = {
  marcadorId: string;
  nome: string;
  unidade: string;
  referenciaTexto: string;
  /** Valor formatado por analise_id; ausência vira "—" na tela. */
  valores: Record<string, { texto: string; posicao: string | null }>;
  tendencia: string;
  alertas: string[];
};

export type RelatorioModeloGerado = {
  pacienteNome: string;
  contextoPaciente: string;
  periodoTexto: string;
  servicosTexto: string;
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

function linhaDeComparativo(linha: LinhaComparativoCompleta): LinhaTabelaModelo {
  const valores: LinhaTabelaModelo["valores"] = {};
  for (const ponto of linha.pontos) {
    valores[ponto.analiseId] = {
      texto:
        ponto.valor !== null
          ? `${formatarNumero(ponto.valor)}${ponto.unidade ? ` ${ponto.unidade}` : ""}`
          : (ponto.valorTexto ?? "—"),
      posicao: ponto.posicao,
    };
  }
  return {
    marcadorId: linha.marcadorId,
    nome: linha.nome,
    unidade: linha.unidade,
    referenciaTexto: linha.referenciaTexto,
    valores,
    tendencia: linha.variacaoTotal?.texto ?? "Sem dois valores numéricos para comparar.",
    alertas: linha.alertas,
  };
}

export function gerarRelatorioModelo(params: {
  paciente: Paciente;
  analise: Analise;
  analises: Analise[];
  resultados: ResultadoAnalise[];
}): RelatorioModeloGerado {
  const { paciente, analise } = params;
  const analises = analisesAteAtual(params.analises, analise);
  const ids = new Set(analises.map((a) => a.id));
  const resultados = params.resultados.filter((r) => ids.has(r.analise_id));
  const comparativo = montarComparativoCompleto({ paciente, analises, resultados });

  const atuais = resultados.filter((r) => r.analise_id === analise.id);
  const contextoCiclo = contextoCicloDaAnalise(
    paciente.anamnese?.ciclos_analises,
    analise.id,
  );
  const itensAtuais = atuais
    .map((resultado) => {
      const marcador = buscarMarcador(resultado.marcador_id);
      return marcador
        ? { marcador, resultado, leitura: lerResultado(marcador, resultado, contextoCiclo, paciente.sexo) }
        : null;
    })
    .filter((item) => item !== null);

  // Tabela: linhas comparáveis do comparativo + marcadores de uma
  // coleta só, para nenhum número confirmado sumir do modelo.
  const gruposMap = new Map<string, LinhaTabelaModelo[]>();
  const jaNaTabela = new Set<string>();
  for (const grupo of comparativo.grupos) {
    gruposMap.set(grupo.grupo, grupo.linhas.map(linhaDeComparativo));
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
    if (!marcador) continue;
    const valores: LinhaTabelaModelo["valores"] = {};
    for (const resultado of lista) {
      const ciclo = contextoCicloDaAnalise(
        paciente.anamnese?.ciclos_analises,
        resultado.analise_id,
      );
      const leitura = lerResultado(marcador, resultado, ciclo, paciente.sexo);
      valores[resultado.analise_id] = {
        texto:
          resultado.valor !== null
            ? `${formatarNumero(resultado.valor)} ${resultado.unidade || marcador.unidade_padrao}`
            : (resultado.valor_texto ?? "—"),
        posicao: leitura.titulo || null,
      };
    }
    const linha: LinhaTabelaModelo = {
      marcadorId,
      nome: marcador.nome,
      unidade: marcador.unidade_padrao,
      referenciaTexto: marcador.faixa_governante
        ? `Faixa governando: ${textoFaixaGovernante(marcador, paciente.sexo)}`
        : `Referência impressa: ${marcador.referencia_relatorio.texto} (a confirmar)`,
      valores,
      tendencia:
        lista.length < 2
          ? "Uma coleta no período — sem comparação entre datas ainda."
          : "Sem dois valores numéricos para comparar.",
      alertas: [],
    };
    const grupo = gruposMap.get(marcador.grupo) ?? [];
    grupo.push(linha);
    gruposMap.set(marcador.grupo, grupo);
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

  // ---- Alertas prioritários, cada um com o critério visível ----
  const alertas: string[] = [];
  for (const alerta of comparativo.alertasPrioritarios) {
    alertas.push(
      `- ${alerta.texto}\n  Critério: piorou na direção desejável entre a primeira e a última coleta e a última está fora da faixa definida ou no quartil oposto ao olhado.`,
    );
  }
  for (const item of itensAtuais) {
    if (item.leitura.situacao === "fora_laboratorial") {
      alertas.push(
        `- ${item.marcador.nome}: ${item.leitura.texto}\n  Critério: valor da coleta atual fora da faixa laboratorial cadastrada. Ponto de atenção, sem diagnóstico automático.`,
      );
    } else if (item.leitura.situacao === "fora_funcional") {
      alertas.push(
        `- ${item.marcador.nome}: ${item.leitura.texto}\n  Critério: dentro da faixa laboratorial, mas fora da faixa funcional definida por você.`,
      );
    }
  }
  const alertasComparabilidade = [
    ...new Set(comparativo.grupos.flatMap((g) => g.linhas.flatMap((l) => l.alertas))),
  ];
  for (const alerta of alertasComparabilidade.slice(0, 6)) {
    alertas.push(
      `- Comparabilidade: ${alerta}\n  Critério: condição de coleta diferente ou salto que pede conferência antes de interpretar.`,
    );
  }
  const totalMarcadoresPeriodo = new Set(resultados.map((r) => r.marcador_id)).size;
  const resumoPeriodo = `Período com ${analises.length} coleta(s) e ${totalMarcadoresPeriodo} marcador(es) confirmado(s) nos 92 do banco. A tabela evolutiva compara as datas; ausência de marcador numa coleta aparece como "—", nunca como valor inventado.`;
  const textoAlertas = alertas.length
    ? [resumoPeriodo, "", ...alertas].join("\n")
    : `${resumoPeriodo}\n\nNenhum alerta prioritário pelos critérios do sistema nesta coleta (fora de faixa definida/laboratorial, piora na direção desejável ou problema de comparabilidade). Isso não substitui sua leitura clínica do conjunto.`;

  // ---- Análise integrada cruzando anamnese ----
  const anamnese = resumoAnamnese(paciente.anamnese);
  const saudeMulher = saudeMulherAnamnese(paciente.anamnese?.completa);
  const linhasIntegrada: string[] = [];
  if (anamnese.length) {
    linhasIntegrada.push("História clínica registrada:");
    for (const linha of anamnese) linhasIntegrada.push(`- ${linha.rotulo}: ${linha.texto}`);
  } else {
    linhasIntegrada.push(
      "Anamnese ainda não registrada — preencha na ficha para esta seção cruzar exame e história clínica.",
    );
  }
  if (saudeMulher.length) {
    linhasIntegrada.push("", "Saúde da mulher (anamnese completa):");
    for (const linha of saudeMulher) linhasIntegrada.push(`- ${linha.rotulo}: ${linha.texto}`);
  }
  const tendencias = comparativo.grupos.flatMap((g) => g.linhas);
  const melhoraram = tendencias.filter((l) => l.variacaoTotal?.leitura === "melhorou");
  const pioraram = tendencias.filter((l) => l.variacaoTotal?.leitura === "piorou");
  const estaveis = tendencias.filter((l) => l.variacaoTotal?.leitura === "estavel");
  linhasIntegrada.push("", "Leitura do conjunto (tendência, não diagnóstico):");
  linhasIntegrada.push(
    `- ${itensAtuais.length} marcador(es) na coleta atual; ${tendencias.length} comparável(is) entre datas: ${melhoraram.length} melhorou(aram), ${pioraram.length} piorou(aram) e ${estaveis.length} estável(is) na direção desejável (direções sugeridas, aguardando sua revisão; estável = variação de até 5%).`,
  );
  if (melhoraram.length) {
    linhasIntegrada.push(`- Melhoraram: ${melhoraram.map((l) => l.nome).join(", ")}.`);
  }
  if (pioraram.length) {
    linhasIntegrada.push(`- Pioraram: ${pioraram.map((l) => l.nome).join(", ")}.`);
  }
  const queixas = anamneseCompleta(paciente.anamnese).queixas_principais.trim();
  const atencao = itensAtuais.filter((item) =>
    ["fora_laboratorial", "fora_funcional"].includes(item.leitura.situacao),
  );
  if (queixas && atencao.length) {
    linhasIntegrada.push(
      `- Cruzando com as queixas (${queixas}), vale olhar com atenção: ${atencao.map((i) => i.marcador.nome).join(", ")}. A correlação clínica é sua; o sistema só organiza os dados.`,
    );
  }
  if (comparativo.razoes.length) {
    linhasIntegrada.push("", "Razões calculadas evoluindo por data (meta a definir por você, com fonte):");
    for (const razao of comparativo.razoes) {
      const pontos = razao.pontos
        .map((p) => `${formatarData(p.data)}: ${formatarNumero(p.valor)}`)
        .join(" → ");
      linhasIntegrada.push(`- ${razao.nome}: ${pontos}. ${razao.leitura}`);
    }
  }

  // ---- Pontos para a equipe médica ----
  const pontosMedica: string[] = [];
  for (const item of itensAtuais) {
    if (item.leitura.situacao === "fora_laboratorial") {
      pontosMedica.push(
        `- ${item.marcador.nome} fora da faixa laboratorial na coleta atual (${item.leitura.texto}) — alinhar investigação/conduta com a equipe médica.`,
      );
    }
  }
  for (const alerta of comparativo.alertasPrioritarios) {
    pontosMedica.push(`- Tendência em piora: ${alerta.texto}`);
  }
  const medicamentos = anamneseCompleta(paciente.anamnese).medicamentos_em_uso.trim();
  if (medicamentos) {
    pontosMedica.push(
      `- Medicamentos em uso registrados na anamnese (${medicamentos}): qualquer ajuste é decisão médica — o sistema não sugere alterar prescrição.`,
    );
  }
  const textoMedica = pontosMedica.length
    ? pontosMedica.join("\n")
    : "Nenhum ponto automático para a equipe médica pelos critérios do sistema. Acrescente aqui o que você quiser alinhar.";

  // ---- Sugestões de suplementação, sem dose automática ----
  const sugestoes = new Map<string, string>();
  const categorias = new Set<string>();
  for (const item of atencao.length ? atencao : itensAtuais) {
    for (const ativoId of item.marcador.ativos_relacionados) {
      const ativo = buscarAtivo(ativoId);
      if (ativo && !sugestoes.has(ativo.id)) {
        sugestoes.set(
          ativo.id,
          `- ${ativo.nome} (${rotuloVia(ativo.via).toLowerCase()}) — relacionado a ${item.marcador.nome}; avaliar na ficha do ativo.`,
        );
      }
    }
    for (const categoria of item.marcador.categorias_protocolos_relacionadas) {
      categorias.add(categoria);
    }
  }
  const textoSugestoes = [
    "Sugestões para sua avaliação clínica — não é prescrição automática e nenhuma dose é gerada pelo sistema. Organize por horário/objetivo ao editar:",
    ...(sugestoes.size
      ? [...sugestoes.values()].slice(0, 12)
      : ["- Nenhum ativo relacionado cadastrado para os marcadores desta coleta."]),
    ...(categorias.size
      ? [`- Categorias de protocolos relacionadas: ${[...categorias].join(", ")}.`]
      : []),
  ].join("\n");

  const objetivo = anamneseCompleta(paciente.anamnese).objetivo.trim();
  const habitos = anamneseCompleta(paciente.anamnese).habitos_sono_intestino.trim();
  const planoMontado = textoPlanoAlimentar(paciente.anamnese?.plano_alimentar);
  const textoPlano = planoMontado
    ? [
        habitos ? `Hábitos, sono e intestino registrados: ${habitos}.` : "",
        planoMontado,
      ]
        .filter(Boolean)
        .join("\n\n")
    : [
        objetivo ? `Objetivo registrado: ${objetivo}.` : "Objetivo ainda não registrado na anamnese.",
        habitos ? `Hábitos, sono e intestino registrados: ${habitos}.` : "",
        "",
        "Monte o plano na aba Plano alimentar da ficha (a partir dos usuais, com substituições) ou escreva aqui do seu jeito:",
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
    servicosTexto: analise.servicos.map(rotuloServico).join("; ") || "Sem serviço marcado",
    comparativo,
    gruposTabela,
    secoesBase: {
      alertas: textoAlertas,
      analise_integrada: linhasIntegrada.join("\n"),
      pontos_medica: textoMedica,
      sugestoes_suplementacao: textoSugestoes,
      injetaveis:
        "Escreva aqui os injetáveis que você decidir avaliar, com objetivo e cuidados. O sistema não gera protocolo nem dose automaticamente.",
      peptideos:
        "Escreva aqui os peptídeos que você decidir avaliar, com objetivo e cuidados. O sistema não gera protocolo nem dose automaticamente.",
      plano_alimentar: textoPlano,
      reavaliacao:
        "Defina aqui o prazo de reavaliação laboratorial e quais marcadores repetir. O sistema não fixa prazo automaticamente.",
    },
  };
}

/** Completa relatório salvo antigo com seções novas, sem apagar texto. */
export function preencherSecoesRelatorio(
  secoes: Partial<SecoesRelatorioModelo> | null | undefined,
  base: SecoesRelatorioModelo,
): SecoesRelatorioModelo {
  const completas = { ...base };
  for (const { id } of SECOES_RELATORIO_MODELO) {
    if (typeof secoes?.[id] === "string") completas[id] = secoes[id] as string;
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
    if ((atual[id] ?? "") !== (baseAnterior[id] ?? "")) {
      secoes[id] = atual[id];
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
