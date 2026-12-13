/** Remove acentos e caixa para busca e comparação. */
export function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

const CATEGORIAS: Record<string, string> = {
  fitoterapico: "Fitoterápico",
  aminoacido: "Aminoácido",
  nutraceutico: "Nutracêutico",
  "acido graxo": "Ácido graxo",
  probiotico: "Probiótico",
  peptideo: "Peptídeo",
};

/** Rótulos de categoria com acentuação padronizada para exibição/filtro. */
export function rotuloCategoria(categoria: string): string {
  return CATEGORIAS[normalizar(categoria)] ?? categoria;
}
