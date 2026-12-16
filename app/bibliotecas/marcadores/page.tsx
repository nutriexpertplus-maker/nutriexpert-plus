import PaginaInterna from "@/components/PaginaInterna";
import AbasBibliotecas from "@/components/AbasBibliotecas";
import BibliotecaMarcadores from "@/components/BibliotecaMarcadores";
import { MARCADORES } from "@/lib/marcadores";

export default function MarcadoresPage() {
  return (
    <PaginaInterna>
      <h1>Biblioteca de Marcadores</h1>
      <p className="descricao">
        Banco de exames laboratoriais do NutriExpert: {MARCADORES.length} marcadores com
        grupo, sinônimos de laboratório, unidade e referência. A faixa funcional entra
        como decisão clínica registrada com fonte — hoje só a Vitamina D está definida
        (50–70 ng/mL); as demais aguardam definição, sem faixa inventada.
      </p>
      <AbasBibliotecas ativa="marcadores" />
      <BibliotecaMarcadores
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
