import { analisarNumero, type Analise } from "@/lib/fase-b";

/**
 * Relatório simples e fácil de encontrar/editar.
 *
 * A proprietária relatou que gerou o relatório, saiu da tela e não
 * conseguiu encontrá-lo de novo. Este módulo concentra a lógica pura
 * do caminho curto: relatórios recentes por paciente, classificação
 * direta do marcador e validação da edição manual.
 */

export const CLASSIFICACOES_RESULTADO = [
  "Normal",
  "Baixo",
  "Alto",
  "Limítrofe",
  "Adequado",
  "Positivo",
  "Negativo",
  "Indetectável",
  "Indeterminado",
  "Detectável em baixa quantidade",
  "Crítico",
  "A confirmar",
] as const;

export type ClassificacaoResultado = (typeof CLASSIFICACOES_RESULTADO)[number];

/** Classificação direta a partir da leitura já calculada pelo sistema. */
export function classificacaoAutomatica(params: {
  situacao: string;
  valor: number | null;
  valorTexto: string | null;
}): ClassificacaoResultado {
  const texto = (params.valorTexto ?? "").toLowerCase();
  if (params.valor === null && texto) {
    if (texto.includes("negativ")) return "Negativo";
    if (texto.includes("positiv")) return "Positivo";
    if (texto.includes("indetect")) return "Indetectável";
    if (texto.includes("indetermin")) return "Indeterminado";
    return "A confirmar";
  }
  switch (params.situacao) {
    case "dentro_funcional":
    case "dentro_normal":
      return "Adequado";
    case "fora_funcional":
      return "Limítrofe";
    case "fora_laboratorial":
    case "fora_normal":
      return "Alto";
    case "qualitativo":
      return "A confirmar";
    default:
      return "A confirmar";
  }
}

function dataAnalise(analise: Analise): string {
  return analise.data_coleta ?? analise.created_at;
}

/** Mais recentes primeiro: coleta, depois criação. */
export function ordenarAnalisesRecentes(analises: Analise[]): Analise[] {
  return [...analises].sort(
    (a, b) =>
      dataAnalise(b).localeCompare(dataAnalise(a)) ||
      b.created_at.localeCompare(a.created_at),
  );
}

/** Relatório mais recente de cada paciente, para a lista de Pacientes. */
export function relatorioRecentePorPaciente(
  analises: Analise[],
): Map<string, Analise> {
  const mapa = new Map<string, Analise>();
  for (const analise of ordenarAnalisesRecentes(analises)) {
    if (!mapa.has(analise.paciente_id)) mapa.set(analise.paciente_id, analise);
  }
  return mapa;
}

export type EdicaoResultado = {
  valorTextoDigitado: string;
  unidade: string;
  referenciaTexto: string;
  classificacao: string;
};

/**
 * Valida a edição manual de um marcador do relatório.
 * Valor numérico aceita vírgula; texto qualitativo entra como está.
 */
export function validarEdicaoResultado(edicao: EdicaoResultado): {
  erro: string | null;
  valor: number | null;
  valorTexto: string | null;
} {
  const digitado = edicao.valorTextoDigitado.trim();
  if (!digitado) {
    return { erro: "Informe o valor do marcador.", valor: null, valorTexto: null };
  }
  if (
    edicao.classificacao &&
    !(CLASSIFICACOES_RESULTADO as readonly string[]).includes(edicao.classificacao)
  ) {
    return { erro: "Classificação não reconhecida.", valor: null, valorTexto: null };
  }
  const numerico = analisarNumero(digitado);
  // Aceita milhar com decimal ("1.234,56"), como o analisarNumero.
  const pareceNumero =
    /^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(digitado) ||
    /^-?\d+(?:[.,]\d+)?$/.test(digitado);
  if (pareceNumero) {
    if (numerico === null) {
      return { erro: "Valor numérico inválido.", valor: null, valorTexto: null };
    }
    return { erro: null, valor: numerico, valorTexto: null };
  }
  return { erro: null, valor: null, valorTexto: digitado };
}

/** Caminho curto mostrado na tela, clique a clique. */
export const GUIA_RELATORIO = [
  "Pacientes",
  "nome da paciente",
  "aba Exames e Relatórios",
  "Abrir relatório",
] as const;
