import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import PaginaInterna from "@/components/PaginaInterna";
import TesteValorMarcador from "@/components/TesteValorMarcador";
import { buscarMarcador } from "@/lib/marcadores";
import { ROTULO_DIRECAO } from "@/lib/quartis";
import { buscarAtivo, rotuloVia } from "@/lib/ativos";

export default async function FichaMarcadorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const marcador = buscarMarcador(id);
  if (!marcador) notFound();

  const ativosRelacionados = marcador.ativos_relacionados
    .map((ativoId) => buscarAtivo(ativoId))
    .filter((ativo) => ativo !== undefined);

  return (
    <PaginaInterna>
      <Link className="voltar" href="/bibliotecas/marcadores">
        <ArrowLeft size={17} aria-hidden /> Voltar para a Biblioteca de Marcadores
      </Link>
      <div className="ficha-cabecalho">
        <div>
          <h1>{marcador.nome}</h1>
          {marcador.sinonimos.length > 0 && (
            <p className="descricao">Também aparece como: {marcador.sinonimos.join(", ")}</p>
          )}
        </div>
        <div className="ficha-selos">
          <span className="selo selo-categoria">{marcador.grupo}</span>
          {marcador.faixa_funcional ? (
            <span className="selo">
              Faixa funcional {marcador.faixa_funcional.min}–{marcador.faixa_funcional.max}{" "}
              {marcador.faixa_funcional.unidade}
            </span>
          ) : (
            <span className="selo selo-incompleta">Faixa funcional pendente</span>
          )}
          {marcador.direcao_quartil && marcador.direcao_quartil !== "nao_usar" && (
            <span className="selo">
              Quartil: {ROTULO_DIRECAO[marcador.direcao_quartil]} (sugestão, revisar)
            </span>
          )}
        </div>
      </div>

      <dl className="ficha-resumo">
        <div><dt>Unidade padrão</dt><dd>{marcador.unidade_padrao}</dd></div>
        <div>
          <dt>Referência impressa no relatório</dt>
          <dd>
            {marcador.referencia_relatorio.texto}
            <span className="referencia-nota"> (a confirmar contra o laudo)</span>
          </dd>
        </div>
        <div>
          <dt>Faixa laboratorial</dt>
          <dd>
            {marcador.faixa_laboratorial ? (
              <>
                {marcador.faixa_laboratorial.min}–{marcador.faixa_laboratorial.max}{" "}
                {marcador.faixa_laboratorial.unidade}
              </>
            ) : (
              <span className="nao-informado">A confirmar no laudo do laboratório</span>
            )}
          </dd>
        </div>
        <div>
          <dt>Faixa funcional / integrativa</dt>
          <dd>
            {marcador.faixa_funcional ? (
              <span className="dose-destaque">
                {marcador.faixa_funcional.min}–{marcador.faixa_funcional.max}{" "}
                {marcador.faixa_funcional.unidade}
              </span>
            ) : (
              <span className="nao-informado">
                Aguardando definição clínica com fonte
              </span>
            )}
          </dd>
        </div>
        {marcador.direcao_quartil && (
          <div>
            <dt>Direção do quartil (sugestão)</dt>
            <dd>
              {ROTULO_DIRECAO[marcador.direcao_quartil]}
              <span className="referencia-nota">
                {" "}— direção sugerida, aguardando a sua revisão; é leitura de
                posição, não faixa funcional.
              </span>
            </dd>
          </div>
        )}
      </dl>

      {marcador.faixa_funcional && (
        <p className="nota-honesta marcador-fonte">
          Fonte da faixa funcional: {marcador.faixa_funcional.fonte}
          {marcador.faixa_laboratorial && (
            <> Fonte da faixa laboratorial: {marcador.faixa_laboratorial.fonte}</>
          )}
        </p>
      )}
      <p className="nota-honesta marcador-fonte">{marcador.referencia_relatorio.origem}</p>
      {marcador.capitulo_livro_vol1 && (
        <p className="nota-honesta marcador-fonte">
          Capítulo relacionado no livro de referência (vol. 1): {marcador.capitulo_livro_vol1}.
        </p>
      )}

      <TesteValorMarcador marcador={marcador} />

      {(ativosRelacionados.length > 0 ||
        marcador.categorias_protocolos_relacionadas.length > 0) && (
        <section className="ficha-secao" aria-labelledby="marcador-relacionados-titulo">
          <h3 id="marcador-relacionados-titulo">Relacionados na biblioteca</h3>
          <p className="dose-legenda">
            Sugestões para a sua avaliação clínica — nunca prescrição automática.
          </p>
          {ativosRelacionados.length > 0 && (
            <p>
              <strong>Ativos:</strong>{" "}
              {ativosRelacionados.map((ativo) => (
                <Link
                  key={ativo.id}
                  className="apresentacao-link"
                  href={`/bibliotecas/ativos/${ativo.id}`}
                >
                  {ativo.nome} — {rotuloVia(ativo.via).toLowerCase()}
                </Link>
              ))}
            </p>
          )}
          {marcador.categorias_protocolos_relacionadas.length > 0 && (
            <p>
              <strong>Categorias de protocolos:</strong>{" "}
              {marcador.categorias_protocolos_relacionadas.map((categoria) => (
                <Link
                  key={categoria}
                  className="apresentacao-link"
                  href={`/bibliotecas/protocolos?tema=${encodeURIComponent(categoria)}`}
                >
                  {categoria}
                </Link>
              ))}
            </p>
          )}
        </section>
      )}

      {marcador.pendencias.length > 0 && (
        <section className="ficha-secao painel-pendencias" aria-labelledby="marcador-pendencias-titulo">
          <h3 id="marcador-pendencias-titulo">Conferência pendente — decidir depois</h3>
          <ul className="ficha-lista">
            {marcador.pendencias.map((pendencia) => (
              <li key={pendencia}>{pendencia}</li>
            ))}
          </ul>
        </section>
      )}
    </PaginaInterna>
  );
}
