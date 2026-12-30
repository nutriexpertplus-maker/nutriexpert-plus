import PaginaInterna from "@/components/PaginaInterna";
import RelatorioConjunto from "@/components/RelatorioConjunto";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string; conjuntoId: string }>;
}) {
  const { id, conjuntoId } = await params;
  return (
    <PaginaInterna>
      <RelatorioConjunto pacienteId={id} conjuntoId={conjuntoId} />
    </PaginaInterna>
  );
}
