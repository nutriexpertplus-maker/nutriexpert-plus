import PaginaInterna from "@/components/PaginaInterna";
import BibliotecaAtivos from "@/components/BibliotecaAtivos";
import AbasBibliotecas from "@/components/AbasBibliotecas";
import { ATIVOS } from "@/lib/ativos";

export default function BibliotecasPage() {
  return (
    <PaginaInterna>
      <h1>Biblioteca de Ativos</h1>
      <p className="descricao">
        {new Set(ATIVOS.map((a) => a.substancia_id)).size} substâncias e {ATIVOS.length} apresentações
        (oral, injetável e tópica) na base auditada do NutriExpert. Busque por nome ou apelido e abra a ficha completa.
      </p>
      <AbasBibliotecas ativa="ativos" />
      <BibliotecaAtivos
        ativos={ATIVOS.map((a) => ({
          id: a.id, nome: a.nome, apelidos: a.apelidos, via: a.via,
          categoria: a.categoria, dose_tipica: a.dose_tipica,
          evidencia: a.evidencia, meia_vida: a.meia_vida,
          completude: a.completude, descricao_curta: a.ficha.descricao_curta,
          selos: a.selos, componentes: a.componentes,
        }))}
      />
    </PaginaInterna>
  );
}
