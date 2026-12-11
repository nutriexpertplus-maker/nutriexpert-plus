import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import MenuLateral from "@/components/MenuLateral";

/**
 * Moldura das páginas internas: confere a sessão no servidor e
 * mostra o menu lateral verde ao lado do conteúdo.
 */
export default async function PaginaInterna({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="app-shell">
      <MenuLateral email={user.email ?? ""} />
      <main className="conteudo">{children}</main>
    </div>
  );
}
