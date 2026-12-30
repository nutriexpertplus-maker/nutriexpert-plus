import { buscarMarcador } from "@/lib/marcadores";
import { formatarData, type Analise, type ResultadoAnalise } from "@/lib/fase-b";
import type { ColetaTrabalho } from "@/lib/laudo-lote";
import type { AuditoriaLaudoAnalise, ItemAuditoriaLaudo } from "@/lib/laudo-pdf";

/**
 * Análise um exame por vez + juntar depois (aprovado pela
 * proprietária em 30/12/2026, proposta em
 * proactivity/nutriexpert-analise-um-a-um/proposta.md).
 *
 * Lógica pura: cobertura visível por exame, fila de conferência
 * um a um, seleção para o relatório completo/temporal, perfil de
 * leitura por laboratório e divisão da tabela evolutiva para
 * nunca cortar a coluna Faixa.
 */

export type CoberturaExame = {
  /** Itens que o leitor casou com o banco, aguardando ou decididos. */
  reconhecidos: number;
  aceitos: number;
  pendentes: number;
  recusados: number;
  /** Resultados lançados na análise (aceitos + manuais). */
  lancados: number;
  /** Linhas com cara de resultado que não casaram com o banco. */
  naoReconhecidos: string[];
  /** Menções descartadas, cada uma com o motivo. */
  descartados: { trecho: string; motivo: string }[];
  /** Marcadores do painel esperado que não apareceram na leitura. */
  esperadosNaoEncontrados: { id: string; nome: string; painel: string }[];
  texto: string;
};

/**
 * Painéis com conjunto conhecido: se parte do painel apareceu na
 * leitura, o resto é "esperado" — buraco nomeado, para lançar à
 * mão, em vez de sumir como "—" no relatório.
 */
const PAINEIS_ESPERADOS: { painel: string; minimo: number; marcadores: string[] }[] = [
  {
    painel: "Hemograma",
    minimo: 3,
    marcadores: [
      "hemacias", "hemoglobina", "hematocrito", "vcm", "hcm", "chcm", "rdw",
      "leucocitos", "segmentados", "linfocitos", "monocitos", "eosinofilos",
      "basofilos", "plaquetas",
    ],
  },
  {
    painel: "Lipídios",
    minimo: 2,
    marcadores: [
      "colesterol-total", "hdl-colesterol", "colesterol-ldl",
      "triglicerideos", "colesterol-vldl", "colesterol-nao-hdl",
    ],
  },
  {
    painel: "Hepático",
    minimo: 2,
    marcadores: ["tgo-ast", "tgp-alt", "gama-gt", "fosfatase-alcalina", "bilirrubina-total"],
  },
  { painel: "Tireoide", minimo: 1, marcadores: ["tsh-ultrassensivel", "t4-livre"] },
  { painel: "Ferro / anemia", minimo: 1, marcadores: ["ferritina-serica", "ferro-serico"] },
  { painel: "Renal", minimo: 1, marcadores: ["creatinina", "ureia-soro"] },
  {
    painel: "Proteínas",
    minimo: 2,
    marcadores: ["proteinas-totais", "albumina", "globulinas"],
  },
  {
    painel: "Glicêmico",
    minimo: 2,
    marcadores: ["glicose", "hemoglobina-glicada-a1c", "insulina-basal"],
  },
];

export function esperadosNaoEncontrados(
  marcadorIdsPresentes: Iterable<string>,
): CoberturaExame["esperadosNaoEncontrados"] {
  const presentes = new Set(marcadorIdsPresentes);
  const faltando: CoberturaExame["esperadosNaoEncontrados"] = [];
  for (const painel of PAINEIS_ESPERADOS) {
    const achados = painel.marcadores.filter((id) => presentes.has(id)).length;
    if (achados < painel.minimo) continue;
    for (const id of painel.marcadores) {
      if (presentes.has(id)) continue;
      const marcador = buscarMarcador(id);
      faltando.push({ id, nome: marcador?.nome ?? id, painel: painel.painel });
    }
  }
  return faltando;
}

function textoCobertura(c: Omit<CoberturaExame, "texto">): string {
  const partes = [
    `${c.reconhecidos} reconhecido(s)`,
    `${c.lancados} lançado(s)`,
  ];
  if (c.pendentes) partes.push(`${c.pendentes} aguardando decisão`);
  if (c.naoReconhecidos.length)
    partes.push(`${c.naoReconhecidos.length} não reconhecido(s) p/ lançar à mão`);
  if (c.descartados.length) partes.push(`${c.descartados.length} descartado(s) com motivo`);
  if (c.esperadosNaoEncontrados.length)
    partes.push(
      `esperado e não encontrado: ${c.esperadosNaoEncontrados.map((e) => e.nome).join(", ")}`,
    );
  return partes.join(" · ");
}

