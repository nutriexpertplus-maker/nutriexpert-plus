import dados from "@/data/protocolos.json";
import { normalizar } from "@/lib/texto";
import type { Ativo, MencaoProtocolo } from "@/lib/ativos";

/**
 * Categorias de protocolos da biblioteca (esclarecimento da proprietária em
 * 15/12/2026): os 205 protocolos já publicados são de suplementação oral.
 * Os 23 injetáveis foram importados na Etapa 8 e os 18 de peptídeos na
 * Etapa 9, após conferência do Word de fichas contra o resumo em PDF.
 * "Meus Protocolos" (Etapa 10) guarda os protocolos personalizados
 * criados por ela e os favoritos, no Supabase dela — ver
 * lib/meus-protocolos.ts; não entram nesta base oficial versionada.
 */
export type CategoriaProtocolo = "oral" | "injetavel" | "peptideo" | "meus";

export const ROTULO_CATEGORIA_PROTOCOLO: Record<CategoriaProtocolo, string> = {
  oral: "Suplementação Oral",
  injetavel: "Injetáveis",
  peptideo: "Peptídeos",
  meus: "Meus Protocolos",
};

/** Parâmetro de URL de cada categoria (?categoria=...). */
export const PARAM_CATEGORIA_PROTOCOLO: Record<CategoriaProtocolo, string> = {
  oral: "oral",
  injetavel: "injetaveis",
  peptideo: "peptideos",
  meus: "meus-protocolos",
};

export function categoriaProtocoloDoParam(param: string | undefined): CategoriaProtocolo {
  const entrada = (Object.entries(PARAM_CATEGORIA_PROTOCOLO) as [CategoriaProtocolo, string][])
    .find(([, valor]) => valor === param);
  return entrada ? entrada[0] : "oral";
}

/**
 * Contagens conhecidas fora da base importada, só para o estado honesto de
 * aba ainda não importada (nenhum protocolo é inventado a partir daqui).
 * Hoje nenhuma categoria oficial aguarda documento: oral, injetáveis e
 * peptídeos já foram importados.
 */
export const PROTOCOLOS_AGUARDANDO_FICHAS: Partial<Record<CategoriaProtocolo, number>> = {};

/**
 * Títulos mencionados nas fichas injetáveis que não são protocolos
 * injetáveis no documento da proprietária (conferido no Word da Etapa 8).
 * Ficam como menção honesta, sem link falso, aguardando decisão dela.
 */
export const TITULOS_MENCIONADOS_SEM_PROTOCOLO_INJETAVEL = [
  "Esteatose Hepática",
  "Reposição para Gestantes",
  "Prevenção Cabelo Branco",
];

export type ItemComposicao = {
  ativo_nome_original: string;
  ativo_nome: string;
  dose: string;
  ativo_id: string | null;
  /** Via de aplicação do item (protocolos injetáveis/peptídeos), quando houver. */
  via?: string;
  /** Frequência do item, quando a ficha do protocolo trouxer. */
  frequencia?: string;
  /** Como o item casou com a ficha do ativo na conferência da importação. */
  casamento?: string;
  nota_casamento?: string;
  /** Item sem link por casamento ainda não confirmado pela proprietária. */
  pendencia_casamento?: boolean;
};

export type Protocolo = {
  id: string;
  titulo: string;
  /** Categoria temática (ex.: "Queda Capilar", "Outros"). */
  categoria: string;
  /** Categoria da biblioteca: oral, injetável, peptídeo ou meus protocolos. */
  categoria_protocolo: CategoriaProtocolo;
  forma: string;
  objetivo: string;
  /** Taxa de sucesso como escrita na ficha da proprietária (injetáveis/peptídeos). */
  taxa_sucesso?: string;
  composicao: ItemComposicao[];
  modo_de_uso: string;
  duracao: string | null;
  beneficios: string[];
  monitoramento: string[];
  contraindicacoes: string[];
  /** Divergências aguardando decisão da proprietária, sem escolha nossa. */
  pendencias?: string[];
};

type ProtocoloBruto = Omit<Protocolo, "categoria_protocolo"> & {
  categoria_protocolo?: CategoriaProtocolo;
};

/**
 * Os 205 registros orais de data/protocolos.json não trazem
 * categoria_protocolo e são orais por padrão, sem alterar IDs nem links
 * existentes. Injetáveis e peptídeos trazem sua categoria_protocolo.
 */
