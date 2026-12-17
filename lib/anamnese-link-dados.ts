import { createClient } from "@/lib/supabase/client";
import {
  expiracaoLinkAnamnese,
  gerarTokenAnamnese,
  hashTokenAnamnese,
  mesclarRespostasAnamnese,
  resumoDerivadoDasRespostas,
  type AnamneseLink,
} from "@/lib/anamnese-link";
import {
  anamneseCompleta,
  prepararPaciente,
  type Paciente,
} from "@/lib/fase-b";
import { atualizarPaciente } from "@/lib/fase-b-dados";

/**
 * Lado da profissional (logada) do link público de anamnese, pelo
 * cliente autenticado do navegador. A RLS garante que cada usuária
 * só vê e altera os próprios links. O token é gerado aqui, mostrado
 * uma única vez para copiar/compartilhar, e só o hash vai ao banco.
 */

const COLUNAS_LINK =
  "id, user_id, paciente_id, token_hash, expires_at, used_at, respostas, status, created_at";

async function usuarioAtual() {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error("Sua sessão não foi reconhecida. Saia e entre de novo para continuar.");
  }
  return { supabase, user };
}

export async function listarLinksAnamnese(pacienteId: string): Promise<AnamneseLink[]> {
  const { supabase } = await usuarioAtual();
  const { data, error } = await supabase
    .from("anamnese_links")
    .select(COLUNAS_LINK)
    .eq("paciente_id", pacienteId)
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as AnamneseLink[];
}

/**
 * Gera um link novo (validade de 7 dias) e devolve a URL completa
 * para copiar/compartilhar. A URL só existe neste retorno: depois
 * disso o sistema guarda apenas o hash, então link perdido se
 * resolve gerando outro e revogando o anterior.
 */
export async function criarLinkAnamnese(
  pacienteId: string,
): Promise<{ link: AnamneseLink; url: string }> {
  const { supabase, user } = await usuarioAtual();
  const token = gerarTokenAnamnese();
  const { data, error } = await supabase
    .from("anamnese_links")
    .insert({
      user_id: user.id,
      paciente_id: pacienteId,
      token_hash: await hashTokenAnamnese(token),
      expires_at: expiracaoLinkAnamnese().toISOString(),
      status: "aguardando",
    })
    .select(COLUNAS_LINK)
    .single();
  if (error) throw new Error(error.message);
  return {
    link: data as AnamneseLink,
    url: `${window.location.origin}/anamnese/${token}`,
  };
}

export async function revogarLinkAnamnese(id: string): Promise<void> {
  const { supabase } = await usuarioAtual();
  const { error } = await supabase
    .from("anamnese_links")
    .update({ status: "revogado" })
    .eq("id", id)
    .eq("status", "aguardando");
  if (error) throw new Error(error.message);
}

export async function descartarRespostasAnamnese(id: string): Promise<void> {
  const { supabase } = await usuarioAtual();
  const { error } = await supabase
    .from("anamnese_links")
    .update({ status: "descartado" })
    .eq("id", id)
    .eq("status", "respondido");
  if (error) throw new Error(error.message);
}

/**
 * Aplica as respostas revisadas à ficha: mescla em
 * anamnese.completa sem apagar respostas anteriores não
 * respondidas no link, atualiza o resumo derivado e marca o link
 * como aplicado. Nada entra na ficha sem esta ação da profissional.
 */
export async function aplicarRespostasAnamnese(
  paciente: Paciente,
  link: AnamneseLink,
): Promise<Paciente> {
  const respostasMescladas = mesclarRespostasAnamnese(
    paciente.anamnese?.completa?.respostas,
    link.respostas,
  );
  const resumoAtual = anamneseCompleta(paciente.anamnese);
  const derivado = resumoDerivadoDasRespostas(respostasMescladas);
  const anamnese = {
    ...resumoAtual,
    queixas_principais: derivado.queixas_principais || resumoAtual.queixas_principais,
    objetivo: derivado.objetivo || resumoAtual.objetivo,
    historia_clinica: derivado.historia_clinica || resumoAtual.historia_clinica,
    medicamentos_em_uso: derivado.medicamentos_em_uso || resumoAtual.medicamentos_em_uso,
    suplementos_em_uso: derivado.suplementos_em_uso || resumoAtual.suplementos_em_uso,
    alergias: derivado.alergias || resumoAtual.alergias,
    habitos_sono_intestino:
      derivado.habitos_sono_intestino || resumoAtual.habitos_sono_intestino,
    completa: {
      versao: 1,
      respostas: respostasMescladas,
      atualizado_em: new Date().toISOString(),
    },
  };
  const atualizado = await atualizarPaciente(
    paciente.id,
    prepararPaciente({
      nome: paciente.nome,
      data_nascimento: paciente.data_nascimento,
      sexo: paciente.sexo,
      telefone: paciente.telefone,
      email: paciente.email,
      observacoes: paciente.observacoes,
      anamnese,
    }),
  );
  const { supabase } = await usuarioAtual();
  const { error } = await supabase
    .from("anamnese_links")
    .update({ status: "aplicado" })
    .eq("id", link.id)
    .eq("status", "respondido");
  if (error) throw new Error(error.message);
  return atualizado;
}
