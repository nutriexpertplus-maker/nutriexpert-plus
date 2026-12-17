import type { Metadata } from "next";
import AnamnesePublica from "@/components/AnamnesePublica";

export const metadata: Metadata = {
  title: "Sua anamnese — NutriExpert",
  robots: { index: false, follow: false },
};

/**
 * Página pública do link de anamnese: sem login e sem menu interno,
 * só a marca NutriExpert e o questionário. Quem autoriza é o token
 * do link, validado no servidor pela API /api/anamnese/[token].
 */
export default async function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <main className="anamnese-publica-pagina">
      <header className="anamnese-publica-cabecalho">
        <strong>NutriExpert</strong>
        <span>Nutrição Funcional</span>
      </header>
      <AnamnesePublica token={token} />
      <footer className="anamnese-publica-rodape">
        Suas respostas vão somente para a profissional que enviou este link.
      </footer>
    </main>
  );
}
