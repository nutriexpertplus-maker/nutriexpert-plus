import Link from "next/link";
import TesteValorMarcador from "@/components/TesteValorMarcador";
import { rotuloSituacao, textoFaixaGovernante, type Marcador } from "@/lib/marcadores";
import { ROTULO_DIRECAO } from "@/lib/quartis";
import { buscarAtivo, rotuloVia } from "@/lib/ativos";
import { titulosSistemasDoMarcador } from "@/lib/matriz-sistemas";

/**
 * Ficha do marcador em camadas separadas e rotuladas: identidade,
 * referência normal dos livros (candidata até conferência),
 * integrativa (decidida × provisória governando × candidatas e
 * divergências), quartil direcional e interpretação. Nunca um
 * número único misturando os tipos de faixa.
 */
export default function FichaMarcadorCamadas({ marcador }: { marcador: Marcador }) {
  const camadas = marcador.camadas;
  const governante = marcador.faixa_governante;
  const ativosRelacionados = marcador.ativos_relacionados
    .map((ativoId) => buscarAtivo(ativoId))
    .filter((ativo) => ativo !== undefined);

  return (
    <>
      <div className="ficha-cabecalho">
        <div>
          <h1>{marcador.nome}</h1>
          {marcador.sinonimos.length > 0 && (
            <p className="descricao">Também aparece como: {marcador.sinonimos.join(", ")}</p>
          )}
        </div>
        <div className="ficha-selos">
          <span className="selo selo-categoria">{marcador.grupo}</span>
          <span className="selo">{rotuloSituacao(marcador)}</span>
          {titulosSistemasDoMarcador(marcador).map((titulo) => (
            <span className="selo" key={titulo}>Sistema funcional: {titulo}</span>
          ))}
          {governante ? (
            <span className="selo">
              {governante.estado === "decidida"
                ? `Faixa funcional definida por você: ${governante.texto_original}`
                : `Integrativa provisória governando: ${governante.texto_original}`}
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

      <section className="ficha-secao" aria-labelledby="camada-identidade">
        <h3 id="camada-identidade">Identidade</h3>
        <dl className="ficha-resumo">
          <div><dt>Unidade padrão</dt><dd>{marcador.unidade_padrao}</dd></div>
          <div><dt>Situação no banco</dt><dd>{rotuloSituacao(marcador)}</dd></div>
          {camadas.identidade.amostra && (
            <div><dt>Amostra / espécime</dt><dd>{camadas.identidade.amostra}</dd></div>
          )}
          {camadas.identidade.codigo_tuss && (
            <div><dt>Código TUSS</dt><dd>{camadas.identidade.codigo_tuss}</dd></div>
          )}
          {camadas.identidade.frequencia && (
            <div><dt>Frequência</dt><dd>{camadas.identidade.frequencia}</dd></div>
          )}
          <div>
            <dt>Referência impressa no relatório</dt>
            <dd>
              {marcador.referencia_relatorio.texto}
              <span className="referencia-nota"> (a confirmar contra o laudo)</span>
            </dd>
          </div>
        </dl>
        {camadas.identidade.resumo && <p className="descricao">{camadas.identidade.resumo}</p>}
        {camadas.identidade.componentes_ids.length > 0 && (
          <p>
            <strong>Componentes do painel:</strong>{" "}
            {camadas.identidade.componentes_ids.map((id) => (
              <Link key={id} className="apresentacao-link" href={`/bibliotecas/marcadores/${id}`}>
                {id}
              </Link>
            ))}
          </p>
        )}
        {camadas.identidade.variantes_ligadas_ids.length > 0 && (
          <p className="nota-honesta">
            Variante ligada (amostra/método a conferir, sem fusão forçada):{" "}
            {camadas.identidade.variantes_ligadas_ids.join(", ")}.
          </p>
        )}
      </section>

      <section className="ficha-secao" aria-labelledby="camada-normal">
        <h3 id="camada-normal">Referência normal dos livros</h3>
        {camadas.referencia_normal_livros.length === 0 ? (
          <p className="nota-honesta">
            Sem cobertura nos 14 livros enviados — referência normal pendente de outra fonte.
            A referência impressa no laudo do paciente continua valendo na leitura.
          </p>
        ) : (
          <>
            <p className="dose-legenda">
              Estado: {camadas.referencia_normal_estado.replaceAll("_", " ")}. Só faixa
              conferida na página é utilizável; divergência entre livros fica visível aqui,
              nunca no relatório baixado.
            </p>
            {camadas.referencia_normal_conferida && (
              <>
                <ul className="ficha-lista">
                  {camadas.referencia_normal_conferida.faixas_conferidas.map((f, i) => (
                    <li key={i}>
                      <strong>{f.fonte}</strong> — pág. PDF {f.pagina_pdf}: {f.texto_original}
                      {f.contexto && <> ({f.contexto})</>}
                      {f.utilizavel ? " — utilizável" : " — não utilizável"}
                      {f.conversao && <>; conversão: {f.conversao}</>}
                      {f.observacao && <>; {f.observacao}</>}
                    </li>
                  ))}
                </ul>
                {camadas.referencia_normal_conferida.divergencias.map((d) => (
                  <p className="nota-honesta" key={d}>{d}</p>
                ))}
                {camadas.referencia_normal_conferida.pendencia && (
                  <p className="nota-honesta">{camadas.referencia_normal_conferida.pendencia}</p>
                )}
              </>
            )}
            <ul className="ficha-lista">
              {camadas.referencia_normal_livros.map((livro, indice) => (
                <li key={`${livro.fonte_id}-${indice}`}>
                  <strong>{livro.fonte}</strong>
                  {livro.paginas_pdf.length > 0 && <> — pág. PDF {livro.paginas_pdf.slice(0, 8).join(", ")}</>}
                  {livro.faixas_candidatas.length > 0 ? (
                    <>: {livro.faixas_candidatas.map((f) => f.texto_original).join("; ")} (candidata, conferir na página)</>
                  ) : (
                    <>: presença sem faixa extraída</>
                  )}
                  {livro.faixas_candidatas.some((f) => f.conversao) && (
                    <> — unidade europeia: valor original guardado, conversão só conferida, nunca automática.</>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="ficha-secao" aria-labelledby="camada-integrativa">
        <h3 id="camada-integrativa">Referência integrativa / funcional</h3>
        {governante ? (
          <p>
            <span className="dose-destaque">{textoFaixaGovernante(marcador)}</span>
            <br />
            <span className="referencia-nota">
              {governante.estado === "decidida"
                ? "Faixa definida por você: manda acima de qualquer provisória."
                : `Governa alertas e leitura como provisória, aguardando sua revisão. ${governante.escolha_provisoria_motivo}`}
              {governante.variantes_por_sexo.length > 0 &&
                " Faixa por sexo: só governa com o sexo conhecido na leitura."}
              {(governante.variantes_contexto?.length ?? 0) > 0 &&
                " Faixa por contexto (sexo, fase do ciclo/menopausa, idade ou horário de coleta): só governa com o contexto conhecido na leitura; sem ele, vale a referência do laudo."}
            </span>
          </p>
        ) : (
          <p className="nao-informado">Aguardando definição clínica com fonte.</p>
        )}
        {camadas.integrativa.candidatas.length > 0 && (
          <ul className="ficha-lista">
            {camadas.integrativa.candidatas.map((candidata, indice) => (
              <li key={`${candidata.fonte_id}-${indice}`}>
                <strong>{candidata.fonte}:</strong> {candidata.texto_original}
                {candidata.pagina_pdf ? <> (pág. PDF {candidata.pagina_pdf})</> : null}
                {candidata.governante_provisoria
                  ? " — provisória governando com rótulo"
                  : " — candidata aguardando sua revisão"}
                {candidata.contexto && <> ({candidata.contexto})</>}
              </li>
            ))}
          </ul>
        )}
        {camadas.integrativa.divergencias.map((divergencia) => (
          <p className="nota-honesta" key={divergencia}>{divergencia}</p>
        ))}
      </section>

      {camadas.especime && (
        <section className="ficha-secao" aria-labelledby="camada-especime">
          <h3 id="camada-especime">Espécime: soro, urina ou saliva</h3>
          <p>
            <strong>Amostra indicada:</strong> {camadas.especime.amostra}.{" "}
            {camadas.especime.orientacao}
          </p>
          <p className="dose-legenda">
            Orientação de coleta/leitura em síntese própria a partir de{" "}
            {camadas.especime.fonte} (módulo {camadas.especime.modulo}, pág. PDF{" "}
            {camadas.especime.pagina_pdf}); aguardando a sua revisão. Não é
            prescrição nem diagnóstico automático.
          </p>
        </section>
      )}

      {marcador.direcao_quartil && (
        <section className="ficha-secao" aria-labelledby="camada-quartil">
          <h3 id="camada-quartil">Quartil direcional</h3>
          <p>
            {ROTULO_DIRECAO[marcador.direcao_quartil]}
            <span className="referencia-nota">
              {" "}— direção sugerida, aguardando a sua revisão; é leitura de posição,
              não faixa funcional.
            </span>
          </p>
        </section>
      )}

      {(camadas.interpretacao.texto || camadas.interpretacao.fontes.length > 0) && (
        <section className="ficha-secao" aria-labelledby="camada-interpretacao">
          <h3 id="camada-interpretacao">Interpretação e cuidados</h3>
          <ul className="ficha-lista">
            {camadas.interpretacao.fontes.map((fonte) => (
              <li key={fonte.fonte_id}>
                <strong>{fonte.fonte}:</strong> {fonte.uso}
              </li>
            ))}
          </ul>
          {camadas.interpretacao.texto && (
            <ul className="ficha-lista">
              <li><strong>O que avalia:</strong> {camadas.interpretacao.texto.o_que_avalia}</li>
              {camadas.interpretacao.texto.leitura_baixo && <li><strong>Baixo:</strong> {camadas.interpretacao.texto.leitura_baixo}</li>}
              {camadas.interpretacao.texto.leitura_alto && <li><strong>Alto:</strong> {camadas.interpretacao.texto.leitura_alto}</li>}
              {camadas.interpretacao.texto.leitura_negativo && <li><strong>Negativo:</strong> {camadas.interpretacao.texto.leitura_negativo}</li>}
              {camadas.interpretacao.texto.leitura_positivo && <li><strong>Positivo:</strong> {camadas.interpretacao.texto.leitura_positivo}</li>}
              <li><strong>Cuidados:</strong> {camadas.interpretacao.texto.cuidados_interferencias}</li>
            </ul>
          )}
          <p className="dose-legenda">
            Síntese própria aguardando a sua revisão grupo a grupo.
          </p>
        </section>
      )}


      {camadas.calixto_lima && (
        <section className="ficha-secao" aria-labelledby="camada-calixto">
          <h3 id="camada-calixto">Calixto-Lima — obra completa (só nesta ficha)</h3>
          <p className="dose-legenda">
            {camadas.calixto_lima.fonte}. {camadas.calixto_lima.regra}
          </p>
          {camadas.calixto_lima.referencia_normal.map((ref) => (
            <p key={ref.texto_original}>
              <strong>Referência normal candidata:</strong> {ref.texto_original} ({ref.localizacao}
              {ref.pagina_pdf ? `, pág. PDF ${ref.pagina_pdf}` : ", página a registrar"}) —{" "}
              {ref.utilizavel ? "utilizável" : "ainda não utilizável"}. {ref.observacao}
            </p>
          ))}
          <ul className="ficha-lista">
            {camadas.calixto_lima.padroes.map((padrao) => (
              <li key={padrao.id}>
                <strong>{padrao.titulo}</strong> ({padrao.localizacao}): {padrao.leitura}{" "}
                <em>Cuidados:</em> {padrao.cuidados}
              </li>
            ))}
          </ul>
          {camadas.calixto_lima.divergencias.map((div) => (
            <p className="nota-honesta" key={div.titulo}>
              <strong>{div.titulo}:</strong> {div.detalhe}
            </p>
          ))}
          <ul className="ficha-lista">
            {camadas.calixto_lima.anexos.map((anexo) => (
              <li key={anexo.id}><strong>{anexo.titulo}:</strong> {anexo.uso}</li>
            ))}
          </ul>
        </section>
      )}

      <TesteValorMarcador marcador={marcador} />

      {(ativosRelacionados.length > 0 || marcador.categorias_protocolos_relacionadas.length > 0) && (
        <section className="ficha-secao" aria-labelledby="marcador-relacionados-titulo">
          <h3 id="marcador-relacionados-titulo">Relacionados na biblioteca</h3>
          <p className="dose-legenda">
            Sugestões para a sua avaliação clínica — nunca prescrição automática.
          </p>
          {ativosRelacionados.length > 0 && (
            <p>
              <strong>Ativos:</strong>{" "}
              {ativosRelacionados.map((ativo) => (
                <Link key={ativo.id} className="apresentacao-link" href={`/bibliotecas/ativos/${ativo.id}`}>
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
    </>
  );
}
