"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Clock3, FolderHeart, Pill, ScrollText, Search, Syringe, Dna } from "lucide-react";
import { normalizar } from "@/lib/texto";
import {
  PARAM_CATEGORIA_PROTOCOLO,
  PROTOCOLOS_AGUARDANDO_FICHAS,
  ROTULO_CATEGORIA_PROTOCOLO,
  type CategoriaProtocolo,
} from "@/lib/protocolos";

export type ProtocoloResumo = {
  id: string;
  titulo: string;
  categoria: string;
  categoria_protocolo: CategoriaProtocolo;
  forma: string;
  objetivo: string;
  modo_de_uso: string;
  ativos: string[];
};

const ABAS: { categoria: CategoriaProtocolo; Icone: typeof Pill }[] = [
  { categoria: "oral", Icone: Pill },
  { categoria: "injetavel", Icone: Syringe },
  { categoria: "peptideo", Icone: Dna },
  { categoria: "meus", Icone: FolderHeart },
];

function resumir(texto: string, limite = 140): string {
  return texto.length > limite ? `${texto.slice(0, limite).trim()}…` : texto;
}

function EstadoAguardando({ categoria }: { categoria: CategoriaProtocolo }) {
  const conhecidos = PROTOCOLOS_AGUARDANDO_FICHAS[categoria];
  if (categoria === "meus") {
    return (
      <div className="estado-vazio">
        <FolderHeart size={34} aria-hidden />
        <h2>Nenhum protocolo seu ainda</h2>
        <p>
          Meus Protocolos é onde ficarão os protocolos criados por você, separados dos
          protocolos oficiais da biblioteca. A criação de protocolos entra em uma próxima
          etapa; por enquanto, esta aba fica vazia, sem nada inventado.
        </p>
      </div>
    );
  }
  return (
    <div className="estado-vazio">
      <Clock3 size={34} aria-hidden />
      <h2>Aguardando as fichas completas</h2>
      {categoria === "injetavel" ? (
        <p>
          O resumo recebido traz <strong>{conhecidos} protocolos injetáveis</strong>, mas as
          fichas completas ainda não foram importadas — estamos aguardando o Word para
          conferir com o resumo antes de publicar qualquer um deles. Por isso esta aba
          ainda não mostra protocolos nem links: nada aqui é inventado.
        </p>
      ) : (
        <p>
          As fichas dos peptídeos mencionam <strong>{conhecidos} títulos</strong> de
          protocolos, mas o documento com as fichas completas ainda não chegou. Assim que
          ele vier, os protocolos de peptídeos são conferidos e importados para esta aba.
          Por enquanto, nenhum protocolo é mostrado nem inventado aqui.
        </p>
      )}
    </div>
  );
}

