"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ScrollText, Search } from "lucide-react";
import { normalizar } from "@/lib/texto";

export type ProtocoloResumo = {
  id: string;
  titulo: string;
  categoria: string;
  forma: string;
  objetivo: string;
  modo_de_uso: string;
  ativos: string[];
};

function resumir(texto: string, limite = 140): string {
  return texto.length > limite ? `${texto.slice(0, limite).trim()}…` : texto;
}

export default function BibliotecaProtocolos({ protocolos }: { protocolos: ProtocoloResumo[] }) {
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState("");
  const [forma, setForma] = useState("");

  const categorias = useMemo(
    () => [...new Set(protocolos.map((p) => p.categoria))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [protocolos],
  );
  const formas = useMemo(
    () => [...new Set(protocolos.map((p) => p.forma))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [protocolos],
  );

  const resultados = useMemo(() => {
    const termo = normalizar(busca);
    return protocolos.filter((p) => {
      if (categoria && p.categoria !== categoria) return false;
      if (forma && p.forma !== forma) return false;
      if (!termo) return true;
      const campos = [p.titulo, p.categoria, p.forma, p.objetivo, ...p.ativos];
      return campos.some((campo) => normalizar(campo).includes(termo));
    });
  }, [protocolos, busca, categoria, forma]);

  return (
    <div>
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
        {resultados.length} {resultados.length === 1 ? "protocolo encontrado" : "protocolos encontrados"} de {protocolos.length}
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
    </div>
  );
}
