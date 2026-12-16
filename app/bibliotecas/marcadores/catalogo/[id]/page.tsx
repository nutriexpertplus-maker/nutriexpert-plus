import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import PaginaInterna from "@/components/PaginaInterna";
import { buscarExameCatalogo } from "@/lib/catalogo-marcadores";
import { buscarMarcador } from "@/lib/marcadores";

export default async function FichaCatalogoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const exame = buscarExameCatalogo(id);
  if (!exame) notFound();

  const ligados = exame.marcadores_analise_ids
    .map((marcadorId) => buscarMarcador(marcadorId))
    .filter((marcador) => marcador !== undefined);

  return (
    <PaginaInterna>
      <Link className="voltar" href="/bibliotecas/marcadores">
        <ArrowLeft size={17} aria-hidden /> Voltar para a Biblioteca de Marcadores
      </Link>
      <div className="ficha-cabecalho">
        <div>
          <h1>{exame.nome}</h1>
          <p className="descricao">{exame.resumo}</p>
        </div>
        <div className="ficha-selos">
          <span className="selo selo-categoria">{exame.grupo}</span>
          <span className="selo">{exame.frequencia === "rotina" ? "Rotina" : "Especializado"}</span>
          <span className="selo selo-incompleta">Faixa funcional pendente</span>
        </div>
      </div>

      <dl className="ficha-resumo">
        <div>
          <dt>Código TUSS</dt>
          <dd>{exame.codigo_tuss ?? <span className="nao-informado">Não consta no manual</span>}</dd>
        </div>
        <div>
          <dt>Referência laboratorial</dt>
          <dd>
            {exame.referencia_laboratorial ?? (
              <span className="nao-informado">A confirmar no laudo do laboratório</span>
            )}
          </dd>
        </div>
        <div>
          <dt>Faixa funcional / integrativa</dt>
          <dd>
            <span className="nao-informado">Aguardando definição clínica com fonte</span>
          </dd>
        </div>
        <div>
          <dt>Fonte no catálogo</dt>
          <dd>
            Manual de Exames Hermes Pardini 2015/2016
            {exame.paginas_manual.length > 0 &&
              `, p. ${exame.paginas_manual.join(", ")}`}
          </dd>
        </div>
      </dl>

      <p className="nota-honesta marcador-fonte">
        Resumo em síntese própria do NutriExpert, para revisão da proprietária — nenhum texto
        do manual foi copiado. Referência de 2015/2016, quando houver, deve ser confirmada
        contra o laudo atual.
      </p>

      {ligados.length > 0 && (
        <section className="ficha-secao" aria-labelledby="catalogo-ligados-titulo">
          <h3 id="catalogo-ligados-titulo">Na camada de análise</h3>
          <p className="dose-legenda">
            Este exame corresponde a marcador(es) com ficha completa na camada de análise:
          </p>
          <p>
            {ligados.map((marcador) => (
              <Link
                key={marcador.id}
                className="apresentacao-link"
                href={`/bibliotecas/marcadores/${marcador.id}`}
              >
                {marcador.nome}
              </Link>
            ))}
          </p>
        </section>
      )}

      <section className="ficha-secao painel-pendencias" aria-labelledby="catalogo-pendencias-titulo">
        <h3 id="catalogo-pendencias-titulo">Conferência pendente — decidir depois</h3>
        <ul className="ficha-lista">
          {exame.pendencias.map((pendencia) => (
            <li key={pendencia}>{pendencia}</li>
          ))}
        </ul>
      </section>
    </PaginaInterna>
  );
}
