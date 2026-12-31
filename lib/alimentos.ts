import dados from "@/data/alimentos.json";
import {
  buscarAlimentos,
  gerarPlanoSimples,
  substitutosEquivalentes,
  textoPlanoAlimentar,
  type Alimento,
  type ContextoGeracaoPlano,
  type PlanoAlimentarSalvo,
  type Substituto,
} from "@/lib/plano-alimentar";

/**
 * Base de alimentos no servidor (IBGE POF 2008-2009 + medidas
 * caseiras agregadas). Fica fora do navegador: a tela consulta pela
 * API autenticada /api/alimentos, para a base de 1.971 itens não
 * pesar no carregamento da ficha do paciente.
 */

type BaseAlimentos = {
  fonte: string;
  base: string;
  nutrientes: { chave: string; rotulo: string; unidade: string; tabela: string }[];
  categorias: string[];
  subgrupos: { id: string; rotulo: string; criterio: string }[];
  total_itens: number;
  total_medidas_agregadas: number;
  alimentos: Alimento[];
};

const base = dados as unknown as BaseAlimentos;

export const ALIMENTOS: Alimento[] = base.alimentos;
export const CATEGORIAS_ALIMENTOS = base.categorias;
export const SUBGRUPOS_ALIMENTOS = base.subgrupos;
export const FONTE_ALIMENTOS = base.fonte;

export function buscarNaBase(
  consulta: string,
  filtros: { categoria?: string; subgrupo?: string; limite?: number } = {},
): Alimento[] {
  return buscarAlimentos(ALIMENTOS, consulta, filtros);
}

export function alimentoPorId(id: string): Alimento | null {
  return ALIMENTOS.find((alimento) => alimento.id === id) ?? null;
}

export function substitutosNaBase(
  id: string,
  gramas: number,
  evitar?: string,
): { original: Alimento; substitutos: Substituto[] } | null {
  const original = alimentoPorId(id);
  if (!original) return null;
  return {
    original,
    substitutos: substitutosEquivalentes(ALIMENTOS, original, gramas, {
      evitar,
      limite: 8,
    }),
  };
}

/** Plano simples gerado por regras sobre a base, para ela personalizar. */
export function gerarPlanoNaBase(
  plano: PlanoAlimentarSalvo | null | undefined,
  contexto: ContextoGeracaoPlano,
): { plano: PlanoAlimentarSalvo; texto: string } {
  const gerado = gerarPlanoSimples(ALIMENTOS, plano, contexto);
  return { plano: gerado, texto: textoPlanoAlimentar(gerado) };
}
