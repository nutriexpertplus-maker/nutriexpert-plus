"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, BookOpenCheck, FlaskConical, Link2, ScrollText } from "lucide-react";
import { rotuloCategoria, rotuloVia } from "@/lib/texto";
import type { Ativo, Interacao, InteracaoEspelhada } from "@/lib/ativos";
import {
  ROTULO_CATEGORIA_PROTOCOLO,
  type CategoriaProtocolo,
  type MencaoClassificada,
  type ProtocoloDoAtivo,
} from "@/lib/protocolos";

const ABAS = [
  { id: "geral", rotulo: "Visão Geral", Icone: BookOpenCheck },
  { id: "protocolos", rotulo: "Protocolos", Icone: ScrollText },
  { id: "pesquisa", rotulo: "Pesquisa", Icone: FlaskConical },
  { id: "sinergia", rotulo: "Sinergia", Icone: Link2 },
] as const;

type Aba = (typeof ABAS)[number]["id"];

function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="ficha-bloco">
      <h3>{titulo}</h3>
      {children}
    </section>
  );
}

function Texto({ valor }: { valor?: string }) {
  return valor ? <p>{valor}</p> : <p className="nao-informado">Não informado na ficha.</p>;
}

type ItemLista = string | { titulo?: string; ano?: string };

/** A base fundida mistura texto solto e listas; normaliza sem alterar dados. */
function Lista({ itens }: { itens?: string | ItemLista[] }) {
  const lista: ItemLista[] = !itens ? [] : typeof itens === "string" ? [itens] : itens;
  if (lista.length === 0) return <p className="nao-informado">Não informado na ficha.</p>;
  return (
    <ul className="ficha-lista">
      {lista.map((item, i) => {
        const texto = typeof item === "string" ? item : `${item.titulo ?? ""}${item.ano ? ` — ${item.ano}` : ""}`;
        return <li key={`${texto}-${i}`}>{texto}</li>;
      })}
    </ul>
  );
}

function ListaInteracoes({ itens }: { itens?: string | Interacao[] }) {
  const lista: Interacao[] = !itens ? [] : typeof itens === "string" ? [itens] : itens;
  if (lista.length === 0) return null;
  return (
    <ul className="interacoes-lista">
      {lista.map((item, i) => {
        if (typeof item === "string") return <li key={i}><p>{item}</p></li>;
        if ("parceiro" in item) {
          const atencao = item.tipo === "competicao_cuidado";
          return (
            <li key={`${item.parceiro}-${i}`} className={atencao ? "interacao-atencao" : undefined}>
              <p className="interacao-topo">
                {item.parceiro_id ? (
                  <Link className="interacao-parceiro" href={`/bibliotecas/ativos/${item.parceiro_id}`}>
                    {item.parceiro}
                  </Link>
                ) : (
                  <strong>{item.parceiro}</strong>
                )}
                <span className={`selo${atencao ? " selo-incompleta" : ""}`}>
                  {atencao ? "Atenção — competição/cuidado" : "Sinergia"}
                </span>
              </p>
              <p>{item.texto}</p>
            </li>
          );
        }
        return (
          <li key={i}>
            {item.ativo && <p className="interacao-topo"><strong>{item.ativo}</strong></p>}
            {item.descricao && <p>{item.descricao}</p>}
          </li>
        );
      })}
    </ul>
  );
}

function ListaEspelhadas({ itens }: { itens: InteracaoEspelhada[] }) {
  return (
    <ul className="interacoes-lista">
      {itens.map((item, i) => {
        const atencao = item.tipo === "competicao_cuidado";
        return (
          <li key={`${item.origem_id}-${i}`} className={atencao ? "interacao-atencao" : undefined}>
            <p className="interacao-topo">
              <Link
                className="interacao-parceiro"
                href={`/bibliotecas/ativos/${item.origem_id}?aba=sinergia`}
              >
                {item.origem_nome}
              </Link>
              {item.tipo && (
                <span className={`selo${atencao ? " selo-incompleta" : ""}`}>
                  {atencao ? "Atenção — competição/cuidado" : "Sinergia"}
                </span>
              )}
            </p>
            <p>{item.texto}</p>
          </li>
        );
      })}
    </ul>
  );
}

