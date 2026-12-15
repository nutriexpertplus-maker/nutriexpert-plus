import PaginaInterna from "@/components/PaginaInterna";
import AbasBibliotecas from "@/components/AbasBibliotecas";
import BibliotecaProtocolos from "@/components/BibliotecaProtocolos";
import {
  PROTOCOLOS,
  PROTOCOLOS_AGUARDANDO_FICHAS,
  categoriaProtocoloDoParam,
  protocolosDaCategoria,
} from "@/lib/protocolos";

export default async function ProtocolosPage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string }>;
}) {
  const { categoria } = await searchParams;
  const orais = protocolosDaCategoria("oral").length;
  return (
    <PaginaInterna>
      <h1>Biblioteca de Protocolos</h1>
      <p className="descricao">
        Protocolos oficiais do NutriExpert, em um só lugar e separados por categoria:
        {" "}{orais} de Suplementação Oral já importados, {PROTOCOLOS_AGUARDANDO_FICHAS.injetavel} injetáveis
        no resumo aguardando as fichas completas, e os de Peptídeos e os Meus Protocolos
        nas abas abaixo. Abra um protocolo para ver a composição completa, com link para
        a ficha de cada ativo.
      </p>
      <AbasBibliotecas ativa="protocolos" />
      <BibliotecaProtocolos
        categoriaInicial={categoriaProtocoloDoParam(categoria)}
        protocolos={PROTOCOLOS.map((p) => ({
          id: p.id,
          titulo: p.titulo,
          categoria: p.categoria,
          categoria_protocolo: p.categoria_protocolo,
          forma: p.forma,
          objetivo: p.objetivo,
          modo_de_uso: p.modo_de_uso,
          ativos: p.composicao.map((i) => i.ativo_nome),
        }))}
      />
    </PaginaInterna>
  );
}
