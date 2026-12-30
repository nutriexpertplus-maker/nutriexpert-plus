import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import PaginaInterna from "@/components/PaginaInterna";
import FichaMarcadorCamadas from "@/components/FichaMarcadorCamadas";
import { buscarMarcador } from "@/lib/marcadores";

export default async function FichaMarcadorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const marcador = buscarMarcador(id);
  if (!marcador) notFound();
  return (
    <PaginaInterna>
      <Link className="voltar" href="/bibliotecas/marcadores">
        <ArrowLeft size={17} aria-hidden /> Voltar para a Biblioteca de Marcadores
      </Link>
      <FichaMarcadorCamadas marcador={marcador} />
    </PaginaInterna>
  );
}
