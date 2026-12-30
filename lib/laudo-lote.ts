import { validarContextoCiclo, type SituacaoCiclo } from "@/lib/ciclo";
import type { ResultadoLancado } from "@/lib/fase-b";
import type {
  ItemAuditoriaLaudo,
  ItemExtraidoLaudo,
  MencaoDescartadaLaudo,
} from "@/lib/laudo-pdf";
import type { OrigemLaudo } from "@/lib/laudo-ocr";

/**
 * Vários exames de uma vez (pedido da proprietária em 23/12/2026):
 * ela anexa todos os exames que o paciente tiver, de datas
 * diferentes, e só manda analisar depois de terminar de anexar.
 * Cada arquivo vira uma coleta com data/laboratório editáveis e
 * conferência item a item; ao salvar, uma análise por data alimenta
 * o comparativo e o relatório modelo.
 */

export type MetaLaudoAnexo = {
  arquivo_nome: string;
  arquivo_tamanho_bytes: number;
  origem: OrigemLaudo;
  paginas: number;
  confianca_media: number | null;
  data_coleta_extraida: string | null;
  laboratorio_extraido: string | null;
  nao_reconhecidos: string[];
  descartados: MencaoDescartadaLaudo[];
  /** Itens reconhecidos neste arquivo, para o resumo da coleta. */
  itens_reconhecidos: number;
  /** Passadas de OCR focadas neste arquivo (escaneado/foto). */
  passadas_ocr?: number;
};

export type ItemConferenciaLaudo = {
  item: ItemExtraidoLaudo;
  valorTexto: string;
  unidade: string;
  decisao: "pendente" | "aceito" | "recusado";
  arquivoNome: string;
};

export type ColetaTrabalho = {
  id: string;
  titulo: string;
  /** "manual" = coleta lançada à mão; "anexo" = veio de arquivo. */
  origem: "manual" | "anexo";
  dataColeta: string;
  laboratorio: string;
  situacaoCiclo: SituacaoCiclo | "";
  dum: string;
  resultados: ResultadoLancado[];
  conferencia: ItemConferenciaLaudo[];
  auditoriaItens: ItemAuditoriaLaudo[];
  laudos: MetaLaudoAnexo[];
};

export function novaColetaManual(
  id: string,
  situacaoCiclo: SituacaoCiclo | "" = "",
): ColetaTrabalho {
  return {
    id,
    titulo: "Coleta lançada manualmente",
    origem: "manual",
    dataColeta: "",
    laboratorio: "",
    situacaoCiclo,
    dum: "",
    resultados: [],
    conferencia: [],
    auditoriaItens: [],
    laudos: [],
  };
}

/** Data no nome do arquivo (ex.: exame-04-04-2024.pdf), só sugestão. */
export function dataDoNomeArquivo(nome: string): string | null {
  const br = nome.match(/(?:^|\D)(\d{2})[-_/](\d{2})[-_/](\d{4})(?:\D|$)/);
  if (br) {
    const [, dia, mes, ano] = br;
    if (Number(dia) >= 1 && Number(dia) <= 31 && Number(mes) >= 1 && Number(mes) <= 12) {
      return `${ano}-${mes}-${dia}`;
    }
  }
  const iso = nome.match(/(?:^|\D)(\d{4})[-_/](\d{2})[-_/](\d{2})(?:\D|$)/);
  if (iso) {
    const [, ano, mes, dia] = iso;
    if (Number(dia) >= 1 && Number(dia) <= 31 && Number(mes) >= 1 && Number(mes) <= 12) {
      return `${ano}-${mes}-${dia}`;
    }
  }
  return null;
}

export type ColetaAgrupada = {
  dataColeta: string | null;
  laboratorio: string | null;
  resultados: ResultadoLancado[];
  auditoriaItens: ItemAuditoriaLaudo[];
  laudos: MetaLaudoAnexo[];
  situacaoCiclo: SituacaoCiclo | "";
  dum: string;
  titulos: string[];
  /** Coletas de origem, para editar/remover na revisão final. */
  coletaIds: string[];
  conflitos: string[];
};

function mesmoResultado(a: ResultadoLancado, b: ResultadoLancado): boolean {
  return (
    a.valor === b.valor &&
    a.valor_texto === b.valor_texto &&
    a.unidade === b.unidade
  );
}

