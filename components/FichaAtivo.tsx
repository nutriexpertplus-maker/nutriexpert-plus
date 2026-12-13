"use client";

import { useState } from "react";
import { AlertTriangle, BookOpenCheck, FlaskConical, Link2, ScrollText } from "lucide-react";
import { rotuloCategoria } from "@/lib/texto";
import type { Ativo } from "@/lib/ativos";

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

export default function FichaAtivo({ ativo }: { ativo: Ativo }) {
  const [aba, setAba] = useState<Aba>("geral");
  const ficha = ativo.ficha;

  return (
    <div>
      <div className="abas" role="tablist" aria-label="Seções da ficha">
        {ABAS.map(({ id, rotulo, Icone }) => (
          <button key={id} type="button" role="tab" aria-selected={aba === id} className={`aba${aba === id ? " ativa" : ""}`} onClick={() => setAba(id)}>
            <Icone size={17} aria-hidden /> {rotulo}
          </button>
        ))}
      </div>

      {aba === "geral" && (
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
              <div><dt>Dose típica</dt><dd>{ativo.dose_tipica || "Não informado"}</dd></div>
              <div><dt>Evidência</dt><dd>{ativo.evidencia || "Não informado"}</dd></div>
            </dl>
          </Bloco>
        </div>
      )}

      {aba === "protocolos" && (
        <div className="painel">
          <h2>Protocolos que mencionam este ativo</h2>
          {ativo.protocolos_mencionados.length > 0 ? (
            <>
              <p>Resumo das menções encontradas nas fichas antigas. Os protocolos oficiais vivem em um só lugar — a Biblioteca de Protocolos, que entra em uma próxima etapa — e esta lista não duplica o conteúdo deles.</p>
              <ul className="ficha-lista">
                {ativo.protocolos_mencionados.map((nome) => <li key={nome}>{nome}</li>)}
              </ul>
            </>
          ) : (
            <p className="nao-informado">Nenhum protocolo mencionado para este ativo nas fichas atuais. A Biblioteca de Protocolos entra em uma próxima etapa.</p>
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
