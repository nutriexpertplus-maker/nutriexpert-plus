import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import PaginaInterna from "@/components/PaginaInterna";
import FichaAtivo from "@/components/FichaAtivo";
import {
  apresentacoesDaSubstancia,
  buscarAtivo,
  interacoesEspelhadas,
  ROTULOS_SELO,
  rotuloVia,
} from "@/lib/ativos";
import { mencoesAConferir, protocolosDoAtivo } from "@/lib/protocolos";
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

  const outrasApresentacoes = apresentacoesDaSubstancia(ativo);
  const relacionadas = ativo.relacoes
    .map((relacaoId) => buscarAtivo(relacaoId))
    .filter((a) => a !== undefined);
  const abaQuery = aba === "protocolos" || aba === "sinergia" ? `?aba=${aba}` : "";
  const protocolos = protocolosDoAtivo(ativo.id, ativo.substancia_id);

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
          <span className="selo">Apresentação {rotuloVia(ativo.via).toLowerCase()}</span>
          <span className="selo">{ativo.evidencia || "Evidência não informada"}</span>
          {ativo.selos.map((selo) => (
            <span key={selo} className="selo selo-incompleta">{ROTULOS_SELO[selo] ?? selo}</span>
          ))}
        </div>
      </div>

      {(outrasApresentacoes.length > 0 || relacionadas.length > 0) && (
        <nav className="apresentacoes" aria-label="Apresentações e formas relacionadas">
          {outrasApresentacoes.length > 0 && (
            <p>
              <strong>Mesma substância, outra apresentação:</strong>{" "}
              {outrasApresentacoes.map((outra) => (
                <Link
                  key={outra.id}
                  className="apresentacao-link"
                  href={`/bibliotecas/ativos/${outra.id}${abaQuery}`}
                >
                  {outra.nome} — {rotuloVia(outra.via).toLowerCase()}
                </Link>
              ))}
            </p>
          )}
          {relacionadas.length > 0 && (
            <p>
              <strong>Formas relacionadas</strong> (substância/sal diferente, sem fusão):{" "}
              {relacionadas.map((relacionada) => (
                <Link
                  key={relacionada.id}
                  className="apresentacao-link"
                  href={`/bibliotecas/ativos/${relacionada.id}${abaQuery}`}
                >
                  {relacionada.nome} — {rotuloVia(relacionada.via).toLowerCase()}
                </Link>
              ))}
            </p>
          )}
        </nav>
      )}

      <dl className="ficha-resumo">
        <div><dt>Dose típica ({rotuloVia(ativo.via).toLowerCase()})</dt><dd>{ativo.dose_tipica ? <span className="dose-destaque">{ativo.dose_tipica}</span> : "Não informado"}</dd></div>
        <div><dt>Evidência</dt><dd>{ativo.evidencia || "Não informado"}</dd></div>
        <div><dt>Meia-vida</dt><dd>{ativo.meia_vida || "Não informado"}</dd></div>
      </dl>
      <FichaAtivo
        ativo={ativo}
        protocolos={protocolos}
        mencoes={mencoesAConferir(ativo, protocolos)}
        espelhadas={interacoesEspelhadas(ativo)}
        abaInicial={aba === "protocolos" || aba === "sinergia" ? aba : "geral"}
      />
    </PaginaInterna>
  );
}
