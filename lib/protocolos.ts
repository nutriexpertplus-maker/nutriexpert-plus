import dados from "@/data/protocolos.json";

/**
 * Categorias de protocolos da biblioteca (esclarecimento da proprietária em
 * 15/12/2026): os 205 protocolos já publicados são de suplementação oral.
 * Injetáveis e peptídeos entram quando as fichas completas forem importadas
 * de forma auditada; "Meus Protocolos" é onde ficarão os protocolos criados
 * por ela (criação em etapa futura).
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
 * Contagens conhecidas fora da base importada, só para o estado honesto das
 * abas ainda não importadas (nenhum protocolo é inventado a partir daqui):
 * - injetáveis: 23 protocolos no resumo em PDF enviado em 15/12/2026,
 *   aguardando o Word com as fichas completas para conferência;
 * - peptídeos: 18 títulos mencionados nas fichas dos peptídeos, sem
 *   documento de protocolos completos ainda.
 */
export const PROTOCOLOS_AGUARDANDO_FICHAS: Partial<Record<CategoriaProtocolo, number>> = {
  injetavel: 23,
  peptideo: 18,
};

export type ItemComposicao = {
  ativo_nome_original: string;
  ativo_nome: string;
  dose: string;
  ativo_id: string | null;
  /** Via de aplicação do item (protocolos injetáveis/peptídeos), quando houver. */
  via?: string;
  /** Frequência do item, quando a ficha do protocolo trouxer. */
  frequencia?: string;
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
  composicao: ItemComposicao[];
  modo_de_uso: string;
  duracao: string | null;
  beneficios: string[];
  monitoramento: string[];
  contraindicacoes: string[];
};

type ProtocoloBruto = Omit<Protocolo, "categoria_protocolo"> & {
  categoria_protocolo?: CategoriaProtocolo;
};

/**
 * Os 205 registros atuais de data/protocolos.json são os protocolos orais;
 * registros sem categoria_protocolo são orais por padrão, sem alterar IDs
 * nem links existentes.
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
};

/** Protocolos oficiais cuja composição contém o ativo, com a dose dele. */
export function protocolosDoAtivo(ativoId: string): ProtocoloDoAtivo[] {
  const encontrados: ProtocoloDoAtivo[] = [];
  for (const protocolo of PROTOCOLOS) {
    const item = protocolo.composicao.find((i) => i.ativo_id === ativoId);
    if (item) {
      encontrados.push({
        id: protocolo.id,
        titulo: protocolo.titulo,
        categoria: protocolo.categoria,
        categoria_protocolo: protocolo.categoria_protocolo,
        forma: protocolo.forma,
        objetivo: protocolo.objetivo,
        dose: item.dose,
      });
    }
  }
  return encontrados;
}
