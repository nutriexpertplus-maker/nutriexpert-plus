import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import PaginaInterna from "@/components/PaginaInterna";
import FichaMarcadorCamadas from "@/components/FichaMarcadorCamadas";
import { buscarExameCatalogo } from "@/lib/catalogo-marcadores";
import { buscarMarcador } from "@/lib/marcadores";

/**
 * Rota antiga do catálogo: exame fundido num marcador de análise
 * redireciona para a ficha única; os demais mostram a ficha em
 * camadas do próprio exame.
 */
export default async function FichaCatalogoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const marcador = buscarMarcador(id);
  if (marcador) {
    return (
      <PaginaInterna>
        <Link className="voltar" href="/bibliotecas/marcadores">
          <ArrowLeft size={17} aria-hidden /> Voltar para a Biblioteca de Marcadores
        </Link>
        <FichaMarcadorCamadas marcador={marcador} />
      </PaginaInterna>
    );
  }
  const exame = buscarExameCatalogo(id);
  if (exame && exame.marcadores_analise_ids.length === 1) {
    redirect(`/bibliotecas/marcadores/${exame.marcadores_analise_ids[0]}`);
  }
  notFound();
}
