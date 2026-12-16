"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FlaskConical, Search } from "lucide-react";
import { normalizar } from "@/lib/texto";
import type { Marcador } from "@/lib/marcadores";

export type MarcadorResumo = Pick<
  Marcador,
  "id" | "nome" | "sinonimos" | "grupo" | "unidade_padrao" | "referencia_relatorio" | "faixa_funcional"
>;

export default function BibliotecaMarcadores({ marcadores }: { marcadores: MarcadorResumo[] }) {
  const [busca, setBusca] = useState("");
  const [grupo, setGrupo] = useState("");

  const grupos = useMemo(() => [...new Set(marcadores.map((m) => m.grupo))], [marcadores]);
  const pendentesPorGrupo = useMemo(
    () =>
      grupos
        .map((g) => ({
          grupo: g,
          total: marcadores.filter((m) => m.grupo === g).length,
          pendentes: marcadores.filter((m) => m.grupo === g && !m.faixa_funcional).length,
        }))
        .filter((g) => g.pendentes > 0),
    [grupos, marcadores],
  );
  const totalPendentes = marcadores.filter((m) => !m.faixa_funcional).length;

  const resultados = useMemo(() => {
    const termo = normalizar(busca);
    return marcadores.filter((m) => {
      if (grupo && m.grupo !== grupo) return false;
      if (!termo) return true;
      const campos = [m.nome, ...m.sinonimos, m.grupo];
      return campos.some((campo) => normalizar(campo).includes(termo));
    });
  }, [marcadores, busca, grupo]);

  return (
    <div>
      <section className="painel painel-pendencias" aria-labelledby="marcadores-pendencias-titulo">
        <h2 id="marcadores-pendencias-titulo">Faixas funcionais pendentes: {totalPendentes} de {marcadores.length}</h2>
        <p>
          Só a Vitamina D já tem faixa funcional definida (50–70 ng/mL). As demais entram
          grupo a grupo, como decisão clínica sua registrada com a fonte — nenhuma faixa é
          inventada pelo sistema. A referência mostrada nos cards é a impressa no relatório
          anexado, a confirmar contra o laudo do laboratório.
        </p>
        <ul className="pendencias-grupos">
          {pendentesPorGrupo.map(({ grupo: g, total, pendentes }) => (
            <li key={g}>
              <button type="button" className="pendencia-grupo" onClick={() => setGrupo(g)}>
                {g}: <strong>{pendentes} de {total}</strong> aguardando
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="filtros filtros-marcadores">
        <label className="filtro filtro-busca">
          <span>Buscar marcador ou sinônimo</span>
          <span className="campo-icone">
            <Search size={18} aria-hidden />
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Ex.: TGO, AST, ferritina, vitamina D..."
            />
          </span>
        </label>
        <label className="filtro">
          <span>Grupo</span>
          <select value={grupo} onChange={(e) => setGrupo(e.target.value)}>
            <option value="">Todos os grupos</option>
            {grupos.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </label>
      </div>

      <p className="contador-resultados" aria-live="polite">
        {resultados.length} {resultados.length === 1 ? "marcador encontrado" : "marcadores encontrados"}
        {` de ${marcadores.length} no banco`}
      </p>

      {resultados.length === 0 ? (
        <div className="estado-vazio">
          <Search size={34} aria-hidden />
          <h2>Nenhum marcador encontrado</h2>
          <p>Tente outro nome ou sinônimo, ou limpe o filtro de grupo.</p>
        </div>
      ) : (
        <div className="grade-ativos">
          {resultados.map((marcador) => (
            <article className="ativo-card" key={marcador.id}>
              <div className="ativo-card-topo">
                <span className="selo selo-categoria">{marcador.grupo}</span>
                {marcador.faixa_funcional ? (
                  <span className="selo">
                    Faixa funcional {marcador.faixa_funcional.min}–{marcador.faixa_funcional.max} {marcador.faixa_funcional.unidade}
                  </span>
                ) : (
                  <span className="selo selo-incompleta">Faixa funcional pendente</span>
                )}
              </div>
              <h2>{marcador.nome}</h2>
              {marcador.sinonimos.length > 0 && (
                <p className="ativo-descricao">Também aparece como: {marcador.sinonimos.join(", ")}</p>
              )}
              <dl className="ativo-dados">
                <div><dt>Unidade</dt><dd>{marcador.unidade_padrao}</dd></div>
                <div>
                  <dt>Referência do relatório</dt>
                  <dd>{marcador.referencia_relatorio.texto} <span className="referencia-nota">(a confirmar)</span></dd>
                </div>
              </dl>
              <Link className="link-acao" href={`/bibliotecas/marcadores/${marcador.id}`}>
                <FlaskConical size={16} aria-hidden /> Ver ficha do marcador
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
