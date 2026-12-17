import PaginaInterna from "@/components/PaginaInterna";
import RelatorioAnalise from "@/components/RelatorioAnalise";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <PaginaInterna>
      <RelatorioAnalise analiseId={id} />
    </PaginaInterna>
  );
}