/**
 * Uma análise por data: coletas da mesma data (ex.: dois arquivos
 * do mesmo dia) são juntadas. Marcador repetido com valor diferente
 * ou ciclo divergente vira conflito visível — nada é gravado por
 * cima em silêncio.
 */
export function agruparColetasPorData(coletas: ColetaTrabalho[]): ColetaAgrupada[] {
  const comResultados = coletas.filter((c) => c.resultados.length > 0);
  const grupos = new Map<string, ColetaTrabalho[]>();
  for (const coleta of comResultados) {
    const chave = coleta.dataColeta || `sem-data-${coleta.id}`;
    const lista = grupos.get(chave) ?? [];
    lista.push(coleta);
    grupos.set(chave, lista);
  }
  const agrupadas: ColetaAgrupada[] = [];
  for (const lista of grupos.values()) {
    const resultados: ResultadoLancado[] = [];
    const conflitos: string[] = [];
    for (const coleta of lista) {
      for (const resultado of coleta.resultados) {
        const existente = resultados.find((r) => r.marcador_id === resultado.marcador_id);
        if (!existente) {
          resultados.push(resultado);
        } else if (!mesmoResultado(existente, resultado)) {
          conflitos.push(
            `Marcador “${resultado.marcador_id}” repetido com valores diferentes na mesma data (${coleta.titulo}): na lista de resultados lançados, edite ou remova o lançamento que não vale.`,
          );
        }
      }
    }
    const situacoes = [...new Set(lista.map((c) => c.situacaoCiclo).filter(Boolean))];
    const dums = [...new Set(lista.map((c) => c.dum).filter(Boolean))];
    if (situacoes.length > 1 || dums.length > 1) {
      conflitos.push(
        "Ciclo menstrual divergente entre arquivos da mesma data: deixe a mesma marcação (DUM/menopausa) em todos.",
      );
    }
    const laboratorios = [
      ...new Set(lista.map((c) => c.laboratorio.trim()).filter(Boolean)),
    ];
    agrupadas.push({
      dataColeta: lista[0].dataColeta || null,
      laboratorio: laboratorios.length ? laboratorios.join(" · ") : null,
      resultados,
      auditoriaItens: lista.flatMap((c) => c.auditoriaItens),
      laudos: lista.flatMap((c) => c.laudos),
      situacaoCiclo: (situacoes[0] as SituacaoCiclo | undefined) ?? "",
      dum: dums[0] ?? "",
      titulos: lista.map((c) => c.titulo),
      coletaIds: lista.map((c) => c.id),
      conflitos,
    });
  }
  return agrupadas.sort((a, b) =>
    (a.dataColeta ?? "9999").localeCompare(b.dataColeta ?? "9999"),
  );
}

/**
 * O que falta para sair da etapa Exame para a conferência final.
 * Correção de 23/12/2026: ela aceitou todos os itens de 5 coletas
 * (59 resultados) e o botão não liberou sem dizer por quê — o
 * bloqueio era o ciclo (DUM/menopausa) de cada coleta, explicado
 * só lá em cima, longe do botão, e o motivo ia num `title`
 * invisível no celular. Bloqueio nunca silencioso: cada item diz
 * o que falta, em qual coleta, e a tela rola até o ponto exato.
 */
export type BloqueioFluxo = {
  tipo: "sem_resultados" | "pendentes" | "ciclo" | "conflito";
  /** Coleta onde resolver; null quando é do conjunto. */
  coletaId: string | null;
  tituloColeta: string | null;
  mensagem: string;
};

/**
 * Coleta vazia: nenhum resultado lançado e nenhum item de anexo
 * para decidir. A manual criada por engano é o caso típico
 * (23/12/2026): ela não pode bloquear a análise, não conta como
 * pendência e sai direto, sem confirmação.
 */
export function coletaEstaVazia(coleta: ColetaTrabalho): boolean {
  return coleta.resultados.length === 0 && coleta.conferencia.length === 0;
}

export type AvaliacaoExclusaoColeta = {
  vazia: boolean;
  /** Há trabalho a perder (resultados lançados ou itens do anexo). */
  precisaConfirmacao: boolean;
  /** Texto da confirmação, nomeando o que se perde. */
  mensagemConfirmacao: string;
};

/**
 * Excluir coleta criada por engano: vazia sai direto; com
 * resultados lançados (ou itens de anexo aguardando/decididos)
 * só com confirmação dela, dizendo quantos se perdem. Vale para
 * coleta manual e para coleta de anexo.
 */
