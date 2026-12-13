import PaginaInterna from "@/components/PaginaInterna";
import AbasBibliotecas from "@/components/AbasBibliotecas";
import BibliotecaProtocolos from "@/components/BibliotecaProtocolos";
import { PROTOCOLOS } from "@/lib/protocolos";

export default function ProtocolosPage() {
  return (
    <PaginaInterna>
      <h1>Biblioteca de Protocolos</h1>
      <p className="descricao">
        {PROTOCOLOS.length} protocolos oficiais do NutriExpert, em um só lugar.
        Abra um protocolo para ver a composição completa, com link para a ficha de cada ativo.
      </p>
      <AbasBibliotecas ativa="protocolos" />
      <BibliotecaProtocolos
        protocolos={PROTOCOLOS.map((p) => ({
          id: p.id,
          titulo: p.titulo,
          categoria: p.categoria,
          forma: p.forma,
          objetivo: p.objetivo,
          modo_de_uso: p.modo_de_uso,
          ativos: p.composicao.map((i) => i.ativo_nome),
        }))}
      />
    </PaginaInterna>
  );
}
