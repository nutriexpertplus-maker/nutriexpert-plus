import PaginaInterna from "@/components/PaginaInterna";
import DetalhePaciente from "@/components/DetalhePaciente";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <PaginaInterna>
      <DetalhePaciente pacienteId={id} />
    </PaginaInterna>
  );
}
