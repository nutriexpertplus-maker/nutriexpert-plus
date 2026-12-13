import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import PaginaInterna from "@/components/PaginaInterna";
import FichaAtivo from "@/components/FichaAtivo";
import { buscarAtivo } from "@/lib/ativos";
import { protocolosDoAtivo } from "@/lib/protocolos";
import { rotuloCategoria } from "@/lib/texto";

export default async function FichaAtivoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ aba?: string }>;
}) {
  const { id } = await params;
  const { aba } = await searchParams;
  const ativo = buscarAtivo(id);
  if (!ativo) notFound();

  return (
    <PaginaInterna>
      <Link className="voltar" href="/bibliotecas"><ArrowLeft size={17} aria-hidden /> Voltar para a Biblioteca de Ativos</Link>
      <div className="ficha-cabecalho">
        <div>
          <h1>{ativo.nome}</h1>
          {ativo.ficha.descricao_curta && <p className="descricao">{ativo.ficha.descricao_curta}</p>}
        </div>
        <div className="ficha-selos">
          <span className="selo selo-categoria">{rotuloCategoria(ativo.categoria)}</span>
          <span className="selo">{ativo.evidencia || "Evidência não informada"}</span>
          {ativo.completude !== "completa" && <span className="selo selo-incompleta">Ficha incompleta — em complementação</span>}
        </div>
      </div>
      <dl className="ficha-resumo">
        <div><dt>Dose típica</dt><dd>{ativo.dose_tipica ? <span className="dose-destaque">{ativo.dose_tipica}</span> : "Não informado"}</dd></div>
        <div><dt>Evidência</dt><dd>{ativo.evidencia || "Não informado"}</dd></div>
        <div><dt>Meia-vida</dt><dd>{ativo.meia_vida || "Não informado"}</dd></div>
      </dl>
      <FichaAtivo
        ativo={ativo}
        protocolos={protocolosDoAtivo(ativo.id)}
        abaInicial={aba === "protocolos" ? "protocolos" : "geral"}
      />
    </PaginaInterna>
  );
}