export default function FichaAtivo({
  ativo,
  protocolos,
  mencoes = [],
  espelhadas = [],
  abaInicial = "geral",
}: {
  ativo: Ativo;
  protocolos: ProtocoloDoAtivo[];
  mencoes?: MencaoClassificada[];
  espelhadas?: InteracaoEspelhada[];
  abaInicial?: Aba;
}) {
  const [aba, setAba] = useState<Aba>(abaInicial);
  const ficha = ativo.ficha;
  const totalProtocolos = protocolos.length + mencoes.length;
  const rotuloMencao = ativo.via === "peptideo" ? "peptídeo" : "injetável";
  const protocolosPorCategoria = (categoria: CategoriaProtocolo) =>
    protocolos.filter((protocolo) => protocolo.categoria_protocolo === categoria);
  const gruposLigados: { categoria: CategoriaProtocolo; titulo: string; itens: ProtocoloDoAtivo[] }[] = [
    ...(ativo.via === "injetavel"
      ? [{ categoria: "injetavel" as const, titulo: "Protocolos injetáveis completos que contêm esta apresentação", itens: protocolosPorCategoria("injetavel") }]
      : []),
    { categoria: "oral" as const, titulo: "Protocolos orais que contêm esta substância", itens: protocolosPorCategoria("oral") },
    ...(ativo.via !== "injetavel" && protocolosPorCategoria("injetavel").length > 0
      ? [{ categoria: "injetavel" as const, titulo: "Protocolos injetáveis completos que contêm esta apresentação", itens: protocolosPorCategoria("injetavel") }]
      : []),
  ];

  return (
    <div>
      <div className="abas" role="tablist" aria-label="Seções da ficha">
        {ABAS.map(({ id, rotulo, Icone }) => (
          <button key={id} type="button" role="tab" aria-selected={aba === id} className={`aba${aba === id ? " ativa" : ""}`} onClick={() => setAba(id)}>
            <Icone size={17} aria-hidden /> {rotulo}
            {id === "protocolos" && <span className="aba-contador">{totalProtocolos}</span>}
          </button>
        ))}
      </div>

      {aba === "geral" && (
        <>
        {ficha.dose_por_indicacao && ficha.dose_por_indicacao.length > 0 && (
          <section className="ficha-secao" aria-label="Dose por indicação">
            <h3>Dose por Indicação</h3>
            <p className="dose-legenda">
              Mesma substância, dose conforme o uso — doses das fichas e dos
              protocolos da proprietária, com a origem em cada card.
            </p>
            <div className="dose-grade">
              {ficha.dose_por_indicacao.map((item, i) => (
                <article className="dose-card" key={`${item.indicacao}-${i}`}>
                  <h4>{item.indicacao}</h4>
                  <span className="dose-pilula">{item.dose}</span>
                  {item.revisao && (
                    <span className="dose-revisao">Conferência pendente</span>
                  )}
                  {item.frequencia && <p>Frequência: {item.frequencia}</p>}
                  {item.via && <p>Via: {item.via}{item.via_observacao ? ` (${item.via_observacao})` : ""}</p>}
                  {item.observacao && <p>{item.observacao}</p>}
                  {item.origem && <p className="dose-origem">Origem: {item.origem}</p>}
                </article>
              ))}
            </div>
          </section>
        )}
        {ficha.tabela_titulacao && ficha.tabela_titulacao.length > 0 && (
          <section className="ficha-secao" aria-label="Tabela de titulação">
            <h3>Tabela de Titulação</h3>
            <p className="dose-legenda">
              Escalada de dose conforme a ficha da proprietária, etapa a etapa.
            </p>
            <div className="dose-grade">
              {ficha.tabela_titulacao.map((etapa, i) => (
                <article className="dose-card" key={`${etapa.dose}-${i}`}>
                  <h4>Etapa {i + 1}</h4>
                  <span className="dose-pilula">{etapa.dose}</span>
                  {etapa.periodo && <p>{etapa.periodo}</p>}
                </article>
              ))}
            </div>
          </section>
        )}
        {ficha.linha_tempo_resultados && ficha.linha_tempo_resultados.length > 0 && (
          <section className="ficha-secao" aria-label="Linha do tempo de resultados">
            <h3>Linha do Tempo de Resultados</h3>
            <ol className="linha-tempo">
              {ficha.linha_tempo_resultados.map((item, i) => (
                <li key={`${item.periodo}-${i}`}>
                  <span className="linha-tempo-periodo">{item.periodo}</span>
                  <p>{item.descricao}</p>
                </li>
              ))}
            </ol>
          </section>
        )}
        <div className="ficha-grade">
          <Bloco titulo="O que é"><Texto valor={ficha.o_que_e} /></Bloco>
          <Bloco titulo="Benefícios"><Lista itens={ficha.beneficios} /></Bloco>
          <Bloco titulo="Mecanismo de ação"><Texto valor={ficha.mecanismo} /></Bloco>
          <Bloco titulo="Meia-vida"><Texto valor={ativo.meia_vida} /></Bloco>
          <Bloco titulo="Observações"><Texto valor={ficha.observacoes} /></Bloco>
          {ficha.contraindicacoes && (
            <Bloco titulo="Contraindicações"><Texto valor={ficha.contraindicacoes} /></Bloco>
          )}
          {ativo.componentes.length > 0 && (
            <Bloco titulo="Componentes (ativo composto)"><Lista itens={ativo.componentes} /></Bloco>
          )}
          <Bloco titulo="Também conhecido como"><Lista itens={ativo.apelidos} /></Bloco>
          <Bloco titulo="Classificação">
            <dl className="ativo-dados">
              <div><dt>{ativo.via === "peptideo" ? "Área / objetivo" : "Categoria"}</dt><dd>{rotuloCategoria(ativo.categoria)}</dd></div>
              <div><dt>Dose típica</dt><dd>{ativo.dose_tipica ? <span className="dose-destaque">{ativo.dose_tipica}</span> : "Não informado"}</dd></div>
              <div><dt>Evidência</dt><dd>{ativo.evidencia || "Não informado"}</dd></div>
              <div><dt>Apresentação</dt><dd>{rotuloVia(ativo.via)}</dd></div>
              {ficha.classificacao && <div><dt>Classificação</dt><dd>{ficha.classificacao}</dd></div>}
              {ficha.reconstituicao && <div><dt>Reconstituição</dt><dd>{ficha.reconstituicao}</dd></div>}
            </dl>
          </Bloco>
          {ficha.pendencias && ficha.pendencias.length > 0 && (
            <Bloco titulo="Conferência pendente — decidir depois">
              <p className="dose-legenda">
                As fichas desta substância divergem nestes pontos. Nenhuma
                versão foi escolhida na mesclagem; a ficha exibe o valor de
                hoje até a proprietária decidir.
              </p>
              <Lista itens={ficha.pendencias} />
            </Bloco>
          )}
          {ficha.notas_importacao && ficha.notas_importacao.length > 0 && (
            <Bloco titulo="Notas de importação e revisão"><Lista itens={ficha.notas_importacao} /></Bloco>
          )}
        </div>
        </>
      )}

      {aba === "protocolos" && (
        <div>
          {gruposLigados.map((grupo) => (
            <div key={grupo.categoria}>
              <div className="painel">
                <h2>{grupo.titulo} ({grupo.itens.length})</h2>
                <p>
                  Clique em um protocolo para abrir a página completa dele. Lá, a seta
                  de retorno traz você de volta para esta ficha, nesta aba, para
                  continuar olhando este ativo e os protocolos dele.
                </p>
              </div>
              {grupo.itens.length > 0 ? (
                <div className="grade-ativos">
                  {grupo.itens.map((protocolo) => (
                    <article className="ativo-card" key={protocolo.id}>
                      <div className="ativo-card-topo">
                        <span className="selo selo-categoria">{protocolo.categoria}</span>
                        <span className="selo">{protocolo.forma}</span>
                        <span className="selo">
                          Protocolo {ROTULO_CATEGORIA_PROTOCOLO[protocolo.categoria_protocolo].toLowerCase()}
                        </span>
                      </div>
                      <h2>{protocolo.titulo}</h2>
                      <p className="ativo-descricao">{protocolo.objetivo}</p>
                      <dl className="ativo-dados">
                        <div>
                          <dt>Neste protocolo</dt>
                          <dd>
                            {ativo.nome} — {protocolo.dose}
                            {protocolo.via ? ` · Via: ${protocolo.via}` : ""}
                            {protocolo.frequencia ? ` · Frequência: ${protocolo.frequencia}` : ""}
                          </dd>
                        </div>
                        {protocolo.duracao && (
                          <div><dt>Duração</dt><dd>{protocolo.duracao}</dd></div>
                        )}
                      </dl>
                      <Link
                        className="link-acao"
                        href={`/bibliotecas/protocolos/${protocolo.id}?voltar=${ativo.id}`}
                      >
                        Ver protocolo completo <ArrowRight size={16} aria-hidden />
                      </Link>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="estado-vazio">
                  <ScrollText size={34} aria-hidden />
                  <h2>
                    Nenhum protocolo {grupo.categoria === "oral" ? "oral" : "injetável"} ligado a{" "}
                    {grupo.categoria === "oral" ? "esta substância" : "esta apresentação"}
                  </h2>
                  <p>
                    {grupo.categoria === "oral"
                      ? "Esta substância ainda não aparece na composição de nenhum dos protocolos orais oficiais."
                      : "Esta apresentação ainda não aparece ligada na composição de nenhum protocolo injetável completo; menções a conferir, se houver, ficam abaixo."}
                  </p>
                </div>
              )}
            </div>
          ))}

          {(ativo.via === "injetavel" || ativo.via === "peptideo") && (
            <>
              <div className="painel painel-mencoes">
                <h2>
                  {ativo.via === "injetavel"
                    ? `Menções a conferir (${mencoes.length})`
                    : `Protocolos de ${rotuloMencao} mencionados na ficha (${mencoes.length})`}
                </h2>
                <p>
                  {ativo.via === "injetavel" ? (
                    <>
                      Menções da ficha que já viraram protocolo completo ligado a esta
                      apresentação não duplicam aqui: elas estão nos cards acima. O que
                      restou é para conferir — ou o protocolo completo existe, mas esta
                      apresentação não consta na composição oficial dele (menção herdada
                      ou casamento ainda pendente), ou não há protocolo injetável com
                      esse título no documento recebido.
                    </>
                  ) : (
                    <>
                      São menções vindas da ficha do {rotuloMencao} (título, objetivo e
                      duração). O protocolo completo ainda não foi importado para a
                      Biblioteca de Protocolos, por isso estas menções ainda não têm
                      página própria nem link.
                    </>
                  )}
                </p>
              </div>
              {mencoes.length > 0 ? (
                <div className="grade-ativos">
                  {mencoes.map((mencao, i) => (
                    <article className="ativo-card" key={`${mencao.titulo}-${i}`}>
                      <div className="ativo-card-topo">
                        <span className="selo">Protocolo de {rotuloMencao} mencionado</span>
                        <span className="selo selo-incompleta">
                          {mencao.situacao === "fora_da_composicao"
                            ? "Não consta na composição oficial — conferir"
                            : ativo.via === "injetavel"
                              ? "Sem protocolo injetável correspondente"
                              : "Composição ainda não importada"}
                        </span>
                      </div>
                      <h2>{mencao.titulo}</h2>
                      <p className="ativo-descricao">{mencao.objetivo}</p>
                      <dl className="ativo-dados">
                        <div><dt>{ativo.via === "peptideo" ? "Duração" : "Frequência de uso"}</dt><dd>{mencao.frequencia_uso}</dd></div>
                      </dl>
                      {mencao.protocolo_id && (
                        <Link
                          className="link-acao"
                          href={`/bibliotecas/protocolos/${mencao.protocolo_id}?voltar=${ativo.id}`}
                        >
                          Abrir protocolo mencionado <ArrowRight size={16} aria-hidden />
                        </Link>
                      )}
                    </article>
                  ))}
                </div>
              ) : (
                <div className="estado-vazio">
                  <ScrollText size={34} aria-hidden />
                  <h2>Nenhuma menção a conferir</h2>
                  <p>
                    {ativo.via === "injetavel"
                      ? "Todas as menções desta ficha já viraram protocolo completo ligado acima, ou a ficha não menciona nenhum protocolo."
                      : `A ficha deste ${rotuloMencao} não menciona nenhum protocolo.`}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {aba === "pesquisa" && (
        <div className="painel">
          <h2>Pesquisas e referências</h2>
          {ficha.pesquisas && ficha.pesquisas.length > 0 ? (
            <Lista itens={ficha.pesquisas} />
          ) : (
            <p className="nao-informado">{ficha.referencias_status ?? "Referências ainda não cadastradas nesta ficha."}</p>
          )}
        </div>
      )}

      {aba === "sinergia" && (
        <>
        <div className="sinergia-cabecalho">
          <h2>Sinergia</h2>
          <p className="sinergia-legenda">
            A combinação tem efeito maior do que cada ativo sozinho, seja por melhor absorção, por um ser cofator do outro ou por atuarem em vias complementares.
          </p>
        </div>
        <div className="ficha-grade">
          <Bloco titulo="Sinergias">
            {ficha.sinergias && ficha.sinergias.length > 0 ? (
              <Lista itens={ficha.sinergias} />
            ) : (
              <p className="nao-informado">Nenhuma sinergia documentada na ficha.</p>
            )}
          </Bloco>
          <Bloco titulo={`Interações conhecidas${Array.isArray(ficha.interacoes) && ficha.interacoes.length > 0 ? ` (${ficha.interacoes.length})` : ""}`}>
            {ficha.interacoes && ficha.interacoes.length > 0 ? (
              <ListaInteracoes itens={ficha.interacoes} />
            ) : (
              <p className="nao-informado">{ficha.interacoes_status ?? "Nenhuma interação documentada na ficha."}</p>
            )}
          </Bloco>
          {espelhadas.length > 0 && (
            <Bloco titulo={`Também listado em (${espelhadas.length})`}>
              <p className="nao-informado">
                Outras fichas registram interação com este ativo. O texto é o da
                ficha de origem, sem duplicar o que já aparece acima.
              </p>
              <ListaEspelhadas itens={espelhadas} />
            </Bloco>
          )}
          <div className="aviso ficha-aviso">
            <AlertTriangle size={18} aria-hidden />
            <span>Esta aba trata só de combinações e interações. Protocolos ficam na Biblioteca de Protocolos, sem lista duplicada aqui.</span>
          </div>
        </div>
        </>
      )}
    </div>
  );
}