export default function BibliotecaProtocolos({
  protocolos,
  categoriaInicial = "oral",
}: {
  protocolos: ProtocoloResumo[];
  categoriaInicial?: CategoriaProtocolo;
}) {
  const [categoriaAtiva, setCategoriaAtiva] = useState<CategoriaProtocolo>(categoriaInicial);
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [forma, setForma] = useState("");

  const daCategoria = useMemo(
    () => protocolos.filter((p) => p.categoria_protocolo === categoriaAtiva),
    [protocolos, categoriaAtiva],
  );

  const categorias = useMemo(
    () => [...new Set(daCategoria.map((p) => p.categoria))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [daCategoria],
  );
  const formas = useMemo(
    () => [...new Set(daCategoria.map((p) => p.forma))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [daCategoria],
  );

  const resultados = useMemo(() => {
    const termo = normalizar(busca);
    return daCategoria.filter((p) => {
      if (categoria && p.categoria !== categoria) return false;
      if (forma && p.forma !== forma) return false;
      if (!termo) return true;
      const campos = [p.titulo, p.categoria, p.forma, p.objetivo, ...p.ativos];
      return campos.some((campo) => normalizar(campo).includes(termo));
    });
  }, [daCategoria, busca, categoria, forma]);

  function trocarCategoria(nova: CategoriaProtocolo) {
    setCategoriaAtiva(nova);
    setBusca("");
    setCategoria("");
    setForma("");
    // Mantém a aba na URL para o link poder ser compartilhado/recarregado.
    const url = nova === "oral"
      ? "/bibliotecas/protocolos"
      : `/bibliotecas/protocolos?categoria=${PARAM_CATEGORIA_PROTOCOLO[nova]}`;
    window.history.replaceState(null, "", url);
  }

  function contadorAba(categoria: CategoriaProtocolo): number {
    const importados = protocolos.filter((p) => p.categoria_protocolo === categoria).length;
    return importados > 0 ? importados : (PROTOCOLOS_AGUARDANDO_FICHAS[categoria] ?? 0);
  }

  return (
    <div>
      <nav className="abas" aria-label="Categorias de protocolos">
        {ABAS.map(({ categoria: cat, Icone }) => (
          <button
            key={cat}
            type="button"
            className={`aba${categoriaAtiva === cat ? " ativa" : ""}`}
            aria-current={categoriaAtiva === cat ? "page" : undefined}
            onClick={() => trocarCategoria(cat)}
          >
            <Icone size={17} aria-hidden /> {ROTULO_CATEGORIA_PROTOCOLO[cat]}
            <span className="aba-contador">{contadorAba(cat)}</span>
          </button>
        ))}
      </nav>

      {daCategoria.length === 0 ? (
        <EstadoAguardando categoria={categoriaAtiva} />
      ) : (
        <>
          <div className="filtros">
            <label className="filtro filtro-busca">
              <span>Buscar protocolo, objetivo ou ativo</span>
              <span className="campo-icone">
                <Search size={18} aria-hidden />
                <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Ex.: queda capilar, magnésio, detox..." />
              </span>
            </label>
            <label className="filtro">
              <span>Categoria</span>
              <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                <option value="">Todas as categorias</option>
                {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="filtro">
              <span>Forma</span>
              <select value={forma} onChange={(e) => setForma(e.target.value)}>
                <option value="">Todas as formas</option>
                {formas.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </label>
          </div>

          <p className="contador-resultados" aria-live="polite">
            {resultados.length} {resultados.length === 1 ? "protocolo encontrado" : "protocolos encontrados"} de {daCategoria.length} em {ROTULO_CATEGORIA_PROTOCOLO[categoriaAtiva]}
          </p>

          {resultados.length === 0 ? (
            <div className="estado-vazio">
              <Search size={34} aria-hidden />
              <h2>Nenhum protocolo encontrado</h2>
              <p>Tente outro termo ou limpe os filtros de categoria e forma.</p>
            </div>
          ) : (
            <div className="grade-ativos">
              {resultados.map((protocolo) => {
                const visiveis = protocolo.ativos.slice(0, 3);
                const restantes = protocolo.ativos.length - visiveis.length;
                return (
                  <article className="ativo-card" key={protocolo.id}>
                    <div className="ativo-card-topo">
                      <span className="selo selo-categoria">{protocolo.categoria}</span>
                      <span className="selo">{ROTULO_CATEGORIA_PROTOCOLO[protocolo.categoria_protocolo]}</span>
                      <span className="selo">{protocolo.forma}</span>
                    </div>
                    <h2>{protocolo.titulo}</h2>
                    <p className="ativo-descricao">{resumir(protocolo.objetivo)}</p>
                    <dl className="ativo-dados">
                      <div>
                        <dt>Ativos</dt>
                        <dd>{visiveis.join(", ")}{restantes > 0 ? ` +${restantes} ativos` : ""}</dd>
                      </div>
                      <div><dt>Modo de uso</dt><dd>{resumir(protocolo.modo_de_uso, 90)}</dd></div>
                    </dl>
                    <Link className="link-acao" href={`/bibliotecas/protocolos/${protocolo.id}`}>
                      <ScrollText size={16} aria-hidden /> Ver protocolo completo
                    </Link>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
