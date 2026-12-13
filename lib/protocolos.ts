import dados from "@/data/protocolos.json";

export type ItemComposicao = {
  ativo_nome_original: string;
  ativo_nome: string;
  dose: string;
  ativo_id: string | null;
};

export type Protocolo = {
  id: string;
  titulo: string;
  categoria: string;
  forma: string;
  objetivo: string;
  composicao: ItemComposicao[];
  modo_de_uso: string;
  duracao: string | null;
  beneficios: string[];
  monitoramento: string[];
  contraindicacoes: string[];
};

export const PROTOCOLOS = (dados as { protocolos: Protocolo[] }).protocolos;

export function buscarProtocolo(id: string): Protocolo | undefined {
  return PROTOCOLOS.find((protocolo) => protocolo.id === id);
}

export type ProtocoloDoAtivo = {
  id: string;
  titulo: string;
  categoria: string;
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
        forma: protocolo.forma,
        objetivo: protocolo.objetivo,
        dose: item.dose,
      });
    }
  }
  return encontrados;
}
