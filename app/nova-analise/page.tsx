import PaginaInterna from "@/components/PaginaInterna";
import FluxoNovaAnalise from "@/components/FluxoNovaAnalise";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ servicos?: string; paciente?: string }>;
}) {
  const params = await searchParams;
  const servicos = params.servicos ? params.servicos.split(",").filter(Boolean) : ["exame"];
  return (
    <PaginaInterna>
      <FluxoNovaAnalise servicosIniciais={servicos} pacienteInicialId={params.paciente} />
    </PaginaInterna>
  );
}
