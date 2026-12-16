import dados from "@/data/catalogo-marcadores.json";

/**
 * Camada de catálogo do banco de marcadores (Fase A2): exames do
 * Manual Hermes Pardini 2015/2016 deduplicados, com resumo em síntese
 * própria do que cada exame avalia. Faixa funcional pendente em todos;
 * referência laboratorial a confirmar no laudo. Exame ligado a
 * marcador de análise aponta para a ficha completa dos 92.
 */
export type ExameCatalogo = {
  id: string;
  nome: string;
  sinonimos: string[];
  grupo: string;
  frequencia: "rotina" | "especializado";
  codigo_tuss: string | null;
  resumo: string;
  resumo_nivel: "especifico" | "padrao" | "generico";
  referencia_laboratorial: string | null;
  referencia_fonte: string | null;
  faixa_funcional: null;
  marcadores_analise_ids: string[];
  paginas_manual: number[];
  pendencias: string[];
};

export const CATALOGO = (dados as { exames: ExameCatalogo[] }).exames;

export function buscarExameCatalogo(id: string): ExameCatalogo | undefined {
  return CATALOGO.find((exame) => exame.id === id);
}
