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

export function rotuloVia(via: string): string {
  return (
    { oral: "Oral", injetavel: "Injetável", peptideo: "Peptídeo", topico: "Tópico" }[via] ??
    via
  );
}

export const ROTULOS_SELO: Record<string, string> = {
  ficha_incompleta: "Ficha incompleta — em complementação",
  ficha_magra: "Ficha magra — em complementação",
  revisao_clinica: "Revisão clínica pendente",
  ampola_sem_concentracao: "Dose em ampola sem concentração — revisar",
  conferencia_pendente: "Conferência pendente — decidir depois",
  dose_vaga: "Dose vaga na ficha — conferir",
  primeira_linha: "1ª linha (resumo)",
};
