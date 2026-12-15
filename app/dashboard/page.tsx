import Link from "next/link";
import { BookOpen, CalendarCheck2, Clock3, FileSearch, Users } from "lucide-react";
import PaginaInterna from "@/components/PaginaInterna";
import NovaAnalise from "@/components/NovaAnalise";
import { ATIVOS } from "@/lib/ativos";
import { PROTOCOLOS } from "@/lib/protocolos";

const CARTOES = [
  { rotulo: "Total de Pacientes", Icone: Users },
  { rotulo: "Total de Exames", Icone: FileSearch },
  { rotulo: "Exames Pendentes", Icone: Clock3 },
  { rotulo: "Concluídos este Mês", Icone: CalendarCheck2 },
];

export default function DashboardPage() {
  return (
    <PaginaInterna>
      <h1>Dashboard</h1>
      <p className="descricao">Bem-vindo ao NutriExpert — Nutrição Funcional. Seus exames, com o seu olhar funcional.</p>

      <input className="busca" type="search" placeholder="Buscar paciente, exame ou protocolo..." aria-label="Buscar paciente, exame ou protocolo" />

      <div className="cartoes">
        {CARTOES.map(({ rotulo, Icone }) => (
          <div className="cartao" key={rotulo}>
            <div className="cartao-topo"><span className="rotulo">{rotulo}</span><Icone size={20} aria-hidden /></div>
            <div className="numero">0</div>
          </div>
        ))}
      </div>

      <NovaAnalise />

      <div className="grade-dois">
        <section className="painel">
          <h2>Seus pacientes</h2>
          <p>Nenhum paciente cadastrado ainda. O módulo Pacientes entra em uma próxima etapa, com cadastro de verdade no banco de dados.</p>
          <Link className="link-acao" href="/pacientes">Ver módulo Pacientes</Link>
        </section>
        <section className="painel">
          <h2><BookOpen size={20} aria-hidden /> Biblioteca de Ativos</h2>
          <p>{ATIVOS.length} ativos na base fundida e auditada e {PROTOCOLOS.length} protocolos orais oficiais, ligados entre si: do ativo você abre o protocolo e volta pela seta de retorno.</p>
          <Link className="link-acao" href="/bibliotecas">Abrir Ativos</Link>{" · "}
          <Link className="link-acao" href="/bibliotecas/protocolos">Abrir Protocolos</Link>
        </section>
      </div>

      <div className="aviso">
        Os números acima começam em zero porque ainda não há pacientes nem exames cadastrados — sem dados de demonstração.
      </div>
    </PaginaInterna>
  );
}
