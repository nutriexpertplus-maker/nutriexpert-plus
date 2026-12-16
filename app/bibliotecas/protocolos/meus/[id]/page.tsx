import PaginaInterna from "@/components/PaginaInterna";
import DetalheMeuProtocolo from "@/components/DetalheMeuProtocolo";
import { ATIVOS } from "@/lib/ativos";

export default async function MeuProtocoloPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <PaginaInterna>
      <DetalheMeuProtocolo
        id={id}
        ativosSugestao={ATIVOS.map((a) => ({
          id: a.id,
          nome: a.nome,
          apelidos: a.apelidos,
          via: a.via,
          dose_tipica: a.dose_tipica,
        }))}
      />
    </PaginaInterna>
  );
}
