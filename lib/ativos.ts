import dados from "@/data/ativos.json";

export { normalizar, rotuloCategoria } from "@/lib/texto";

export type DosePorIndicacao = {
  indicacao: string;
  dose: string;
  frequencia?: string;
  via?: string;
};

export type LinhaTempoResultado = {
  periodo: string;
  descricao: string;
};

export type FichaAtivo = {
  dose_por_indicacao?: DosePorIndicacao[];
  linha_tempo_resultados?: LinhaTempoResultado[];
  descricao_curta?: string;
  o_que_e?: string;
  beneficios?: string[];
  observacoes?: string;
  contraindicacoes?: string;
  sinergias?: string[];
  mecanismo?: string;
  pesquisas?: string[];
  interacoes?: string[];
  reconstituicao?: string;
};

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
  ficha: FichaAtivo;
  protocolos_mencionados: string[];
};

export const ATIVOS = (dados as { ativos: Ativo[] }).ativos;

export function buscarAtivo(id: string): Ativo | undefined {
  return ATIVOS.find((ativo) => ativo.id === id);
}
