import type { ColetaTrabalho } from "@/lib/laudo-lote";

/**
 * Rascunho persistente da Nova Análise (correção de 23/12/2026).
 *
 * Ela aceitou todos os itens de 5 coletas, recarregou a página para
 * dar continuidade e nada estava salvo: o estado vivia só na
 * memória da tela. Daqui para frente, o trabalho em andamento é
 * salvo automaticamente e ela pode continuar exatamente de onde
 * parou — recarregar, fechar a aba ou trocar de aparelho (com
 * paciente selecionado) não apaga mais a conferência feita.
 *
 * Onde salva, sem SQL novo:
 * - no navegador dela (localStorage), sempre;
 * - havendo paciente selecionado, também no Supabase dela, em
 *   pacientes.anamnese.rascunho_nova_analise (jsonb já existente).
 *
 * O arquivo original do laudo continua NÃO guardado: o rascunho
 * guarda os itens já lidos, as decisões dela (aceito/recusado/
 * editado), DUM/menopausa e o lançamento manual — declarado na tela.
 * Ao gerar as análises com sucesso, o rascunho é limpo; se gerar
 * falhar, ele fica preservado. Nada é apagado sem confirmação dela.
 */

export type RascunhoNovaAnalise = {
  versao: 1;
  /** Identidade do rascunho; um por trabalho em andamento. */
  id: string;
  /** Paciente selecionado, quando houver (rascunho por paciente). */
  pacienteId: string | null;
  /** Nome só para a tela de retomada dizer de quem é o rascunho. */
  pacienteNome: string | null;
  etapa: 1 | 2 | 3 | 4;
  /** "exame_historico": fluxo novo de 3 etapas (Paciente, Exame,
   * Conferência), sem escolha de itens. Ausente = rascunho antigo
   * de 4 etapas, mapeado na retomada. */
  fluxo?: "exame_historico";
  servicos: string[];
  /** Objetivos marcados da paciente; rascunho antigo não tinha. */
  objetivos?: string[];
  coletaAtivaId: string;
  /**
   * Coletas completas: arquivos já lidos (conferência item a item
   * com aceito/recusado/editado, auditoria, metadados do anexo),
   * resultados lançados, data/laboratório e DUM/menopausa de cada
   * uma. O arquivo original não vai aqui.
   */
  coletas: ColetaTrabalho[];
  /** Lançamento manual em andamento (busca, marcador e valor). */
  buscaMarcador: string;
  marcadorEscolhidoId: string | null;
  valorTexto: string;
  /** ISO do último salvamento automático. */
  atualizado_em: string;
};

/** Chave única no navegador: lista de rascunhos (um por paciente/trabalho). */
export const CHAVE_RASCUNHOS_NAVEGADOR = "nutriexpert-rascunhos-nova-analise:v1";