/** Cobertura de um exame ainda em conferência (uma coleta). */
export function coberturaDaColeta(coleta: ColetaTrabalho): CoberturaExame {
  const presentes = new Set<string>([
    ...coleta.conferencia.map((i) => i.item.marcador_id),
    ...coleta.resultados.map((r) => r.marcador_id),
  ]);
  const base = {
    reconhecidos: coleta.conferencia.length,
    aceitos: coleta.conferencia.filter((i) => i.decisao === "aceito").length,
    pendentes: coleta.conferencia.filter((i) => i.decisao === "pendente").length,
    recusados: coleta.conferencia.filter((i) => i.decisao === "recusado").length,
    lancados: coleta.resultados.length,
    naoReconhecidos: coleta.laudos.flatMap((l) => l.nao_reconhecidos),
    descartados: coleta.laudos.flatMap((l) => l.descartados),
    esperadosNaoEncontrados: esperadosNaoEncontrados(presentes),
  };
  return { ...base, texto: textoCobertura(base) };
}

/** Cobertura de uma análise já salva, a partir da auditoria do laudo. */
export function coberturaDaAnalise(
  analise: Analise,
  resultados: ResultadoAnalise[],
  auditorias: AuditoriaLaudoAnalise[] | undefined,
): CoberturaExame {
  const daAnalise = (auditorias ?? []).filter((a) => a.analise_id === analise.id);
  const itens = daAnalise.flatMap((a) => a.itens);
  const presentes = new Set<string>([
    ...itens.map((i) => i.marcador_id),
    ...resultados.filter((r) => r.analise_id === analise.id).map((r) => r.marcador_id),
  ]);
  const base = {
    reconhecidos: itens.length,
    aceitos: itens.filter((i) => i.decisao !== "recusado").length,
    pendentes: 0,
    recusados: itens.filter((i) => i.decisao === "recusado").length,
    lancados: resultados.filter((r) => r.analise_id === analise.id).length,
    naoReconhecidos: daAnalise.flatMap((a) => a.nao_reconhecidos),
    descartados: daAnalise.flatMap((a) => a.descartados ?? []),
    esperadosNaoEncontrados: esperadosNaoEncontrados(presentes),
  };
  return { ...base, texto: textoCobertura(base) };
}

/**
 * Fila um a um: vários anexos entram, mas a conferência e o
 * fechamento são sempre de um exame por vez, em sequência.
 */
export function resumoFilaUmAUum(coletas: ColetaTrabalho[]): {
  total: number;
  prontas: number;
  aguardando: number;
  proximaId: string | null;
  texto: string;
} {
  const comConteudo = coletas.filter(
    (c) => c.resultados.length > 0 || c.conferencia.length > 0,
  );
  const aguardandoColetas = comConteudo.filter((c) =>
    c.conferencia.some((i) => i.decisao === "pendente"),
  );
  const prontas = comConteudo.length - aguardandoColetas.length;
  return {
    total: comConteudo.length,
    prontas,
    aguardando: aguardandoColetas.length,
    proximaId: aguardandoColetas[0]?.id ?? null,
    texto:
      comConteudo.length === 0
        ? "Nenhum exame na fila ainda."
        : `Fila um a um: ${prontas} de ${comConteudo.length} exame(s) conferido(s)` +
          (aguardandoColetas.length
            ? ` · próximo: “${aguardandoColetas[0].titulo}”`
            : " · todos conferidos, prontos para gerar um a um ou juntar depois"),
  };
}

/**
 * Relatório completo e temporal: documento à parte, gerado da
 * seleção de análises individuais já conferidas. Desfazer a
 * seleção apaga só o conjunto — as individuais ficam intactas.
 */
export type RelatorioConjuntoSalvo = {
  id: string;
  analise_ids: string[];
  /** Itens que ela escolheu gerar neste conjunto (cinco itens). */
  servicos: string[];
  /** Objetivos marcados para este relatório temporal. */
  objetivos?: string[];
  /** Anamnese já aplicada/registrada quando o conjunto nasceu. */
  anamnese_registrada?: boolean;
  criado_em: string;
  atualizado_em: string;
  /** updated_at de cada análise na geração, p/ detectar correção depois. */
  versoes_analises: Record<string, string>;
};

export function criarRelatorioConjunto(params: {
  id: string;
  analises: Analise[];
  servicos: string[];
  objetivos?: string[];
  anamneseRegistrada?: boolean;
  agora?: string;
}): RelatorioConjuntoSalvo {
  const agora = params.agora ?? new Date().toISOString();
  return {
    id: params.id,
    analise_ids: params.analises.map((a) => a.id),
    servicos: params.servicos,
    objetivos: params.objetivos ?? [],
    anamnese_registrada: params.anamneseRegistrada ?? false,
    criado_em: agora,
    atualizado_em: agora,
    versoes_analises: Object.fromEntries(
      params.analises.map((a) => [a.id, a.updated_at]),
    ),
  };
}

/**
 * Bloqueio nomeado antes de gerar (30/12/2026): exame selecionado
 * sem nenhum resultado salvo não vira relatório vazio em silêncio —
 * a tela diz qual exame é e o que fazer. Lista vazia = pode gerar.
 */
