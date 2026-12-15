import PaginaInterna from "@/components/PaginaInterna";
import AbasBibliotecas from "@/components/AbasBibliotecas";
import BibliotecaProtocolos from "@/components/BibliotecaProtocolos";
import {
  PROTOCOLOS,
  PROTOCOLOS_AGUARDANDO_FICHAS,
  categoriaProtocoloDoParam,
  protocolosDaCategoria,
} from "@/lib/protocolos";

/** Vias-base dos itens (IM, IV, SC...) para o filtro da aba. */
function viasDoProtocolo(vias: (string | undefined)[]): string[] {
  const encontradas = new Set<string>();
  for (const via of vias) {
    if (!via) continue;
    for (const base of ["IM", "IV", "SC"]) {
      if (new RegExp(`\\b${base}\\b`).test(via)) encontradas.add(base);
    }
    if (/pápulas/i.test(via)) encontradas.add("Pápulas no couro");
  }
  return [...encontradas];
}

export default async function ProtocolosPage({
  searchParams,
}: {
  searchParams: Promise<{ categoria?: string }>;
}) {
  const { categoria } = await searchParams;
  const orais = protocolosDaCategoria("oral").length;
  const injetaveis = protocolosDaCategoria("injetavel").length;
  return (
    <PaginaInterna>
      <h1>Biblioteca de Protocolos</h1>
      <p className="descricao">
        Protocolos oficiais do NutriExpert, em um só lugar e separados por categoria:
        {" "}{orais} de Suplementação Oral e {injetaveis} Injetáveis já importados e
        conferidos; os de Peptídeos ({PROTOCOLOS_AGUARDANDO_FICHAS.peptideo} títulos
        mencionados) e os Meus Protocolos ficam nas abas abaixo. Abra um protocolo para
        ver a composição completa, com link para a ficha de cada ativo.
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
          duracao: p.duracao,
          taxa_sucesso: p.taxa_sucesso,
          vias: viasDoProtocolo(p.composicao.map((i) => i.via)),
          itens_ampola_sem_concentracao: p.composicao.filter((i) =>
            /ampola/i.test(i.dose),
          ).length,
          itens_casamento_pendente: p.composicao.filter((i) => i.pendencia_casamento)
            .length,
          ativos: p.composicao.map((i) => i.ativo_nome),
        }))}
      />
    </PaginaInterna>
  );
}
