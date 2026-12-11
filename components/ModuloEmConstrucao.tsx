import PaginaInterna from "@/components/PaginaInterna";

/**
 * Página honesta para os módulos que ainda serão construídos
 * nas próximas etapas. Sem dados de demonstração.
 */
export default function ModuloEmConstrucao({ titulo }: { titulo: string }) {
  return (
    <PaginaInterna>
      <h1>{titulo}</h1>
      <p className="descricao">Este módulo ainda está em construção.</p>
      <div className="aviso">
        O Módulo 1 entregou a base do sistema: login e Dashboard. O módulo{" "}
        {titulo} será construído em uma próxima etapa, com os dados reais do
        NutriExpert.
      </div>
    </PaginaInterna>
  );
}
