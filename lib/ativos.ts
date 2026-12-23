import dados from "@/data/ativos.json";
import { normalizar } from "@/lib/texto";

export { normalizar, rotuloCategoria, rotuloVia, ROTULOS_SELO } from "@/lib/texto";

export type DosePorIndicacao = {
  indicacao: string;
  dose: string;
  frequencia?: string;
  via?: string;
  via_observacao?: string;
  observacao?: string;
  /** De onde veio o item (ficha do ativo ou protocolo da proprietária). */
  origem?: string;
  /** Divergência entre fontes aguardando conferência da proprietária. */
  revisao?: boolean;
};

export type LinhaTempoResultado = {
  periodo: string;
  descricao: string;
};

/**
 * Interação conhecida de uma ficha. Formatos aceitos (base fundida de
 * várias fontes): texto solto; objeto antigo { ativo, descricao }; ou
 * objeto estruturado { parceiro, parceiro_id?, tipo, texto }, com
 * parceiro_id ligando à ficha do parceiro quando ela existe.
 */
export type Interacao =
  | string
  | { ativo?: string; descricao?: string }
  | {
      parceiro: string;
      parceiro_id?: string;
      tipo?: "sinergia" | "competicao_cuidado" | "incompatibilidade_mescla";
      texto: string;
    };

export type FichaAtivo = {
  dose_por_indicacao?: DosePorIndicacao[];
  linha_tempo_resultados?: LinhaTempoResultado[];
  /** Etapas de titulação (ex.: Tirzepatida, Semaglutida). */
  tabela_titulacao?: { dose: string; periodo?: string }[];
  descricao_curta?: string;
  o_que_e?: string;
  beneficios?: string | string[];
  observacoes?: string;
  contraindicacoes?: string;
  sinergias?: string | string[];
  mecanismo?: string;
  pesquisas?: string | (string | { titulo: string; ano?: string })[];
  referencias_status?: string;
  interacoes?: string | Interacao[];
  interacoes_status?: string;
  reconstituicao?: string;
  classificacao?: string;
  notas_importacao?: string[];
  /** Divergências entre as fontes da proprietária, aguardando decisão dela. */
  pendencias?: string[];
};

/** Menção a protocolo ainda sem composição importada (injetável/peptídeo). */
export type MencaoProtocolo = {
  titulo: string;
  objetivo: string;
  frequencia_uso: string;
  via: string;
};
export type MencaoProtocoloInjetavel = MencaoProtocolo;

/**
 * Cada registro é uma APRESENTAÇÃO de uma substância (oral, injetável
 * ou tópica). Apresentações da mesma substância compartilham
 * substancia_id; formas/sais diferentes são substâncias próprias
 * ligadas por relacoes, sem fusão.
 */
export type Ativo = {
  id: string;
  nome: string;
  apelidos: string[];
  via: string;
  categoria: string;
  dose_tipica: string;
  evidencia: string;
  meia_vida: string;
  completude: string;
  substancia_id: string;
  substancia_nome: string;
  selos: string[];
  componentes: string[];
  relacoes: string[];
  ficha: FichaAtivo;
  protocolos_mencionados: (string | MencaoProtocolo)[];
};

export const ATIVOS = (dados as { ativos: Ativo[] }).ativos;

export function buscarAtivo(id: string): Ativo | undefined {
  return ATIVOS.find((ativo) => ativo.id === id);
}

/** Outras apresentações (vias) da mesma substância. */
export function apresentacoesDaSubstancia(ativo: Ativo): Ativo[] {
  return ATIVOS.filter(
    (a) => a.substancia_id === ativo.substancia_id && a.id !== ativo.id,
  );
}

/**
 * Interação espelhada: outra ficha lista este ativo como parceiro nas
 * Interações conhecidas dela, mas a ficha dele não lista de volta.
 * O bloco "Também listado em" da aba Sinergia mostra a relação dos
 * dois lados usando só o texto que já existe na base — nada inventado
 * e nenhum dado duplicado (a relação mora na ficha de origem).
 */
export type InteracaoEspelhada = {
  origem_id: string;
  origem_nome: string;
  origem_via: string;
  tipo?: "sinergia" | "competicao_cuidado" | "incompatibilidade_mescla";
  texto: string;
};

type InteracaoExtraida = {
  parceiroRotulo: string;
  parceiro_id?: string;
  tipo?: "sinergia" | "competicao_cuidado" | "incompatibilidade_mescla";
  texto: string;
};

const indiceNome = new Map<string, Ativo[]>();
const indiceApelido = new Map<string, Ativo[]>();
for (const ativo of ATIVOS) {
  const chaveNome = normalizar(ativo.nome);
  indiceNome.set(chaveNome, [...(indiceNome.get(chaveNome) ?? []), ativo]);
  for (const apelido of ativo.apelidos) {
    const chave = normalizar(apelido);
    indiceApelido.set(chave, [...(indiceApelido.get(chave) ?? []), ativo]);
  }
}

