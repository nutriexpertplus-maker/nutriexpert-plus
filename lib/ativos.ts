import dados from "@/data/ativos.json";

export { normalizar, rotuloCategoria } from "@/lib/texto";

export type FichaAtivo = {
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
