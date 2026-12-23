import type { SituacaoCiclo } from "@/lib/ciclo";
import type { ResultadoLancado } from "@/lib/fase-b";
import type {
  ItemAuditoriaLaudo,
  ItemExtraidoLaudo,
  MencaoDescartadaLaudo,
} from "@/lib/laudo-pdf";
import type { OrigemLaudo } from "@/lib/laudo-ocr";

/**
 * Vários exames de uma vez (pedido da proprietária em 23/12/2026):
 * ela anexa todos os exames que o paciente tiver, de datas
 * diferentes, e só manda analisar depois de terminar de anexar.
 * Cada arquivo vira uma coleta com data/laboratório editáveis e
 * conferência item a item; ao salvar, uma análise por data alimenta
 * o comparativo e o relatório modelo.
 */

export type MetaLaudoAnexo = {
  arquivo_nome: string;
  arquivo_tamanho_bytes: number;
  origem: OrigemLaudo;
  paginas: number;
  confianca_media: number | null;
  data_coleta_extraida: string | null;
  laboratorio_extraido: string | null;
  nao_reconhecidos: string[];
  descartados: MencaoDescartadaLaudo[];
  /** Itens reconhecidos neste arquivo, para o resumo da coleta. */
  itens_reconhecidos: number;
};

export type ItemConferenciaLaudo = {
  item: ItemExtraidoLaudo;
  valorTexto: string;
  unidade: string;
  decisao: "pendente" | "aceito" | "recusado";
  arquivoNome: string;
};

export type ColetaTrabalho = {
  id: string;
  titulo: string;
  /** "manual" = coleta lançada à mão; "anexo" = veio de arquivo. */
  origem: "manual" | "anexo";
  dataColeta: string;
  laboratorio: string;
  situacaoCiclo: SituacaoCiclo | "";
  dum: string;
  resultados: ResultadoLancado[];
  conferencia: ItemConferenciaLaudo[];
  auditoriaItens: ItemAuditoriaLaudo[];
  laudos: MetaLaudoAnexo[];
};

export function novaColetaManual(
  id: string,
  situacaoCiclo: SituacaoCiclo | "" = "",
): ColetaTrabalho {
  return {
    id,
    titulo: "Coleta lançada manualmente",
    origem: "manual",
    dataColeta: "",
    laboratorio: "",
    situacaoCiclo,
    dum: "",
    resultados: [],
    conferencia: [],
    auditoriaItens: [],
    laudos: [],
  };
}

/** Data no nome do arquivo (ex.: exame-04-04-2024.pdf), só sugestão. */
export function dataDoNomeArquivo(nome: string): string | null {
  const br = nome.match(/(?:^|\D)(\d{2})[-_/](\d{2})[-_/](\d{4})(?:\D|$)/);
  if (br) {
    const [, dia, mes, ano] = br;
    if (Number(dia) >= 1 && Number(dia) <= 31 && Number(mes) >= 1 && Number(mes) <= 12) {
      return `${ano}-${mes}-${dia}`;
    }
  }
  const iso = nome.match(/(?:^|\D)(\d{4})[-_/](\d{2})[-_/](\d{2})(?:\D|$)/);
  if (iso) {
    const [, ano, mes, dia] = iso;
    if (Number(dia) >= 1 && Number(dia) <= 31 && Number(mes) >= 1 && Number(mes) <= 12) {
      return `${ano}-${mes}-${dia}`;
    }
  }
  return null;
}

export type ColetaAgrupada = {
  dataColeta: string | null;
  laboratorio: string | null;
  resultados: ResultadoLancado[];
  auditoriaItens: ItemAuditoriaLaudo[];
  laudos: MetaLaudoAnexo[];
  situacaoCiclo: SituacaoCiclo | "";
  dum: string;
  titulos: string[];
  conflitos: string[];
};

function mesmoResultado(a: ResultadoLancado, b: ResultadoLancado): boolean {
  return (
    a.valor === b.valor &&
    a.valor_texto === b.valor_texto &&
    a.unidade === b.unidade
  );
}

/**
 * Uma análise por data: coletas da mesma data (ex.: dois arquivos
 * do mesmo dia) são juntadas. Marcador repetido com valor diferente
 * ou ciclo divergente vira conflito visível — nada é gravado por
 * cima em silêncio.
 */
export function agruparColetasPorData(coletas: ColetaTrabalho[]): ColetaAgrupada[] {
  const comResultados = coletas.filter((c) => c.resultados.length > 0);
  const grupos = new Map<string, ColetaTrabalho[]>();
  for (const coleta of comResultados) {
    const chave = coleta.dataColeta || `sem-data-${coleta.id}`;
    const lista = grupos.get(chave) ?? [];
    lista.push(coleta);
    grupos.set(chave, lista);
  }
  const agrupadas: ColetaAgrupada[] = [];
  for (const lista of grupos.values()) {
    const resultados: ResultadoLancado[] = [];
    const conflitos: string[] = [];
    for (const coleta of lista) {
      for (const resultado of coleta.resultados) {
        const existente = resultados.find((r) => r.marcador_id === resultado.marcador_id);
        if (!existente) {
          resultados.push(resultado);
        } else if (!mesmoResultado(existente, resultado)) {
          conflitos.push(
            `Marcador repetido com valores diferentes na mesma data (${coleta.titulo}): confira qual vale e remova o outro lançamento.`,
          );
        }
      }
    }
    const situacoes = [...new Set(lista.map((c) => c.situacaoCiclo).filter(Boolean))];
    const dums = [...new Set(lista.map((c) => c.dum).filter(Boolean))];
    if (situacoes.length > 1 || dums.length > 1) {
      conflitos.push(
        "Ciclo menstrual divergente entre arquivos da mesma data: deixe a mesma marcação (DUM/menopausa) em todos.",
      );
    }
    const laboratorios = [
      ...new Set(lista.map((c) => c.laboratorio.trim()).filter(Boolean)),
    ];
    agrupadas.push({
      dataColeta: lista[0].dataColeta || null,
      laboratorio: laboratorios.length ? laboratorios.join(" · ") : null,
      resultados,
      auditoriaItens: lista.flatMap((c) => c.auditoriaItens),
      laudos: lista.flatMap((c) => c.laudos),
      situacaoCiclo: (situacoes[0] as SituacaoCiclo | undefined) ?? "",
      dum: dums[0] ?? "",
      titulos: lista.map((c) => c.titulo),
      conflitos,
    });
  }
  return agrupadas.sort((a, b) =>
    (a.dataColeta ?? "9999").localeCompare(b.dataColeta ?? "9999"),
  );
}
