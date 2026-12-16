import { createClient } from "@/lib/supabase/client";
import type {
  DadosMeuProtocolo,
  MeuProtocolo,
  ProtocoloFavorito,
} from "@/lib/meus-protocolos";

/**
 * Acesso às tabelas meus_protocolos e protocolos_favoritos no Supabase
 * da proprietária, pelo cliente autenticado do navegador. A RLS garante
 * que cada usuária só lê e altera os próprios registros; nenhum segredo
 * vai no código (só as variáveis públicas NEXT_PUBLIC_* já existentes).
 * Erros sobem como Error com a mensagem do Supabase, para a tela mostrar
 * o que aconteceu sem travar.
 */

const COLUNAS =
  "id, user_id, nome, tipo, objetivo, duracao, forma, ativos, modo_uso, descricao, contraindicacoes, created_at, updated_at";

async function usuarioAtual() {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error(
      "Sua sessão não foi reconhecida. Saia e entre de novo para continuar.",
    );
  }
  return { supabase, user };
}

export async function listarMeusProtocolos(): Promise<MeuProtocolo[]> {
  const { supabase } = await usuarioAtual();
  const { data, error } = await supabase
    .from("meus_protocolos")
    .select(COLUNAS)
    .order("updated_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as MeuProtocolo[];
}

export async function buscarMeuProtocolo(id: string): Promise<MeuProtocolo | null> {
  const { supabase } = await usuarioAtual();
  const { data, error } = await supabase
    .from("meus_protocolos")
    .select(COLUNAS)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as MeuProtocolo | null) ?? null;
}

export async function criarMeuProtocolo(
  dados: DadosMeuProtocolo,
): Promise<MeuProtocolo> {
  const { supabase, user } = await usuarioAtual();
  const { data, error } = await supabase
    .from("meus_protocolos")
    .insert({ ...dados, user_id: user.id })
    .select(COLUNAS)
    .single();
  if (error) throw new Error(error.message);
  return data as MeuProtocolo;
}

export async function atualizarMeuProtocolo(
  id: string,
  dados: DadosMeuProtocolo,
): Promise<MeuProtocolo> {
  const { supabase } = await usuarioAtual();
  const { data, error } = await supabase
    .from("meus_protocolos")
    .update({ ...dados, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select(COLUNAS)
    .single();
  if (error) throw new Error(error.message);
  return data as MeuProtocolo;
}

export async function excluirMeuProtocolo(id: string): Promise<void> {
  const { supabase } = await usuarioAtual();
  const { error } = await supabase.from("meus_protocolos").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function listarFavoritos(): Promise<ProtocoloFavorito[]> {
  const { supabase } = await usuarioAtual();
  const { data, error } = await supabase
    .from("protocolos_favoritos")
    .select("user_id, protocolo_id, categoria, created_at")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as ProtocoloFavorito[];
}

export async function favoritarProtocolo(
  protocoloId: string,
  categoria: string,
): Promise<void> {
  const { supabase, user } = await usuarioAtual();
  const { error } = await supabase
    .from("protocolos_favoritos")
    .upsert(
      { user_id: user.id, protocolo_id: protocoloId, categoria },
      { onConflict: "user_id,protocolo_id", ignoreDuplicates: true },
    );
  if (error) throw new Error(error.message);
}

export async function desfavoritarProtocolo(protocoloId: string): Promise<void> {
  const { supabase } = await usuarioAtual();
  const { error } = await supabase
    .from("protocolos_favoritos")
    .delete()
    .eq("protocolo_id", protocoloId);
  if (error) throw new Error(error.message);
}
