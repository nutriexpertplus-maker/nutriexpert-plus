import { NextResponse, type NextRequest } from "next/server";
import {
  LIMITE_CORPO_ANAMNESE_BYTES,
  hashTokenAnamnese,
  primeiroNome,
  situacaoLinkAnamnese,
  tokenAnamneseValido,
  validarRespostasPublicas,
  type AnamneseLink,
} from "@/lib/anamnese-link";
import {
  buscarLinkPorHash,
  clienteServidorSupabase,
  nomePacienteDoLink,
} from "@/lib/anamnese-link-server";

/**
 * API pública do link de anamnese (paciente sem login).
 *
 * GET  valida token, validade e uso único e devolve só o primeiro
 *      nome do paciente para a saudação da página.
 * POST grava as respostas validadas e marca o link como respondido
 *      em uma única atualização condicionada (uso único mesmo com
 *      envio duplicado simultâneo).
 *
 * Link inválido, expirado, revogado ou já usado responde com motivo
 * honesto, sem vazar nome nem qualquer dado do paciente. O token
 * nunca é registrado em log.
 */

export const dynamic = "force-dynamic";

type MotivoRecusa = "invalido" | "expirado" | "usado" | "revogado";

function recusa(motivo: MotivoRecusa) {
  const mensagens: Record<MotivoRecusa, string> = {
    invalido: "Este link de anamnese não é válido. Confira se copiou o link inteiro ou peça um novo.",
    expirado: "Este link de anamnese expirou. Peça um novo link para preencher.",
    usado: "Esta anamnese já foi enviada. Obrigado! Se precisar corrigir algo, peça um novo link.",
    revogado: "Este link de anamnese foi cancelado. Peça um novo link para preencher.",
  };
  return NextResponse.json(
    { erro: mensagens[motivo], motivo },
    { status: motivo === "invalido" ? 404 : 410 },
  );
}

function motivoDoLink(link: AnamneseLink): MotivoRecusa | null {
  const situacao = situacaoLinkAnamnese(link);
  if (situacao === "aguardando") return null;
  if (situacao === "expirado") return "expirado";
  if (situacao === "revogado") return "revogado";
  return "usado";
}

async function linkDoToken(token: string): Promise<AnamneseLink | null> {
  if (!tokenAnamneseValido(token)) return null;
  return buscarLinkPorHash(await hashTokenAnamnese(token));
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    const link = await linkDoToken(token);
    if (!link) return recusa("invalido");
    const motivo = motivoDoLink(link);
    if (motivo) return recusa(motivo);
    const nome = await nomePacienteDoLink(link.paciente_id);
    return NextResponse.json({
      primeiroNome: nome ? primeiroNome(nome) : "",
      expiraEm: link.expires_at,
    });
  } catch {
    return NextResponse.json(
      { erro: "Não foi possível verificar o link agora. Tente de novo em instantes." },
      { status: 500 },
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await params;
    if (!tokenAnamneseValido(token)) return recusa("invalido");

    const tamanho = Number(request.headers.get("content-length") ?? 0);
    if (tamanho > LIMITE_CORPO_ANAMNESE_BYTES) {
      return NextResponse.json({ erro: "Respostas muito longas." }, { status: 413 });
    }
    const corpoTexto = await request.text();
    if (corpoTexto.length > LIMITE_CORPO_ANAMNESE_BYTES) {
      return NextResponse.json({ erro: "Respostas muito longas." }, { status: 413 });
    }
    let corpo: unknown;
    try {
      corpo = JSON.parse(corpoTexto);
    } catch {
      return NextResponse.json({ erro: "Formato de respostas inválido." }, { status: 400 });
    }
    const respostasBrutas =
      corpo && typeof corpo === "object" && !Array.isArray(corpo)
        ? (corpo as Record<string, unknown>).respostas
        : undefined;
    const validacao = validarRespostasPublicas(respostasBrutas);
    if (!validacao.ok) {
      return NextResponse.json({ erro: validacao.erro }, { status: 400 });
    }

    const tokenHash = await hashTokenAnamnese(token);
    const agora = new Date().toISOString();
    const supabase = clienteServidorSupabase();
    // Atualização condicionada: só grava se o link continua
    // aguardando, sem uso e dentro da validade (uso único).
    const { data, error } = await supabase
      .from("anamnese_links")
      .update({
        respostas: validacao.respostas,
        used_at: agora,
        status: "respondido",
      })
      .eq("token_hash", tokenHash)
      .eq("status", "aguardando")
      .is("used_at", null)
      .gt("expires_at", agora)
      .select("id");
    if (error) {
      return NextResponse.json(
        { erro: "Não foi possível enviar agora. Tente de novo em instantes." },
        { status: 500 },
      );
    }
    if (!data || data.length === 0) {
      const link = await buscarLinkPorHash(tokenHash);
      if (!link) return recusa("invalido");
      return recusa(motivoDoLink(link) ?? "usado");
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { erro: "Não foi possível enviar agora. Tente de novo em instantes." },
      { status: 500 },
    );
  }
}
