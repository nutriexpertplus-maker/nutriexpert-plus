import {
  SECOES_ANAMNESE,
  respostaPreenchida,
  textoResposta,
  type PerguntaAnamnese,
  type RespostaAnamnese,
} from "./anamnese";
import {
  SECOES_QUESTIONARIOS,
  limparRespostasQuestionario,
  textoRespostaQuestionario,
} from "./qrm";

/**
 * Link público de anamnese: lógica pura compartilhada entre a ficha
 * do paciente (profissional logada), a página pública que o paciente
 * preenche sem login e a API no servidor.
 *
 * Segurança em resumo:
 * - o token é aleatório forte (32 bytes) e só o hash SHA-256 dele é
 *   salvo no banco (`anamnese_links.token_hash`); o token em si só
 *   aparece no link que a profissional copia/compartilha;
 * - validade de 7 dias e uso único: depois de respondido, expirado
 *   ou revogado, o link não aceita mais nada;
 * - as respostas recebidas ficam pendentes de revisão: nada entra na
 *   ficha sem a profissional clicar em "Aplicar à anamnese".
 */

export const VALIDADE_LINK_ANAMNESE_DIAS = 7;

/** Teto do corpo aceito pela API pública (bytes de JSON). */
export const LIMITE_CORPO_ANAMNESE_BYTES = 128 * 1024;

const LIMITE_TEXTO = 500;
const LIMITE_TEXTO_LONGO = 4000;
const LIMITE_TOTAL_CARACTERES = 60000;

export type StatusLinkAnamnese =
  | "aguardando"
  | "respondido"
  | "aplicado"
  | "descartado"
  | "revogado"
  | "expirado";

export type AnamneseLink = {
  id: string;
  user_id: string;
  paciente_id: string;
  token_hash: string;
  expires_at: string;
  used_at: string | null;
  respostas: Record<string, RespostaAnamnese> | null;
  status: string;
  created_at: string;
};