export const PROTOCOLOS: Protocolo[] = (dados as { protocolos: ProtocoloBruto[] }).protocolos.map(
  (protocolo) => ({ ...protocolo, categoria_protocolo: protocolo.categoria_protocolo ?? "oral" }),
);

export function protocolosDaCategoria(categoria: CategoriaProtocolo): Protocolo[] {
  return PROTOCOLOS.filter((protocolo) => protocolo.categoria_protocolo === categoria);
}

export function buscarProtocolo(id: string): Protocolo | undefined {
  return PROTOCOLOS.find((protocolo) => protocolo.id === id);
}

export type ProtocoloDoAtivo = {
  id: string;
  titulo: string;
  categoria: string;
  categoria_protocolo: CategoriaProtocolo;
  forma: string;
  objetivo: string;
  dose: string;
  via?: string;
  frequencia?: string;
  duracao: string | null;
};

/**
 * Protocolos oficiais cuja composição contém esta apresentação, com a
 * dose dela. Protocolos orais casam também pela substância (a composição
 * oral aponta para a apresentação oral), para a ficha injetável/peptídeo
 * continuar mostrando os orais da substância; protocolos injetáveis e
 * de peptídeos só casam pela apresentação exata, sem atribuir à via errada.
 */
export function protocolosDoAtivo(ativoId: string, substanciaId: string = ativoId): ProtocoloDoAtivo[] {
  const encontrados: ProtocoloDoAtivo[] = [];
  for (const protocolo of PROTOCOLOS) {
    const item = protocolo.composicao.find(
      (i) =>
        i.ativo_id === ativoId ||
        (protocolo.categoria_protocolo === "oral" && i.ativo_id === substanciaId),
    );
    if (item) {
      encontrados.push({
        id: protocolo.id,
        titulo: protocolo.titulo,
        categoria: protocolo.categoria,
        categoria_protocolo: protocolo.categoria_protocolo,
        forma: protocolo.forma,
        objetivo: protocolo.objetivo,
        dose: item.dose,
        via: item.via,
        frequencia: item.frequencia,
        duracao: protocolo.duracao,
      });
    }
  }
  return encontrados;
}

export type MencaoClassificada = MencaoProtocolo & {
  /** Página do protocolo mencionado, quando ele já foi importado. */
  protocolo_id: string | null;
  categoria_protocolo: CategoriaProtocolo | null;
  /**
   * "fora_da_composicao": o protocolo completo existe, mas esta
   * apresentação não consta na composição oficial dele (menção herdada
   * ou casamento ainda pendente) — conferir, sem duplicar o ligado.
   * "sem_protocolo": nenhum protocolo importado tem esse título.
   */
  situacao: "fora_da_composicao" | "sem_protocolo";
};

/**
 * Menções da ficha que ainda não viraram protocolo ligado a esta
 * apresentação. Menção cujo título já aparece entre os protocolos
 * ligados não duplica: ela some da lista de menções e vale o card
 * completo, clicável, com vai-e-volta.
 */
export function mencoesAConferir(
  ativo: Ativo,
  protocolosLigados: ProtocoloDoAtivo[],
): MencaoClassificada[] {
  const titulosLigados = new Set(protocolosLigados.map((p) => normalizar(p.titulo)));
  const categoriaDaVia: CategoriaProtocolo | null =
    ativo.via === "injetavel" ? "injetavel" : ativo.via === "peptideo" ? "peptideo" : null;
  const restantes: MencaoClassificada[] = [];
  for (const mencao of ativo.protocolos_mencionados) {
    if (typeof mencao === "string") continue;
    if (titulosLigados.has(normalizar(mencao.titulo))) continue;
    const candidatos = PROTOCOLOS.filter(
      (p) => normalizar(p.titulo) === normalizar(mencao.titulo),
    );
    const protocolo =
      candidatos.find((p) => p.categoria_protocolo === categoriaDaVia) ?? candidatos[0];
    restantes.push({
      ...mencao,
      protocolo_id: protocolo?.id ?? null,
      categoria_protocolo: protocolo?.categoria_protocolo ?? null,
      situacao: protocolo ? "fora_da_composicao" : "sem_protocolo",
    });
  }
  return restantes;
}
