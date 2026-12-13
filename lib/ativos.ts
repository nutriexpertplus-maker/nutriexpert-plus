import dados from "@/data/ativos.json";

export { normalizar, rotuloCategoria, rotuloVia, ROTULOS_SELO } from "@/lib/texto";

export type DosePorIndicacao = {
  indicacao: string;
  dose: string;
  frequencia?: string;
  via?: string;
  via_observacao?: string;
  observacao?: string;
};

export type LinhaTempoResultado = {
  periodo: string;
  descricao: string;
};

/**
 * Interação conhecida de uma ficha. Formatos aceitos (base fundida de
 * várias fontes): texto solto; objeto antigo { ativo, descricao }; ou
 * objeto estruturado { parceiro, parceiro_id?, tipo, texto }, com
 * parceiro_id ligando à ficha do parceiro quando ela existe.
 */
export type Interacao =
  | string
  | { ativo?: string; descricao?: string }
  | {
      parceiro: string;
      parceiro_id?: string;
      tipo?: "sinergia" | "competicao_cuidado";
      texto: string;
    };

export type FichaAtivo = {
  dose_por_indicacao?: DosePorIndicacao[];
  linha_tempo_resultados?: LinhaTempoResultado[];
  descricao_curta?: string;
  o_que_e?: string;
  beneficios?: string | string[];
  observacoes?: string;
  contraindicacoes?: string;
  sinergias?: string | string[];
  mecanismo?: string;
  pesquisas?: string | (string | { titulo: string; ano?: string })[];
  referencias_status?: string;
  interacoes?: string | Interacao[];
  interacoes_status?: string;
  reconstituicao?: string;
  classificacao?: string;
  notas_importacao?: string[];
};

export type MencaoProtocoloInjetavel = {
  titulo: string;
  objetivo: string;
  frequencia_uso: string;
  via: "injetavel";
};

/**
 * Cada registro é uma APRESENTAÇÃO de uma substância (oral, injetável
 * ou tópica). Apresentações da mesma substância compartilham
 * substancia_id; formas/sais diferentes são substâncias próprias
 * ligadas por relacoes, sem fusão.
 */
export type Ativo = {
  id: string;
  nome: string;
  apelidos: string[];
  via: string;
  categoria: string;
  dose_tipica: string;
  evidencia: string;
  meia_vida: string;
  completude: string;
  substancia_id: string;
  substancia_nome: string;
  selos: string[];
  componentes: string[];
  relacoes: string[];
  ficha: FichaAtivo;
  protocolos_mencionados: (string | MencaoProtocoloInjetavel)[];
};

export const ATIVOS = (dados as { ativos: Ativo[] }).ativos;

export function buscarAtivo(id: string): Ativo | undefined {
  return ATIVOS.find((ativo) => ativo.id === id);
}

/** Outras apresentações (vias) da mesma substância. */
export function apresentacoesDaSubstancia(ativo: Ativo): Ativo[] {
  return ATIVOS.filter(
    (a) => a.substancia_id === ativo.substancia_id && a.id !== ativo.id,
  );
}

