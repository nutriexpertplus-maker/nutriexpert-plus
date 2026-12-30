import Link from "next/link";
import { BookOpen } from "lucide-react";
import PaginaInterna from "@/components/PaginaInterna";
import NovaAnalise from "@/components/NovaAnalise";
import DashboardResumo from "@/components/DashboardResumo";
import { ATIVOS } from "@/lib/ativos";
import { PROTOCOLOS } from "@/lib/protocolos";

export default function DashboardPage() {
  return (
    <PaginaInterna>
      <h1>Dashboard</h1>
      <p className="descricao">
        Bem-vindo ao NutriExpert — Nutrição Funcional. Seus exames, com o seu olhar
        funcional, cruzando resultado e história clínica.
      </p>

      <DashboardResumo parte="contadores" />

      <NovaAnalise />

      <DashboardResumo parte="listas" />

      <section className="painel">
        <h2>
          <BookOpen size={20} aria-hidden /> Bibliotecas
        </h2>
        <p>
          {ATIVOS.length} apresentações de ativos e {PROTOCOLOS.length} protocolos
          oficiais ligados entre si, além do banco de marcadores com a camada de
          catálogo. Do ativo você abre o protocolo e volta pela seta de retorno.
        </p>
        <Link className="link-acao" href="/bibliotecas">
          Abrir Ativos
        </Link>
        {" · "}
        <Link className="link-acao" href="/bibliotecas/protocolos">
          Abrir Protocolos
        </Link>
        {" · "}
        <Link className="link-acao" href="/bibliotecas/marcadores">
          Abrir Marcadores
        </Link>
      </section>
    </PaginaInterna>
  );
}
