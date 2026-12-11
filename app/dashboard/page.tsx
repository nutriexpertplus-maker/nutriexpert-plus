import PaginaInterna from "@/components/PaginaInterna";

const CARTOES = [
  "Total de Pacientes",
  "Total de Exames",
  "Exames Pendentes",
  "Concluídos este Mês",
];

export default function DashboardPage() {
  return (
    <PaginaInterna>
      <h1>Dashboard</h1>
      <p className="descricao">
        Bem-vindo ao NutriExpert — Nutrição Funcional.
      </p>

      <input
        className="busca"
        type="search"
        placeholder="Buscar paciente, exame ou protocolo..."
        aria-label="Buscar paciente, exame ou protocolo"
      />

      <div className="cartoes">
        {CARTOES.map((rotulo) => (
          <div className="cartao" key={rotulo}>
            <div className="rotulo">{rotulo}</div>
            <div className="numero">0</div>
          </div>
        ))}
      </div>

      <div className="aviso">
        Esta é a base do sistema (Módulo 1): login funcionando e área interna
        protegida. Os números acima começam em zero porque ainda não há dados
        cadastrados — Pacientes, Bibliotecas, Estoque e os demais módulos
        serão construídos nas próximas etapas, sem dados de demonstração.
      </div>
    </PaginaInterna>
  );
}
