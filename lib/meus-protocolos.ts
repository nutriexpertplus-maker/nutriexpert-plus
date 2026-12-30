import { normalizar } from "./texto";

/**
 * Meus Protocolos (Etapa 10): protocolos personalizados criados pela
 * proprietária e favoritos da biblioteca oficial, salvos no Supabase
 * dela (tabelas public.meus_protocolos e public.protocolos_favoritos,
 * com RLS — cada usuária só vê e altera os próprios registros).
 * Schema versionado em docs/sql/meus-protocolos.sql.
 */

/** Tipo do protocolo personalizado, alinhado às categorias da biblioteca. */
export type TipoMeuProtocolo = "oral" | "injetavel" | "peptideo";

export const ROTULO_TIPO_MEU_PROTOCOLO: Record<TipoMeuProtocolo, string> = {
  oral: "Suplementação Oral",
  injetavel: "Injetáveis",
  peptideo: "Peptídeos",
};

export const TIPOS_MEU_PROTOCOLO = Object.keys(
  ROTULO_TIPO_MEU_PROTOCOLO,
) as TipoMeuProtocolo[];

/** Item da composição, guardado no jsonb `ativos` de meus_protocolos. */
export type ItemMeuProtocolo = {
  nome: string;
  dose: string;
  via: string;
  frequencia: string;
  /** Apresentação escolhida na sugestão da biblioteca; null = texto livre. */
  ativo_id: string | null;
  /** Bloco/fase do item, quando o protocolo é organizado em blocos. */
  bloco?: string;
  /** Nota do item: sem ficha, divergência a resolver, cuidado etc. */
  observacao?: string;
  /**
   * Grupo de alternativas "OU" dentro do bloco (ex.: "silício orgânico
   * comercial"): itens com o mesmo grupo são escolha editável dela —
   * manter o que escolher e apagar os demais na cópia.
   */
  alternativa?: string;
};

/** Linha de public.meus_protocolos (campos de texto podem vir null). */
export type MeuProtocolo = {
  id: string;
  user_id: string;
  nome: string;
  tipo: TipoMeuProtocolo;
  objetivo: string | null;
  duracao: string | null;
  forma: string | null;
  ativos: ItemMeuProtocolo[];
  modo_uso: string | null;
  descricao: string | null;
  contraindicacoes: string | null;
  created_at: string;
  updated_at: string;
};

/** Linha de public.protocolos_favoritos. */
export type ProtocoloFavorito = {
  user_id: string;
  protocolo_id: string;
  categoria: string;
  created_at: string;
};

/** Dados do formulário, antes de gravar (todos os textos já aparados). */
export type DadosMeuProtocolo = {
  nome: string;
  tipo: TipoMeuProtocolo;
  objetivo: string;
  duracao: string;
  forma: string;
  ativos: ItemMeuProtocolo[];
  modo_uso: string;
  descricao: string;
  contraindicacoes: string;
};

export function itemVazio(): ItemMeuProtocolo {
  return { nome: "", dose: "", via: "", frequencia: "", ativo_id: null };
}

function itemTotalmenteVazio(item: ItemMeuProtocolo): boolean {
  return !item.nome.trim() && !item.dose.trim() && !item.via.trim() && !item.frequencia.trim();
}

/**
 * Valida o formulário em pt-BR. Linhas de ativo totalmente vazias são
 * ignoradas na gravação; linha com dose/via/frequência mas sem nome é
 * erro, para não salvar composição sem saber de qual ativo é a dose.
 * Retorna a lista de erros (vazia = pode salvar).
 */
export function validarMeuProtocolo(dados: DadosMeuProtocolo): string[] {
  const erros: string[] = [];
  if (!dados.nome.trim()) {
    erros.push("Dê um nome ao protocolo — o campo Nome é obrigatório.");
  }
  if (!TIPOS_MEU_PROTOCOLO.includes(dados.tipo)) {
    erros.push("Escolha o tipo do protocolo: Suplementação Oral, Injetáveis ou Peptídeos.");
  }
  dados.ativos.forEach((item, indice) => {
    if (!itemTotalmenteVazio(item) && !item.nome.trim()) {
      erros.push(
        `Na linha ${indice + 1} de Ativos/Doses falta o nome do ativo (ou apague a linha).`,
      );
    }
  });
  return erros;
}

/** Remove linhas vazias e apara os textos, pronto para gravar no Supabase. */
export function prepararParaSalvar(dados: DadosMeuProtocolo): DadosMeuProtocolo {
  return {
    nome: dados.nome.trim(),
    tipo: dados.tipo,
    objetivo: dados.objetivo.trim(),
    duracao: dados.duracao.trim(),
    forma: dados.forma.trim(),
    ativos: dados.ativos
      .filter((item) => !itemTotalmenteVazio(item))
      .map((item) => ({
        nome: item.nome.trim(),
        dose: item.dose.trim(),
        via: item.via.trim(),
        frequencia: item.frequencia.trim(),
        ativo_id: item.ativo_id,
        ...(item.bloco?.trim() ? { bloco: item.bloco.trim() } : {}),
        ...(item.observacao?.trim()
          ? { observacao: item.observacao.trim() }
          : {}),
        ...(item.alternativa?.trim()
          ? { alternativa: item.alternativa.trim() }
          : {}),
      })),
    modo_uso: dados.modo_uso.trim(),
    descricao: dados.descricao.trim(),
    contraindicacoes: dados.contraindicacoes.trim(),
  };
}

/** Ativo da biblioteca oferecido como sugestão ao digitar no formulário. */
export type AtivoSugestao = {
  id: string;
  nome: string;
  apelidos: string[];
  via: string;
  dose_tipica: string;
};

/**
 * Sugestões da biblioteca para o nome digitado: casa nome ou apelido
 * (sem acento/caixa), nome começando pelo termo vem primeiro. Texto
 * livre continua permitido — a sugestão só guarda o ativo_id quando
 * ela escolhe uma.
 */
export function sugerirAtivos(
  termo: string,
  ativos: AtivoSugestao[],
  limite = 8,
): AtivoSugestao[] {
  const busca = normalizar(termo);
  if (busca.length < 2) return [];
  const comecam: AtivoSugestao[] = [];
  const contem: AtivoSugestao[] = [];
  for (const ativo of ativos) {
    const nome = normalizar(ativo.nome);
    if (nome.startsWith(busca)) {
      comecam.push(ativo);
    } else if (
      nome.includes(busca) ||
      ativo.apelidos.some((apelido) => normalizar(apelido).includes(busca))
    ) {
      contem.push(ativo);
    }
  }
  const porNome = (a: AtivoSugestao, b: AtivoSugestao) =>
    a.nome.localeCompare(b.nome, "pt-BR");
  return [...comecam.sort(porNome), ...contem.sort(porNome)].slice(0, limite);
}

/** Contraindicações digitadas separadas por vírgula ou linha viram lista. */
export function listaContraindicacoes(texto: string | null | undefined): string[] {
  if (!texto?.trim()) return [];
  return texto
    .split(/[\n;]+|,\s+(?=[A-ZÀ-Ú])/)
    .map((item) => item.trim())
    .filter(Boolean);
}