export function novoIdRascunho(): string {
  return `rascunho-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Só vale salvar quando há trabalho de verdade: paciente escolhido,
 * resultado lançado, item de anexo para decidir, data/laboratório/
 * ciclo marcados ou lançamento manual começado. Tela recém-aberta,
 * sem nada feito, não vira rascunho fantasma.
 */
export function rascunhoTemConteudo(
  rascunho: Pick<
    RascunhoNovaAnalise,
    "pacienteId" | "coletas" | "buscaMarcador" | "valorTexto"
  >,
): boolean {
  if (rascunho.pacienteId) return true;
  if (rascunho.buscaMarcador.trim() || rascunho.valorTexto.trim()) return true;
  return rascunho.coletas.some(
    (coleta) =>
      coleta.origem === "anexo" ||
      coleta.resultados.length > 0 ||
      coleta.conferencia.length > 0 ||
      coleta.dataColeta !== "" ||
      coleta.laboratorio.trim() !== "" ||
      coleta.situacaoCiclo !== "" ||
      coleta.dum !== "",
  );
}

export function resumoRascunho(rascunho: RascunhoNovaAnalise): {
  coletas: number;
  resultados: number;
  pendentes: number;
} {
  return {
    // Coleta vazia de verdade (manual criada por engano, sem nada
    // preenchido) não conta no resumo; com data/ciclo marcados, conta.
    coletas: rascunho.coletas.filter(
      (coleta) =>
        coleta.resultados.length > 0 ||
        coleta.conferencia.length > 0 ||
        coleta.dataColeta !== "" ||
        coleta.laboratorio.trim() !== "" ||
        coleta.situacaoCiclo !== "" ||
        coleta.dum !== "",
    ).length,
    resultados: rascunho.coletas.reduce(
      (soma, coleta) => soma + coleta.resultados.length,
      0,
    ),
    pendentes: rascunho.coletas.reduce(
      (soma, coleta) =>
        soma + coleta.conferencia.filter((item) => item.decisao === "pendente").length,
      0,
    ),
  };
}

function texto(valor: unknown, padrao = ""): string {
  return typeof valor === "string" ? valor : padrao;
}

function lista(valor: unknown): unknown[] {
  return Array.isArray(valor) ? valor : [];
}

/**
 * Lê um rascunho guardado (navegador ou Supabase) com desconfiança:
 * campo faltando ganha padrão seguro, formato estranho vira null.
 * Nunca quebra a tela por rascunho velho ou adulterado.
 */
export function interpretarRascunho(valor: unknown): RascunhoNovaAnalise | null {
  if (!valor || typeof valor !== "object") return null;
  const bruto = valor as Record<string, unknown>;
  if (bruto.versao !== 1 || typeof bruto.id !== "string" || !bruto.id) return null;
  const coletas = lista(bruto.coletas)
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const coleta = item as Record<string, unknown>;
      if (typeof coleta.id !== "string" || !coleta.id) return null;
      return {
        id: coleta.id,
        titulo: texto(coleta.titulo, "Coleta"),
        origem: coleta.origem === "anexo" ? ("anexo" as const) : ("manual" as const),
        dataColeta: texto(coleta.dataColeta),
        laboratorio: texto(coleta.laboratorio),
        situacaoCiclo: (["dum", "menopausa", "nao_aplica"].includes(
          texto(coleta.situacaoCiclo),
        )
          ? texto(coleta.situacaoCiclo)
          : "") as ColetaTrabalho["situacaoCiclo"],
        dum: texto(coleta.dum),
        resultados: lista(coleta.resultados) as ColetaTrabalho["resultados"],
        conferencia: lista(coleta.conferencia) as ColetaTrabalho["conferencia"],
        auditoriaItens: lista(coleta.auditoriaItens) as ColetaTrabalho["auditoriaItens"],
        laudos: lista(coleta.laudos) as ColetaTrabalho["laudos"],
      } satisfies ColetaTrabalho;
    })
    .filter((coleta) => coleta !== null);
  if (coletas.length === 0) return null;
  // Id de coleta repetido no rascunho (ex.: cópias mescladas) faria
  // excluir/editar uma mexer na outra: a repetida ganha sufixo.
  const idsVistos = new Set<string>();
  for (const coleta of coletas) {
    if (idsVistos.has(coleta.id)) {
      let sufixo = 2;
      while (idsVistos.has(`${coleta.id}-${sufixo}`)) sufixo++;
      coleta.id = `${coleta.id}-${sufixo}`;
    }
    idsVistos.add(coleta.id);
  }
  const etapaBruta = Number(bruto.etapa);
  return {
    versao: 1,
    id: bruto.id,
    pacienteId: typeof bruto.pacienteId === "string" ? bruto.pacienteId : null,
    pacienteNome: typeof bruto.pacienteNome === "string" ? bruto.pacienteNome : null,
    etapa: ([1, 2, 3, 4].includes(etapaBruta) ? etapaBruta : 1) as 1 | 2 | 3 | 4,
    fluxo: bruto.fluxo === "exame_historico" ? "exame_historico" : undefined,
    servicos: lista(bruto.servicos).filter(
      (servico): servico is string => typeof servico === "string",
    ),
    objetivos: lista(bruto.objetivos).filter(
      (objetivo): objetivo is string => typeof objetivo === "string",
    ),
    coletaAtivaId: texto(bruto.coletaAtivaId, coletas[0].id),
    coletas,
    buscaMarcador: texto(bruto.buscaMarcador),
    marcadorEscolhidoId:
      typeof bruto.marcadorEscolhidoId === "string" ? bruto.marcadorEscolhidoId : null,
    valorTexto: texto(bruto.valorTexto),
    atualizado_em: texto(bruto.atualizado_em),
  };
}

/**
 * Junta os rascunhos do navegador com os do Supabase: mesmo
 * trabalho (mesmo id) fica com a cópia mais recente; trabalhos
 * diferentes coexistem. Ordena do mais recente para o mais antigo.
 */
export function mesclarRascunhos(
  ...listas: (RascunhoNovaAnalise | null | undefined)[][]
): RascunhoNovaAnalise[] {
  const porId = new Map<string, RascunhoNovaAnalise>();
  for (const rascunho of listas.flat()) {
    if (!rascunho) continue;
    const existente = porId.get(rascunho.id);
    if (!existente || rascunho.atualizado_em > existente.atualizado_em) {
      porId.set(rascunho.id, rascunho);
    }
  }
  return [...porId.values()].sort((a, b) =>
    b.atualizado_em.localeCompare(a.atualizado_em),
  );
}

/**
 * Descartar só com confirmação dela: sem confirmar, a lista volta
 * intacta. É a trava contra apagar trabalho aceito sem querer.
 */
export function descartarRascunho(
  rascunhos: RascunhoNovaAnalise[],
  id: string,
  confirmado: boolean,
): RascunhoNovaAnalise[] {
  if (!confirmado) return rascunhos;
  return rascunhos.filter((rascunho) => rascunho.id !== id);
}

/**
 * Limpeza depois de gerar: só limpa o rascunho correspondente se a
 * geração deu certo. Falhou ao gerar, o rascunho fica preservado
 * para ela tentar de novo sem refazer a conferência.
 */
export function limparRascunhoAposGeracao(
  rascunhos: RascunhoNovaAnalise[],
  id: string,
  geracaoDeuCerto: boolean,
): RascunhoNovaAnalise[] {
  if (!geracaoDeuCerto) return rascunhos;
  return rascunhos.filter((rascunho) => rascunho.id !== id);
}

/** Armazenamento mínimo (localStorage no navegador; fake nos testes). */
export type ArmazenamentoRascunho = {
  ler: (chave: string) => string | null;
  gravar: (chave: string, valor: string) => void;
  remover: (chave: string) => void;
};

export function carregarRascunhosDoNavegador(
  armazenamento: ArmazenamentoRascunho,
): RascunhoNovaAnalise[] {
  try {
    const bruto = armazenamento.ler(CHAVE_RASCUNHOS_NAVEGADOR);
    if (!bruto) return [];
    const listaBruta: unknown = JSON.parse(bruto);
    if (!Array.isArray(listaBruta)) return [];
    return mesclarRascunhos(
      listaBruta.map((item) => interpretarRascunho(item)),
    ).filter((rascunho) => rascunhoTemConteudo(rascunho));
  } catch {
    return [];
  }
}

export function gravarRascunhosNoNavegador(
  armazenamento: ArmazenamentoRascunho,
  rascunhos: RascunhoNovaAnalise[],
): void {
  try {
    if (rascunhos.length === 0) {
      armazenamento.remover(CHAVE_RASCUNHOS_NAVEGADOR);
    } else {
      armazenamento.gravar(CHAVE_RASCUNHOS_NAVEGADOR, JSON.stringify(rascunhos));
    }
  } catch {
    // Navegador sem espaço/permissão: o Supabase (com paciente) e o
    // indicador na tela continuam valendo; não quebra o fluxo.
  }
}

/** Insere/atualiza um rascunho na lista, mantendo os demais intactos. */
export function guardarRascunhoNaLista(
  rascunhos: RascunhoNovaAnalise[],
  rascunho: RascunhoNovaAnalise,
): RascunhoNovaAnalise[] {
  return mesclarRascunhos([
    ...rascunhos.filter((atual) => atual.id !== rascunho.id),
    rascunho,
  ]);
}
