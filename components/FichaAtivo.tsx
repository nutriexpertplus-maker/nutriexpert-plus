"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowRight, BookOpenCheck, FlaskConical, Link2, ScrollText } from "lucide-react";
import { rotuloCategoria } from "@/lib/texto";
import type { Ativo } from "@/lib/ativos";
import type { ProtocoloDoAtivo } from "@/lib/protocolos";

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

function Lista({ itens }: { itens?: string[] }) {
  if (!itens || itens.length === 0) return <p className="nao-informado">Não informado na ficha.</p>;
  return (
    <ul className="ficha-lista">
      {itens.map((item, i) => <li key={`${item}-${i}`}>{item}</li>)}
    </ul>
  );
}

export default function FichaAtivo({
  ativo,
  protocolos,
  abaInicial = "geral",
}: {
  ativo: Ativo;
  protocolos: ProtocoloDoAtivo[];
  abaInicial?: Aba;
}) {
  const [aba, setAba] = useState<Aba>(abaInicial);
  const ficha = ativo.ficha;

  return (
    <div>
      <div className="abas" role="tablist" aria-label="Seções da ficha">
        {ABAS.map(({ id, rotulo, Icone }) => (
          <button key={id} type="button" role="tab" aria-selected={aba === id} className={`aba${aba === id ? " ativa" : ""}`} onClick={() => setAba(id)}>
            <Icone size={17} aria-hidden /> {rotulo}
            {id === "protocolos" && <span className="aba-contador">{protocolos.length}</span>}
          </button>
        ))}
      </div>

      {aba === "geral" && (
        <>
        {ficha.dose_por_indicacao && ficha.dose_por_indicacao.length > 0 && (
          <section className="ficha-secao" aria-label="Dose por indicação">
            <h3>Dose por Indicação</h3>
            <div className="dose-grade">
              {ficha.dose_por_indicacao.map((item, i) => (
                <article className="dose-card" key={`${item.indicacao}-${i}`}>
                  <h4>{item.indicacao}</h4>
                  <span className="dose-pilula">{item.dose}</span>
                  {item.frequencia && <p>Frequência: {item.frequencia}</p>}
                  {item.via && <p>Via: {item.via}</p>}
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
          <Bloco titulo="Contraindicações"><Texto valor={ficha.contraindicacoes} /></Bloco>
          <Bloco titulo="Também conhecido como"><Lista itens={ativo.apelidos} /></Bloco>
          <Bloco titulo="Classificação">
            <dl className="ativo-dados">
              <div><dt>Categoria</dt><dd>{rotuloCategoria(ativo.categoria)}</dd></div>
              <div><dt>Dose típica</dt><dd>{ativo.dose_tipica ? <span className="dose-destaque">{ativo.dose_tipica}</span> : "Não informado"}</dd></div>
              <div><dt>Evidência</dt><dd>{ativo.evidencia || "Não informado"}</dd></div>
            </dl>
          </Bloco>
        </div>
        </>
      )}

      {aba === "protocolos" && (
        <div>
          <div className="painel">
            <h2>Protocolos que contêm este ativo ({protocolos.length})</h2>
            <p>
              Clique em um protocolo para abrir a página completa dele. Lá, a seta
              de retorno traz você de volta para esta ficha, nesta aba, para
              continuar olhando este ativo e os protocolos dele.
            </p>
          </div>
          {protocolos.length > 0 ? (
            <div className="grade-ativos">
              {protocolos.map((protocolo) => (
                <article className="ativo-card" key={protocolo.id}>
                  <div className="ativo-card-topo">
                    <span className="selo selo-categoria">{protocolo.categoria}</span>
                    <span className="selo">{protocolo.forma}</span>
                  </div>
                  <h2>{protocolo.titulo}</h2>
                  <p className="ativo-descricao">{protocolo.objetivo}</p>
                  <dl className="ativo-dados">
                    <div><dt>Neste protocolo</dt><dd>{ativo.nome} — {protocolo.dose}</dd></div>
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
              <h2>Nenhum protocolo com este ativo</h2>
              <p>Este ativo ainda não aparece na composição de nenhum dos protocolos oficiais.</p>
            </div>
          )}
        </div>
      )}

      {aba === "pesquisa" && (
        <div className="painel">
          <h2>Pesquisas e referências</h2>
          <Lista itens={ficha.pesquisas} />
        </div>
      )}

      {aba === "sinergia" && (
        <div className="ficha-grade">
          <Bloco titulo="Sinergias"><Lista itens={ficha.sinergias} /></Bloco>
          <Bloco titulo="Interações"><Lista itens={ficha.interacoes} /></Bloco>
          <div className="aviso ficha-aviso">
            <AlertTriangle size={18} aria-hidden />
            <span>Esta aba trata só de combinações e interações. Protocolos ficam na Biblioteca de Protocolos, sem lista duplicada aqui.</span>
          </div>
        </div>
      )}
    </div>
  );
}
