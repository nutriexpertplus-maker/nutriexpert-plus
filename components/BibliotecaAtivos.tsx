"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Clock3, Pill, Search } from "lucide-react";
import { normalizar, rotuloCategoria, ROTULOS_SELO, rotuloVia } from "@/lib/texto";
export type AtivoResumo = {
  id: string; nome: string; apelidos: string[]; via: string; categoria: string;
  dose_tipica: string; evidencia: string; meia_vida: string; completude: string;
  descricao_curta?: string; selos: string[]; componentes: string[];
};

const ABAS = [
  { id: "oral", rotulo: "Suplementação Oral" },
  { id: "injetavel", rotulo: "Injetáveis" },
  { id: "peptideo", rotulo: "Peptídeos" },
  { id: "topico", rotulo: "Uso Tópico" },
] as const;

type Aba = (typeof ABAS)[number]["id"];

function resumoMeiaVida(texto: string): string {
  if (!texto) return "Não informado";
  return texto.length > 90 ? `${texto.slice(0, 90).trim()}…` : texto;
}

export default function BibliotecaAtivos({ ativos }: { ativos: AtivoResumo[] }) {
  const [aba, setAba] = useState<Aba>("oral");
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [evidencia, setEvidencia] = useState("");

  const daAba = useMemo(() => ativos.filter((a) => a.via === aba), [ativos, aba]);
  const categorias = useMemo(
    () => [...new Set(daAba.map((a) => rotuloCategoria(a.categoria)))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [daAba],
  );
  const evidencias = useMemo(
    () => [...new Set(daAba.map((a) => a.evidencia))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [daAba],
  );

  const resultados = useMemo(() => {
    const termo = normalizar(busca);
    const filtrados = daAba.filter((a) => {
      if (categoria && rotuloCategoria(a.categoria) !== categoria) return false;
      if (evidencia && a.evidencia !== evidencia) return false;
      if (!termo) return true;
      const campos = [a.nome, ...a.apelidos, ...a.componentes, a.categoria, rotuloCategoria(a.categoria)];
      return campos.some((campo) => normalizar(campo).includes(termo));
    });
    // Nome/apelido exato aparece primeiro (ex.: NAC -> N-AcetilCisteína).
    return termo
      ? [...filtrados].sort((a, b) => {
          const exato = (x: AtivoResumo) =>
            [x.nome, ...x.apelidos].some((campo) => normalizar(campo) === termo) ? 0 : 1;
          return exato(a) - exato(b);
        })
      : filtrados;
  }, [daAba, busca, categoria, evidencia]);

  function trocarAba(nova: Aba) {
    setAba(nova);
    setCategoria("");
    setEvidencia("");
  }

  return (
    <div>
      <div className="abas" role="tablist" aria-label="Via de administração">
        {ABAS.map(({ id, rotulo }) => {
          const total = ativos.filter((a) => a.via === id).length;
          return (
            <button key={id} type="button" role="tab" aria-selected={aba === id} className={`aba${aba === id ? " ativa" : ""}`} onClick={() => trocarAba(id)}>
              {rotulo} <span className="aba-contador">{total}</span>
            </button>
          );
        })}
      </div>

      <div className="filtros">
        <label className="filtro filtro-busca">
          <span>Buscar ativo ou apelido</span>
          <span className="campo-icone">
            <Search size={18} aria-hidden />
            <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: NAC, vitamina D, magnésio..." />
          </span>
        </label>
        <label className="filtro">
          <span>{aba === "peptideo" ? "Área / objetivo" : "Categoria"}</span>
          <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
            <option value="">{aba === "peptideo" ? "Todas as áreas / objetivos" : "Todas as categorias"}</option>
            {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="filtro">
          <span>Evidência</span>
          <select value={evidencia} onChange={(e) => setEvidencia(e.target.value)}>
            <option value="">Todas as evidências</option>
            {evidencias.map((e) => <option key={e} value={e}>{e}</option>)}
          </select>
        </label>
      </div>

      <p className="contador-resultados" aria-live="polite">
        {resultados.length} {resultados.length === 1 ? "ativo encontrado" : "ativos encontrados"}
        {daAba.length > 0 ? ` de ${daAba.length} nesta aba` : ""}
      </p>

      {daAba.length === 0 ? (
        <div className="estado-vazio">
          <Pill size={34} aria-hidden />
          <h2>Aguardando cadastro</h2>
          <p>Esta aba ainda não tem ativos cadastrados na base do NutriExpert. Os itens de demonstração das versões antigas foram descartados; os dados reais entram em uma próxima etapa, a partir do material da proprietária.</p>
        </div>
      ) : resultados.length === 0 ? (
        <div className="estado-vazio">
          <Search size={34} aria-hidden />
          <h2>Nenhum ativo encontrado</h2>
          <p>Tente outro nome ou apelido, ou limpe os filtros de categoria e evidência.</p>
        </div>
      ) : (
        <div className="grade-ativos">
          {resultados.map((ativo) => (
            <article className="ativo-card" key={ativo.id}>
              <div className="ativo-card-topo">
                <span className="selo selo-categoria">{rotuloCategoria(ativo.categoria)}</span>
                <span className="selo">Apresentação {rotuloVia(ativo.via).toLowerCase()}</span>
                {ativo.selos.map((selo) => (
                  <span key={selo} className="selo selo-incompleta">{ROTULOS_SELO[selo] ?? selo}</span>
                ))}
              </div>
              <h2>{ativo.nome}</h2>
              {ativo.descricao_curta && <p className="ativo-descricao">{ativo.descricao_curta}</p>}
              {ativo.componentes.length > 0 && (
                <p className="ativo-descricao"><strong>Componentes:</strong> {ativo.componentes.join(" + ")}</p>
              )}
              <dl className="ativo-dados">
                <div><dt>Dose típica</dt><dd>{ativo.dose_tipica ? <span className="dose-destaque">{ativo.dose_tipica}</span> : "Não informado"}</dd></div>
                <div><dt>Evidência</dt><dd>{ativo.evidencia || "Não informado"}</dd></div>
                <div><dt><Clock3 size={14} aria-hidden /> Meia-vida</dt><dd>{resumoMeiaVida(ativo.meia_vida)}</dd></div>
              </dl>
              <Link className="link-acao" href={`/bibliotecas/ativos/${ativo.id}`}>Ver ficha completa</Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
