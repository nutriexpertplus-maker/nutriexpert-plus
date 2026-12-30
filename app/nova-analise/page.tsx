import PaginaInterna from "@/components/PaginaInterna";
import FluxoNovaAnalise from "@/components/FluxoNovaAnalise";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ paciente?: string }>;
}) {
  const params = await searchParams;
  return (
    <PaginaInterna>
      <FluxoNovaAnalise pacienteInicialId={params.paciente} />
    </PaginaInterna>
  );
}