export function avaliarExclusaoColeta(
  coleta: ColetaTrabalho,
): AvaliacaoExclusaoColeta {
  const vazia = coletaEstaVazia(coleta);
  const pendentes = coleta.conferencia.filter(
    (i) => i.decisao === "pendente",
  ).length;
  const decididos = coleta.conferencia.length - pendentes;
  const partes: string[] = [];
  if (coleta.resultados.length > 0) {
    partes.push(`${coleta.resultados.length} resultado(s) lançado(s)`);
  }
  if (pendentes > 0) {
    partes.push(`${pendentes} item(ns) do anexo aguardando sua decisão`);
  }
  if (decididos > 0) {
    partes.push(`${decididos} item(ns) já decidido(s) na conferência`);
  }
  return {
    vazia,
    precisaConfirmacao: !vazia,
    mensagemConfirmacao:
      `Excluir a coleta “${coleta.titulo}”? Ela tem ${partes.join(", ")} ` +
      "e isso se perde — não tem volta. As outras coletas ficam intactas.",
  };
}

/**
 * Remove a coleta da lista. Sem confirmação, coleta com trabalho
 * fica intacta (a trava contra apagar aceitos sem querer). Se era
 * a única, entra uma manual vazia nova no lugar: a tela e o
 * rascunho sempre têm uma coleta, e ela não bloqueia nada.
 * O rascunho salvo acompanha sozinho (salvamento automático).
 */
export function excluirColeta(
  coletas: ColetaTrabalho[],
  coletaId: string,
  confirmado: boolean,
  idColetaSubstituta: string,
): ColetaTrabalho[] {
  const alvo = coletas.find((c) => c.id === coletaId);
  if (!alvo) return coletas;
  if (avaliarExclusaoColeta(alvo).precisaConfirmacao && !confirmado) {
    return coletas;
  }
  const restantes = coletas.filter((c) => c.id !== coletaId);
  return restantes.length > 0
    ? restantes
    : [novaColetaManual(idColetaSubstituta)];
}

export function bloqueiosParaConferir(
  coletas: ColetaTrabalho[],
  sexo: string | null | undefined,
): BloqueioFluxo[] {
  const bloqueios: BloqueioFluxo[] = [];
  const total = coletas.reduce((soma, c) => soma + c.resultados.length, 0);
  if (total === 0) {
    bloqueios.push({
      tipo: "sem_resultados",
      coletaId: coletas[0]?.id ?? null,
      tituloColeta: coletas[0]?.titulo ?? null,
      mensagem:
        "Ainda não há nenhum resultado lançado: aceite itens dos anexos ou lance manualmente para conferir.",
    });
  }
  const formatarData = (iso: string) =>
    iso ? iso.split("-").reverse().join("/") : "sem data";
  for (const coleta of coletas) {
    // Coleta vazia (manual criada por engano) não bloqueia nem
    // conta como pendência: é só excluir, ou deixar lá.
    if (coletaEstaVazia(coleta)) continue;
    const pendentes = coleta.conferencia.filter(
      (i) => i.decisao === "pendente",
    );
    if (pendentes.length > 0) {
      const nomes = pendentes
        .slice(0, 5)
        .map((i) => i.item.nome_extraido || i.item.marcador_id)
        .join(", ");
      bloqueios.push({
        tipo: "pendentes",
        coletaId: coleta.id,
        tituloColeta: coleta.titulo,
        mensagem: `Na coleta “${coleta.titulo}” ainda há ${pendentes.length} item(ns) do anexo aguardando sua decisão (${nomes}${pendentes.length > 5 ? "…" : ""}): aceite ou recuse cada um na conferência dessa coleta.`,
      });
    }
    if (coleta.resultados.length > 0) {
      const erroCiclo = validarContextoCiclo({
        sexo,
        situacao: coleta.situacaoCiclo,
        dum: coleta.dum,
        dataColeta: coleta.dataColeta,
      });
      if (erroCiclo) {
        // DUM marcada mas incompatível com a coleta antiga era o
        // bloqueio que parecia "marquei tudo e não libera": nomear
        // as duas datas e a ação exata, sem dizer só "falta".
        const detalhe =
          coleta.situacaoCiclo === "dum" &&
          coleta.dum &&
          coleta.dataColeta &&
          coleta.dum > coleta.dataColeta
            ? `A DUM marcada (${formatarData(coleta.dum)}) é depois da data desta coleta (${formatarData(coleta.dataColeta)}). Para exame antigo, informe a DUM da época, anterior à coleta — ou marque menopausa/não se aplica, se for o caso.`
            : erroCiclo;
        bloqueios.push({
          tipo: "ciclo",
          coletaId: coleta.id,
          tituloColeta: coleta.titulo,
          mensagem: `Na coleta “${coleta.titulo}” o ciclo menstrual precisa de ajuste: ${detalhe}`,
        });
      }
    }
  }
  for (const grupo of agruparColetasPorData(coletas)) {
    for (const conflito of grupo.conflitos) {
      bloqueios.push({
        tipo: "conflito",
        coletaId: grupo.coletaIds[0] ?? null,
        tituloColeta: grupo.titulos[0] ?? null,
        mensagem: conflito,
      });
    }
  }
  return bloqueios;
}