/** Token de 32 bytes aleatórios em base64url (43 caracteres). */
export function gerarTokenAnamnese(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let binario = "";
  bytes.forEach((byte) => {
    binario += String.fromCharCode(byte);
  });
  return btoa(binario).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function tokenAnamneseValido(token: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}

/** Hash SHA-256 (hex) do token — é só isto que vai para o banco. */
export async function hashTokenAnamnese(token: string): Promise<string> {
  const dados = new TextEncoder().encode(token);
  const resumo = await crypto.subtle.digest("SHA-256", dados);
  return [...new Uint8Array(resumo)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function expiracaoLinkAnamnese(agora = new Date()): Date {
  return new Date(agora.getTime() + VALIDADE_LINK_ANAMNESE_DIAS * 24 * 60 * 60 * 1000);
}

/**
 * Situação exibida do link. "expirado" é derivado da validade quando
 * o link ainda estava aguardando; os demais vêm do status salvo.
 */
export function situacaoLinkAnamnese(
  link: Pick<AnamneseLink, "status" | "expires_at" | "used_at">,
  agora = new Date(),
): StatusLinkAnamnese {
  if (link.status === "respondido" || link.used_at) {
    return link.status === "aplicado" || link.status === "descartado"
      ? link.status
      : "respondido";
  }
  if (link.status === "revogado") return "revogado";
  if (link.status === "aplicado" || link.status === "descartado") return link.status;
  if (new Date(link.expires_at).getTime() <= agora.getTime()) return "expirado";
  return "aguardando";
}

export const ROTULO_STATUS_LINK: Record<StatusLinkAnamnese, string> = {
  aguardando: "Aguardando resposta",
  respondido: "Respondido — aguardando revisão",
  aplicado: "Aplicado à anamnese",
  descartado: "Descartado",
  revogado: "Revogado",
  expirado: "Expirado",
};

export function primeiroNome(nomeCompleto: string): string {
  return nomeCompleto.trim().split(/\s+/)[0] ?? "";
}

// Anamnese completa + QRM pontuado + questionários dirigidos
// (lote 2 do curso Gabriel): o link público vale igual para todos,
// com a mesma revisão antes de aplicar.
const TODAS_SECOES = [...SECOES_ANAMNESE, ...SECOES_QUESTIONARIOS];

const PERGUNTAS_POR_ID = new Map<string, PerguntaAnamnese>(
  TODAS_SECOES.flatMap((secao) =>
    secao.perguntas.map((pergunta) => [pergunta.id, pergunta] as const),
  ),
);

export type ResultadoValidacaoRespostas =
  | { ok: true; respostas: Record<string, RespostaAnamnese> }
  | { ok: false; erro: string };

/**
 * Valida as respostas vindas da página pública contra as perguntas
 * conhecidas: campo extra, tipo errado, opção fora da lista, escala
 * fora de 0–10 ou texto gigante rejeitam o envio inteiro. Respostas
 * vazias são descartadas; ao menos uma resposta é exigida.
 */
export function validarRespostasPublicas(entrada: unknown): ResultadoValidacaoRespostas {
  if (!entrada || typeof entrada !== "object" || Array.isArray(entrada)) {
    return { ok: false, erro: "Formato de respostas inválido." };
  }
  const brutas = entrada as Record<string, unknown>;
  const respostas: Record<string, RespostaAnamnese> = {};
  let totalCaracteres = 0;

  for (const [id, valor] of Object.entries(brutas)) {
    const pergunta = PERGUNTAS_POR_ID.get(id);
    if (!pergunta) {
      return { ok: false, erro: "Resposta para pergunta desconhecida." };
    }
    if (valor === null || valor === undefined || valor === "") continue;

    if (pergunta.tipo === "multipla_escolha") {
      if (!Array.isArray(valor)) {
        return { ok: false, erro: `Resposta inválida em "${pergunta.rotulo}".` };
      }
      const opcoes = pergunta.opcoes ?? [];
      const itens = [...new Set(valor.map((item) => String(item).trim()).filter(Boolean))];
      if (itens.some((item) => !opcoes.includes(item)) || itens.length > opcoes.length) {
        return { ok: false, erro: `Opção inválida em "${pergunta.rotulo}".` };
      }
      if (itens.length) {
        respostas[id] = itens;
        totalCaracteres += itens.join("").length;
      }
      continue;
    }

    if (typeof valor !== "string") {
      return { ok: false, erro: `Resposta inválida em "${pergunta.rotulo}".` };
    }
    const texto = valor.trim();
    if (!texto) continue;

    if (pergunta.tipo === "pontuacao_qrm") {
      if (!/^[0-4]$/.test(texto)) {
        return { ok: false, erro: `Pontuação inválida em "${pergunta.rotulo}".` };
      }
    } else if (pergunta.tipo === "escala") {
      if (!/^(10|[0-9])$/.test(texto)) {
        return { ok: false, erro: `Escala inválida em "${pergunta.rotulo}".` };
      }
    } else if (pergunta.tipo === "sim_nao") {
      if (texto !== "Sim" && texto !== "Não") {
        return { ok: false, erro: `Resposta inválida em "${pergunta.rotulo}".` };
      }
    } else if (pergunta.tipo === "escolha_unica") {
      if (!(pergunta.opcoes ?? []).includes(texto)) {
        return { ok: false, erro: `Opção inválida em "${pergunta.rotulo}".` };
      }
    } else {
      const limite = pergunta.tipo === "texto_longo" ? LIMITE_TEXTO_LONGO : LIMITE_TEXTO;
      if (texto.length > limite) {
        return { ok: false, erro: `Texto muito longo em "${pergunta.rotulo}".` };
      }
    }
    respostas[id] = texto;
    totalCaracteres += texto.length;
  }

  if (totalCaracteres > LIMITE_TOTAL_CARACTERES) {
    return { ok: false, erro: "Respostas muito longas. Encurte os textos e tente de novo." };
  }
  if (Object.keys(respostas).length === 0) {
    return { ok: false, erro: "Responda ao menos uma pergunta antes de enviar." };
  }
  return { ok: true, respostas: limparRespostasQuestionario(respostas) };
}

/**
 * Mescla as respostas recebidas sobre as já registradas: pergunta
 * respondida no link substitui a anterior; pergunta não respondida
 * mantém o que já estava na ficha. Nada é apagado.
 */
export function mesclarRespostasAnamnese(
  atuais: Record<string, RespostaAnamnese> | null | undefined,
  recebidas: Record<string, RespostaAnamnese> | null | undefined,
): Record<string, RespostaAnamnese> {
  const mescladas = { ...(atuais ?? {}) };
  for (const [id, resposta] of Object.entries(recebidas ?? {})) {
    if (PERGUNTAS_POR_ID.has(id) && respostaPreenchida(resposta)) {
      mescladas[id] = resposta;
    }
  }
  return limparRespostasQuestionario(mescladas);
}

/**
 * Campos da anamnese resumida derivados das respostas-chave do
 * questionário. Campo sem resposta correspondente volta vazio para
 * quem chama manter o resumo já registrado (nunca apaga).
 */
export function resumoDerivadoDasRespostas(
  respostas: Record<string, RespostaAnamnese>,
): Record<string, string> {
  const texto = (id: string) => textoResposta(respostas[id]);
  return {
    queixas_principais: texto("queixa_principal"),
    objetivo: texto("prioridade_expectativa"),
    historia_clinica: [texto("diagnosticos"), texto("cirurgias_internacoes"), texto("saude_mental")]
      .filter(Boolean)
      .join("\n"),
    medicamentos_em_uso: texto("medicamentos_em_uso"),
    suplementos_em_uso: texto("suplementos_em_uso"),
    alergias: texto("alergias"),
    habitos_sono_intestino: [
      texto("funcionamento_intestinal"),
      texto("detalhe_intestino"),
      texto("qualidade_sono"),
      texto("atividade_fisica"),
    ]
      .filter(Boolean)
      .join("\n"),
  };
}

/** Respostas recebidas agrupadas por seção, para a revisão na ficha. */
export function respostasPorSecao(
  respostas: Record<string, RespostaAnamnese> | null | undefined,
): { titulo: string; itens: { rotulo: string; texto: string }[] }[] {
  const dados = respostas ?? {};
  return TODAS_SECOES.map((secao) => ({
    titulo: secao.titulo,
    itens: secao.perguntas
      .filter((pergunta) => respostaPreenchida(dados[pergunta.id]))
      .map((pergunta) => ({
        rotulo: pergunta.rotulo,
        texto:
          pergunta.tipo === "pontuacao_qrm"
            ? textoRespostaQuestionario(pergunta, dados[pergunta.id])
            : textoResposta(dados[pergunta.id]),
      })),
  })).filter((secao) => secao.itens.length > 0);
}
