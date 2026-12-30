"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FlaskConical, Search } from "lucide-react";
import { normalizar } from "@/lib/texto";
import type { SituacaoMarcador } from "@/lib/marcadores";

export type MarcadorResumo = {
  id: string;
  nome: string;
  sinonimos: string[];
  grupo: string;
  unidade_padrao: string;
  situacao: SituacaoMarcador;
  referencia_texto: string;
  governante_texto: string | null;
  governante_estado: "decidida" | "provisoria" | null;
  referencia_normal_estado: string;
  codigo_tuss: string | null;
  resumo: string | null;
};

const PAGINA = 60;
const ROTULO_SITUACAO: Record<SituacaoMarcador, string> = {
  analise_principal: "análise principal",
  catalogo_expandido: "catálogo expandido",
  painel: "painel",
  novo_aguardando_decisao: "novo aguardando decisão",
};

export default function BibliotecaMarcadores({ marcadores }: { marcadores: MarcadorResumo[] }) {
  const [busca, setBusca] = useState("");
  const [grupo, setGrupo] = useState("");
  const [situacao, setSituacao] = useState("");
  const [camada, setCamada] = useState("");
  const [visiveis, setVisiveis] = useState(PAGINA);
  const grupos = useMemo(
    () => [...new Set(marcadores.map((m) => m.grupo))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [marcadores],
  );
  const contagens = useMemo(
    () => ({
      analise: marcadores.filter((m) => m.situacao === "analise_principal").length,
      catalogo: marcadores.filter((m) => m.situacao === "catalogo_expandido").length,
      painel: marcadores.filter((m) => m.situacao === "painel").length,
      novos: marcadores.filter((m) => m.situacao === "novo_aguardando_decisao").length,
      provisoria: marcadores.filter((m) => m.governante_estado === "provisoria").length,
    }),
    [marcadores],
  );
  const resultados = useMemo(() => {
    const termo = normalizar(busca);
    return marcadores.filter((m) => {
      if (grupo && m.grupo !== grupo) return false;
      if (situacao && m.situacao !== situacao) return false;
      if (camada === "provisoria" && m.governante_estado !== "provisoria") return false;
      if (camada === "decidida" && m.governante_estado !== "decidida") return false;
      if (camada === "sem_governante" && m.governante_estado !== null) return false;
      if (camada === "normal_pendente" && !m.referencia_normal_estado.includes("pendente")) return false;
      if (!termo) return true;
      return [m.nome, ...m.sinonimos, m.grupo, m.codigo_tuss ?? "", m.resumo ?? ""].some((campo) =>
        normalizar(campo).includes(termo),
      );
    });
  }, [marcadores, busca, grupo, situacao, camada]);

  return (
    <div>
      <section className="painel painel-pendencias" aria-labelledby="marcadores-camadas-titulo">
        <h2 id="marcadores-camadas-titulo">Banco em camadas: {marcadores.length} identidades</h2>
        <p>
          {contagens.analise} de análise principal, {contagens.catalogo} do catálogo expandido,{" "}
          {contagens.painel} painéis e {contagens.novos} novos aguardando sua decisão. A faixa
          integrativa conhecida governa como <strong>provisória rotulada</strong> em{" "}
          {contagens.provisoria} marcadores, aguardando sua revisão; a única faixa definida por
          você continua sendo a Vitamina D 50–70 ng/mL. Referência normal de livro é candidata
          até conferência na página.
        </p>
      </section>
      <div className="filtros filtros-marcadores">
        <label className="filtro filtro-busca">
          <span>Buscar nome, sinônimo ou código TUSS</span>
          <span className="campo-icone">
            <Search size={18} aria-hidden />
            <input type="search" value={busca} onChange={(e) => { setBusca(e.target.value); setVisiveis(PAGINA); }} placeholder="Ex.: TGO, AST, ferritina, ACTH, vitamina D..." />
          </span>
        </label>
        <label className="filtro"><span>Situação</span>
          <select value={situacao} onChange={(e) => { setSituacao(e.target.value); setVisiveis(PAGINA); }}>
            <option value="">Todas</option>
            <option value="analise_principal">Análise principal</option>
            <option value="catalogo_expandido">Catálogo expandido</option>
            <option value="painel">Painel</option>
            <option value="novo_aguardando_decisao">Novo aguardando decisão</option>
          </select>
        </label>
        <label className="filtro"><span>Grupo</span>
          <select value={grupo} onChange={(e) => { setGrupo(e.target.value); setVisiveis(PAGINA); }}>
            <option value="">Todos os grupos</option>
            {grupos.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </label>
        <label className="filtro"><span>Camada</span>
          <select value={camada} onChange={(e) => { setCamada(e.target.value); setVisiveis(PAGINA); }}>
            <option value="">Todas</option>
            <option value="provisoria">Integrativa provisória governando</option>
            <option value="decidida">Faixa definida por você</option>
            <option value="sem_governante">Sem faixa governante</option>
            <option value="normal_pendente">Referência normal pendente</option>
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
          <p>Tente outro nome ou sinônimo, ou limpe os filtros.</p>
        </div>
      ) : (
        <>
          <div className="grade-ativos">
            {resultados.slice(0, visiveis).map((marcador) => (
              <article className="ativo-card" key={marcador.id}>
                <div className="ativo-card-topo">
                  <span className="selo selo-categoria">{marcador.grupo}</span>
                  <span className="selo">{ROTULO_SITUACAO[marcador.situacao]}</span>
                  {marcador.governante_estado === "decidida" ? (
                    <span className="selo">Faixa definida por você</span>
                  ) : marcador.governante_estado === "provisoria" ? (
                    <span className="selo">Integrativa provisória</span>
                  ) : (
                    <span className="selo selo-incompleta">Faixa funcional pendente</span>
                  )}
                </div>
                <h2>{marcador.nome}</h2>
                {marcador.sinonimos.length > 0 && (
                  <p className="ativo-descricao">Também aparece como: {marcador.sinonimos.join(", ")}</p>
                )}
                {marcador.resumo && <p className="ativo-descricao">{marcador.resumo}</p>}
                <dl className="ativo-dados">
                  <div><dt>Unidade</dt><dd>{marcador.unidade_padrao}</dd></div>
                  {marcador.codigo_tuss && <div><dt>Código TUSS</dt><dd>{marcador.codigo_tuss}</dd></div>}
                  <div><dt>Faixa governando</dt><dd>{marcador.governante_texto ?? "Pendente de definição com fonte"}</dd></div>
                </dl>
                <Link className="link-acao" href={`/bibliotecas/marcadores/${marcador.id}`}>
                  <FlaskConical size={16} aria-hidden /> Ver ficha em camadas
                </Link>
              </article>
            ))}
          </div>
          {visiveis < resultados.length && (
            <p className="carregar-mais">
              <button type="button" className="aba" onClick={() => setVisiveis((v) => v + PAGINA)}>
                Carregar mais marcadores ({resultados.length - visiveis} restantes)
              </button>
            </p>
          )}
        </>
      )}
    </div>
  );
}
