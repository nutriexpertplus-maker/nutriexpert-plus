import PaginaInterna from "@/components/PaginaInterna";
import AbasBibliotecas from "@/components/AbasBibliotecas";
import BibliotecaMarcadores from "@/components/BibliotecaMarcadores";
import { BANCO_MARCADORES, textoFaixaGovernante } from "@/lib/marcadores";

export default function MarcadoresPage() {
  return (
    <PaginaInterna>
      <h1>Biblioteca de Marcadores</h1>
      <p className="descricao">
        Banco em camadas: {BANCO_MARCADORES.length} identidades fundindo os 92 de análise,
        o catálogo de 831 exames, a presença nos 14 livros e os nomes novos. Referência
        normal de livro é candidata até conferência na página; integrativa conhecida governa
        como provisória rotulada, aguardando sua revisão — exceto a Vitamina D 50–70 ng/mL,
        faixa definida por você.
      </p>
      <AbasBibliotecas ativa="marcadores" />
      <BibliotecaMarcadores
        marcadores={BANCO_MARCADORES.map((m) => ({
          id: m.id,
          nome: m.nome,
          sinonimos: m.sinonimos,
          grupo: m.grupo,
          unidade_padrao: m.unidade_padrao,
          situacao: m.situacao,
          referencia_texto: m.referencia_relatorio.texto,
          governante_texto: textoFaixaGovernante(m),
          governante_estado: m.faixa_governante?.estado ?? null,
          referencia_normal_estado: m.camadas.referencia_normal_estado,
          codigo_tuss: m.camadas.identidade.codigo_tuss,
          resumo: m.camadas.identidade.resumo,
        }))}
      />
    </PaginaInterna>
  );
}
