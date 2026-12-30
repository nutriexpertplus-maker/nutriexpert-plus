import {
  BANCO_MARCADORES_DADOS,
  type Marcador,
  type SistemaMatriz,
} from "@/lib/marcadores";

/**
 * Matriz da Nutrição Funcional (curso Gabriel de Carvalho,
 * módulo 1, págs. PDF 7–13), em síntese própria: os marcadores
 * alterados são agrupados por sistema funcional na leitura do
 * relatório, em vez de lista solta. Agrupar não é diagnosticar:
 * um marcador pode pertencer a mais de um sistema e a leitura
 * continua sendo da profissional, sem prescrição automática e
 * sem despejar anamnese no relatório.
 */
export const SISTEMAS_MATRIZ: SistemaMatriz[] =
  BANCO_MARCADORES_DADOS.matriz_sistemas;

export function sistemaMatriz(id: string): SistemaMatriz | undefined {
  return SISTEMAS_MATRIZ.find((sistema) => sistema.id === id);
}

/** Títulos dos sistemas funcionais de um marcador, na ordem da matriz. */
export function titulosSistemasDoMarcador(marcador: Marcador): string[] {
  const ids = new Set(marcador.camadas.matriz?.sistemas ?? []);
  return SISTEMAS_MATRIZ.filter((sistema) => ids.has(sistema.id)).map(
    (sistema) => sistema.titulo,
  );
}

export type GrupoSistemaAlterados<T> = {
  sistema: SistemaMatriz;
  itens: T[];
};

/**
 * Agrupa itens alterados por sistema funcional, na ordem da
 * matriz. Item em vários sistemas aparece em cada um; item sem
 * sistema classificado vai para "Outros marcadores" no fim,
 * para nenhum alterado sumir da leitura.
 */
export function agruparAlteradosPorSistema<T extends { marcador: Marcador }>(
  itens: T[],
): GrupoSistemaAlterados<T>[] {
  const grupos: GrupoSistemaAlterados<T>[] = [];
  const semSistema: T[] = [];
  for (const sistema of SISTEMAS_MATRIZ) {
    const doSistema = itens.filter((item) =>
      (item.marcador.camadas.matriz?.sistemas ?? []).includes(sistema.id),
    );
    if (doSistema.length) grupos.push({ sistema, itens: doSistema });
  }
  for (const item of itens) {
    if (!(item.marcador.camadas.matriz?.sistemas ?? []).length)
      semSistema.push(item);
  }
  if (semSistema.length) {
    grupos.push({
      sistema: {
        id: "outros",
        titulo: "Outros marcadores",
        descricao: "Alterados ainda sem sistema funcional classificado.",
        modulo: 0,
        pagina_pdf: 0,
        marcadores_ids: [],
      },
      itens: semSistema,
    });
  }
  return grupos;
}

/**
 * Linhas limpas da leitura por sistemas para o relatório:
 * só sistema e nomes dos alterados, sem fonte, sem rótulo
 * técnico e sem anamnese — seguro para o PDF baixado.
 */
export function linhasSistemasAlterados<T extends { marcador: Marcador }>(
  itens: T[],
): string[] {
  return agruparAlteradosPorSistema(itens).map(
    (grupo) =>
      `- **${grupo.sistema.titulo}:** ${grupo.itens
        .map((item) => item.marcador.nome)
        .join(", ")}.`,
  );
}