/**
 * Resolve o rótulo do parceiro para uma apresentação da biblioteca:
 * nome exato primeiro, apelido depois; entre apresentações da mesma
 * substância, prefere a mesma via da ficha de origem. Apelido
 * compartilhado por substâncias diferentes é ambíguo e não espelha.
 */
function resolverParceiro(rotulo: string, origem: Ativo): Ativo | undefined {
  const chave = normalizar(rotulo);
  for (const indice of [indiceNome, indiceApelido]) {
    const candidatos = indice.get(chave);
    if (!candidatos || candidatos.length === 0) continue;
    const substancias = new Set(candidatos.map((c) => c.substancia_id));
    if (substancias.size > 1) return undefined;
    const unicos = [...new Map(candidatos.map((c) => [c.id, c])).values()];
    return (
      unicos.find((c) => c.via === origem.via) ??
      unicos.find((c) => c.via === "oral") ??
      unicos[0]
    );
  }
  return undefined;
}

function nomesProprios(ativo: Ativo): Set<string> {
  return new Set([ativo.nome, ...ativo.apelidos].map(normalizar));
}

/**
 * Extrai parceiro/texto/tipo de cada interação da ficha, nos três
 * formatos da base. Nos formatos antigos o rótulo é "A + B": o
 * parceiro é o lado que não é a própria ficha. Entrada em que
 * nenhum lado é a própria ficha (conteúdo trocado na fonte) não
 * espelha, para não atribuir a interação ao ativo errado.
 */
function extrairInteracoes(ativo: Ativo): InteracaoExtraida[] {
  const interacoes = ativo.ficha.interacoes;
  const itens: Interacao[] = !interacoes
    ? []
    : typeof interacoes === "string"
      ? interacoes.trim()
        ? [interacoes]
        : []
      : interacoes;
  // Sinergias listadas como "A + B — texto" também espelham.
  const sinergias = ativo.ficha.sinergias;
  const itensSinergia: Interacao[] = !sinergias
    ? []
    : typeof sinergias === "string"
      ? sinergias.trim()
        ? [sinergias]
        : []
      : sinergias;
  const proprios = nomesProprios(ativo);
  const extraidas: InteracaoExtraida[] = [];

  for (const item of [...itens, ...itensSinergia]) {
    if (typeof item === "object" && "parceiro" in item) {
      extraidas.push({
        parceiroRotulo: item.parceiro,
        parceiro_id: item.parceiro_id,
        tipo: item.tipo,
        texto: item.texto,
      });
      continue;
    }
    const rotulo =
      typeof item === "string"
        ? item.split(/\s+[—-]\s+/)[0]
        : (item.ativo ?? "");
    const texto =
      typeof item === "string"
        ? item.slice(rotulo.length).replace(/^\s+[—-]\s+/, "") || item
        : (item.descricao ?? "");
    if (!texto || /^nenhuma intera/i.test(texto)) continue;
    const lados = rotulo.split(" + ").map((lado) => lado.trim()).filter(Boolean);
    if (lados.length < 2) continue;
    const parceiros = lados.filter((lado) => !proprios.has(normalizar(lado)));
    if (parceiros.length !== 1) continue;
    extraidas.push({
      parceiroRotulo: parceiros[0],
      tipo: /^sinergia\b/i.test(texto) ? "sinergia" : undefined,
      texto,
    });
  }
  return extraidas;
}

/** Substâncias que a própria ficha já lista como parceiras. */
function parceirosProprios(ativo: Ativo): Set<string> {
  const substancias = new Set<string>();
  for (const extraida of extrairInteracoes(ativo)) {
    const parceiro = extraida.parceiro_id
      ? buscarAtivo(extraida.parceiro_id)
      : resolverParceiro(extraida.parceiroRotulo, ativo);
    if (parceiro) substancias.add(parceiro.substancia_id);
  }
  return substancias;
}

/**
 * Interações em que outras fichas listam este ativo como parceiro,
 * sem duplicar as que a ficha dele já lista de volta.
 */
export function interacoesEspelhadas(ativo: Ativo): InteracaoEspelhada[] {
  const jaListadas = parceirosProprios(ativo);
  const vistas = new Set<string>();
  const espelhadas: InteracaoEspelhada[] = [];

  for (const origem of ATIVOS) {
    if (origem.substancia_id === ativo.substancia_id) continue;
    if (jaListadas.has(origem.substancia_id)) continue;
    for (const extraida of extrairInteracoes(origem)) {
      const parceiro = extraida.parceiro_id
        ? buscarAtivo(extraida.parceiro_id)
        : resolverParceiro(extraida.parceiroRotulo, origem);
      if (!parceiro || parceiro.id !== ativo.id) continue;
      const chave = `${origem.id}|${normalizar(extraida.texto)}`;
      if (vistas.has(chave)) continue;
      vistas.add(chave);
      espelhadas.push({
        origem_id: origem.id,
        origem_nome: origem.nome,
        origem_via: origem.via,
        tipo: extraida.tipo,
        texto: extraida.texto,
      });
    }
  }
  return espelhadas.sort((a, b) => a.origem_nome.localeCompare(b.origem_nome, "pt-BR"));
}