const NOTA_CORRECAO =
  "Corrigido por você depois de aceitar, na revisão antes de gerar.";
const NOTA_REMOCAO =
  "Removido por você depois de aceitar; o item voltou para a conferência.";

/**
 * Editar um resultado já aceito/lançado sem perder os demais:
 * atualiza o lançamento, o cartão da conferência e a auditoria
 * (confirmado novo; "aceito_corrigido" quando difere do extraído,
 * com a nota de que a correção foi dela, depois de aceitar).
 */
export function editarResultadoColeta(
  coleta: ColetaTrabalho,
  novo: ResultadoLancado,
  valorTextoExibicao: string,
): ColetaTrabalho {
  return {
    ...coleta,
    resultados: coleta.resultados.map((r) =>
      r.marcador_id === novo.marcador_id ? novo : r,
    ),
    conferencia: coleta.conferencia.map((c) =>
      c.item.marcador_id === novo.marcador_id
        ? { ...c, valorTexto: valorTextoExibicao, unidade: novo.unidade }
        : c,
    ),
    auditoriaItens: coleta.auditoriaItens.map((a) => {
      if (a.marcador_id !== novo.marcador_id) return a;
      const confirmado = {
        valor: novo.valor,
        valor_texto: novo.valor_texto,
        unidade: novo.unidade,
      };
      const corrigido =
        confirmado.valor !== a.extraido.valor ||
        confirmado.valor_texto !== a.extraido.valor_texto ||
        confirmado.unidade !== a.extraido.unidade;
      const observacoes = [...(a.observacoes ?? [])];
      if (!observacoes.includes(NOTA_CORRECAO)) observacoes.push(NOTA_CORRECAO);
      return {
        ...a,
        confirmado,
        decisao: corrigido ? ("aceito_corrigido" as const) : ("aceito" as const),
        observacoes,
      };
    }),
  };
}

/**
 * Remover um resultado já aceito/lançado: sai dos lançamentos e,
 * se veio de anexo, o item volta para a conferência como pendente
 * (dá para aceitar de novo, corrigido ou não). A auditoria registra
 * a remoção até uma nova decisão sobrescrever.
 */
export function removerResultadoColeta(
  coleta: ColetaTrabalho,
  marcadorId: string,
): ColetaTrabalho {
  return {
    ...coleta,
    resultados: coleta.resultados.filter((r) => r.marcador_id !== marcadorId),
    conferencia: coleta.conferencia.map((c) =>
      c.item.marcador_id === marcadorId && c.decisao === "aceito"
        ? { ...c, decisao: "pendente" as const }
        : c,
    ),
    auditoriaItens: coleta.auditoriaItens.map((a) => {
      if (a.marcador_id !== marcadorId) return a;
      const observacoes = [...(a.observacoes ?? [])];
      if (!observacoes.includes(NOTA_REMOCAO)) observacoes.push(NOTA_REMOCAO);
      return {
        ...a,
        confirmado: null,
        decisao: "recusado" as const,
        observacoes,
      };
    }),
  };
}

/** Reabrir um item recusado: volta a pendente para decidir de novo. */
export function reabrirItemColeta(
  coleta: ColetaTrabalho,
  marcadorId: string,
): ColetaTrabalho {
  const semLancamento = removerResultadoColeta(coleta, marcadorId);
  return {
    ...semLancamento,
    conferencia: semLancamento.conferencia.map((c) =>
      c.item.marcador_id === marcadorId
        ? { ...c, decisao: "pendente" as const }
        : c,
    ),
  };
}
