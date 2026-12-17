import { createClient } from "@supabase/supabase-js";
import type { AnamneseLink } from "./anamnese-link";

/**
 * Acesso de servidor à tabela anamnese_links para a página pública.
 *
 * Usa SUPABASE_SERVICE_ROLE_KEY somente aqui, no servidor — a chave
 * nunca vai para o navegador e o token nunca é registrado em log.
 * O paciente não tem login: quem autoriza é o token do link, já
 * conferido pelo hash antes de qualquer leitura ou gravação.
 * NUNCA importe este arquivo em componente "use client".
 */

export function clienteServidorSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chaveServico = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chaveServico) {
    throw new Error("Configuração do servidor incompleta.");
  }
  return createClient(url, chaveServico, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const COLUNAS_LINK =
  "id, user_id, paciente_id, token_hash, expires_at, used_at, respostas, status, created_at";

export async function buscarLinkPorHash(tokenHash: string): Promise<AnamneseLink | null> {
  const supabase = clienteServidorSupabase();
  const { data, error } = await supabase
    .from("anamnese_links")
    .select(COLUNAS_LINK)
    .eq("token_hash", tokenHash)
    .maybeSingle();
  if (error) throw new Error("Não foi possível verificar o link.");
  return (data as AnamneseLink | null) ?? null;
}

export async function nomePacienteDoLink(pacienteId: string): Promise<string | null> {
  const supabase = clienteServidorSupabase();
  const { data, error } = await supabase
    .from("pacientes")
    .select("nome")
    .eq("id", pacienteId)
    .maybeSingle();
  if (error || !data) return null;
  return (data as { nome: string }).nome;
}
