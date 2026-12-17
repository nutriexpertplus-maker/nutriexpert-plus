import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Rotas que exigem login. Sem sessão, o usuário volta para /login.
const ROTAS_PROTEGIDAS = [
  "/dashboard",
  "/pacientes",
  "/nova-analise",
  "/analises",
  "/bibliotecas",
  "/estoque",
  "/configuracoes",
  "/tutorial",
];

/**
 * Renova a sessão do Supabase a cada requisição e protege as rotas
 * internas: sem login, redireciona para /login; já logado e tentando
 * abrir /login, vai direto para /dashboard.
 */
export async function updateSession(request: NextRequest) {
  // Única rota pública além do login: o link de anamnese que o
  // paciente preenche sem conta (/anamnese/* e sua API). Quem
  // autoriza é o token do link, validado no servidor.
  const caminhoPublico = request.nextUrl.pathname;
  if (
    caminhoPublico.startsWith("/anamnese/") ||
    caminhoPublico.startsWith("/api/anamnese/")
  ) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Importante: não colocar código entre createServerClient e getUser().
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const caminho = request.nextUrl.pathname;
  const ehProtegida = ROTAS_PROTEGIDAS.some(
    (rota) => caminho === rota || caminho.startsWith(`${rota}/`),
  );

  if (!user && ehProtegida) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && caminho === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