export function examesSemResultados(
  selecionadas: Analise[],
  resultados: ResultadoAnalise[],
): { analise: Analise; mensagem: string }[] {
  const comResultado = new Set(resultados.map((r) => r.analise_id));
  return selecionadas
    .filter((analise) => !comResultado.has(analise.id))
    .map((analise) => ({
      analise,
      mensagem:
        `O exame de ${formatarData(analise.data_coleta ?? analise.created_at)}` +
        `${analise.laboratorio ? ` (${analise.laboratorio})` : ""} está no histórico ` +
        "sem nenhum marcador lançado, então não entra na análise. Abra esse exame, " +
        "confira/lance os resultados — ou desmarque ele da seleção — e gere de novo.",
    }));
}

/** Conjunto ficou desatualizado se alguma individual foi corrigida depois. */
export function conjuntoDesatualizado(
  conjunto: RelatorioConjuntoSalvo,
  analises: Analise[],
): boolean {
  return conjunto.analise_ids.some((id) => {
    const analise = analises.find((a) => a.id === id);
    return !analise || analise.updated_at !== conjunto.versoes_analises[id];
  });
}

/** Regenerar atualiza a foto das versões, sem tocar nas individuais. */
export function regenerarRelatorioConjunto(
  conjunto: RelatorioConjuntoSalvo,
  analises: Analise[],
  agora = new Date().toISOString(),
): RelatorioConjuntoSalvo {
  const selecionadas = analises.filter((a) => conjunto.analise_ids.includes(a.id));
  return {
    ...conjunto,
    atualizado_em: agora,
    versoes_analises: Object.fromEntries(
      selecionadas.map((a) => [a.id, a.updated_at]),
    ),
  };
}

/** Desfazer: remove só o conjunto da lista; individuais intactas. */
export function desfazerRelatorioConjunto(
  conjuntos: RelatorioConjuntoSalvo[],
  conjuntoId: string,
): RelatorioConjuntoSalvo[] {
  return conjuntos.filter((c) => c.id !== conjuntoId);
}

/**
 * Perfil de leitura por laboratório: aprende só o padrão (unidade
 * deformada, correções frequentes), nunca valores de paciente.
 */
export type PerfilLeituraLaboratorio = {
  laboratorio: string;
  exames_conferidos: number;
  itens_aceitos: number;
  itens_corrigidos: number;
  /** Ex.: "unidade lida mg/di confirmada mg/dL (3×)". */
  padroes: string[];
  atualizado_em: string;
};

export function atualizarPerfisLaboratorio(
  perfis: PerfilLeituraLaboratorio[] | undefined,
  laboratorio: string | null | undefined,
  itens: ItemAuditoriaLaudo[],
  agora = new Date().toISOString(),
): PerfilLeituraLaboratorio[] {
  const nome = laboratorio?.trim();
  if (!nome || itens.length === 0) return perfis ?? [];
  const lista = [...(perfis ?? [])];
  const indice = lista.findIndex(
    (p) => p.laboratorio.toLowerCase() === nome.toLowerCase(),
  );
  const atual: PerfilLeituraLaboratorio =
    indice >= 0
      ? { ...lista[indice], padroes: [...lista[indice].padroes] }
      : {
          laboratorio: nome,
          exames_conferidos: 0,
          itens_aceitos: 0,
          itens_corrigidos: 0,
          padroes: [],
          atualizado_em: agora,
        };
  atual.exames_conferidos += 1;
  atual.itens_aceitos += itens.filter((i) => i.decisao !== "recusado").length;
  atual.itens_corrigidos += itens.filter(
    (i) => i.decisao === "aceito_corrigido",
  ).length;
  for (const item of itens) {
    if (
      item.confirmado &&
      item.extraido.unidade &&
      item.confirmado.unidade !== item.extraido.unidade
    ) {
      const padrao = `unidade lida “${item.extraido.unidade}” confirmada “${item.confirmado.unidade}”`;
      const existente = atual.padroes.findIndex((p) => p.startsWith(padrao));
      if (existente >= 0) {
        const vezes = Number(atual.padroes[existente].match(/\((\d+)×\)$/)?.[1] ?? 1);
        atual.padroes[existente] = `${padrao} (${vezes + 1}×)`;
      } else {
        atual.padroes.push(`${padrao} (1×)`);
      }
    }
  }
  atual.atualizado_em = agora;
  if (indice >= 0) lista[indice] = atual;
  else lista.push(atual);
  return lista;
}

/**
 * Tabela evolutiva sem corte: no máximo 4 datas por tabela, com a
 * coluna Faixa repetida em cada parte — na tela, no celular e no
 * PDF nenhuma coluna some.
 */
export const MAX_DATAS_POR_TABELA = 4;

export function dividirColetasParaTabela<T>(
  coletas: T[],
  maximo = MAX_DATAS_POR_TABELA,
): T[][] {
  if (coletas.length === 0) return [[]];
  const partes: T[][] = [];
  for (let i = 0; i < coletas.length; i += maximo) {
    partes.push(coletas.slice(i, i + maximo));
  }
  return partes;
}
