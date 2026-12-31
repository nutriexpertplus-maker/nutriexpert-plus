import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  CATEGORIAS_ALIMENTOS,
  FONTE_ALIMENTOS,
  SUBGRUPOS_ALIMENTOS,
  buscarNaBase,
  gerarPlanoNaBase,
  substitutosNaBase,
} from "@/lib/alimentos";

/**
 * API autenticada da base de alimentos (IBGE POF 2008-2009).
 * Sem sessão, 401 — a base não é pública.
 *
 * GET ?q=arroz&categoria=&subgrupo=  -> busca por nome
 * GET ?substitutos=<id>&gramas=100&evitar=leite,ovo
 *   -> substitutos do mesmo subgrupo com porção equivalente
 * POST { plano, contexto } -> plano simples gerado + texto dele
 */

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { erro: "Sessão não reconhecida. Entre de novo para continuar." },
      { status: 401 },
    );
  }

  const params = request.nextUrl.searchParams;
  const substitutosId = params.get("substitutos");
  if (substitutosId) {
    const gramas = Number(params.get("gramas") ?? "100");
    const resultado = substitutosNaBase(
      substitutosId,
      Number.isFinite(gramas) && gramas > 0 ? gramas : 100,
      params.get("evitar") ?? undefined,
    );
    if (!resultado) {
      return NextResponse.json({ erro: "Alimento não encontrado." }, { status: 404 });
    }
    return NextResponse.json({
      original: resultado.original,
      substitutos: resultado.substitutos.map((substituto) => ({
        alimento: substituto.alimento,
        gramasEquivalentes: substituto.gramasEquivalentes,
        criterio: substituto.criterio,
        medidaSugerida: substituto.medidaSugerida,
      })),
    });
  }

  const consulta = (params.get("q") ?? "").slice(0, 120);
  const alimentos = buscarNaBase(consulta, {
    categoria: params.get("categoria") || undefined,
    subgrupo: params.get("subgrupo") || undefined,
    limite: 30,
  });
  return NextResponse.json({
    fonte: FONTE_ALIMENTOS,
    categorias: CATEGORIAS_ALIMENTOS,
    subgrupos: SUBGRUPOS_ALIMENTOS,
    alimentos,
  });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { erro: "Sessão não reconhecida. Entre de novo para continuar." },
      { status: 401 },
    );
  }
  const corpo = (await request.json().catch(() => null)) as {
    plano?: Parameters<typeof gerarPlanoNaBase>[0];
    contexto?: Parameters<typeof gerarPlanoNaBase>[1];
  } | null;
  const resultado = gerarPlanoNaBase(corpo?.plano ?? null, corpo?.contexto ?? {});
  return NextResponse.json(resultado);
}
