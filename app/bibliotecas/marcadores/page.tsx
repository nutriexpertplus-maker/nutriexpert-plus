import PaginaInterna from "@/components/PaginaInterna";
import AbasBibliotecas from "@/components/AbasBibliotecas";
import BibliotecaMarcadores from "@/components/BibliotecaMarcadores";
import { MARCADORES } from "@/lib/marcadores";
import { CATALOGO } from "@/lib/catalogo-marcadores";

export default function MarcadoresPage() {
  return (
    <PaginaInterna>
      <h1>Biblioteca de Marcadores</h1>
      <p className="descricao">
        Banco de exames laboratoriais do NutriExpert em duas camadas: {MARCADORES.length}{" "}
        marcadores de análise com ficha completa e {CATALOGO.length} exames no catálogo do
        manual, cada um com um pequeno resumo do que avalia. A faixa funcional entra como
        decisão clínica registrada com fonte — hoje só a Vitamina D está definida
        (50–70 ng/mL); as demais aguardam definição, sem faixa inventada.
      </p>
      <AbasBibliotecas ativa="marcadores" />
      <BibliotecaMarcadores
        catalogo={CATALOGO}
        marcadores={MARCADORES.map((m) => ({
          id: m.id,
          nome: m.nome,
          sinonimos: m.sinonimos,
          grupo: m.grupo,
          unidade_padrao: m.unidade_padrao,
          referencia_relatorio: m.referencia_relatorio,
          faixa_funcional: m.faixa_funcional,
        }))}
      />
    </PaginaInterna>
  );
}
