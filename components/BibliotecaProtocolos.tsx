"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Clock3, FolderHeart, Pill, ScrollText, Search, Syringe, Dna } from "lucide-react";
import BotaoFavorito from "@/components/BotaoFavorito";
import MeusProtocolos from "@/components/MeusProtocolos";
import { normalizar } from "@/lib/texto";
import type { AtivoSugestao } from "@/lib/meus-protocolos";
import {
  desfavoritarProtocolo,
  favoritarProtocolo,
  listarFavoritos,
  listarMeusProtocolos,
} from "@/lib/meus-protocolos-dados";
import {
  PARAM_CATEGORIA_PROTOCOLO,
  PROTOCOLOS_AGUARDANDO_FICHAS,
  ROTULO_CATEGORIA_PROTOCOLO,
  TITULOS_MENCIONADOS_SEM_PROTOCOLO_INJETAVEL,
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
  duracao: string | null;
  taxa_sucesso?: string;
  /** Vias dos itens da composição (injetáveis/peptídeos), para filtro. */
  vias: string[];
  itens_ampola_sem_concentracao: number;
  itens_casamento_pendente: number;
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
  return (
    <div className="estado-vazio">
      <Clock3 size={34} aria-hidden />
      <h2>Aguardando as fichas completas</h2>
      <p>
        {conhecidos ? (
          <>
            Há <strong>{conhecidos} títulos</strong> conhecidos, mas o documento com as
            fichas completas ainda não chegou.{" "}
          </>
        ) : null}
        Assim que ele vier, os protocolos são conferidos e importados para esta aba.
        Por enquanto, nenhum protocolo é mostrado nem inventado aqui.
      </p>
    </div>
  );
}

export default function BibliotecaProtocolos({
  protocolos,
  ativosSugestao = [],
  categoriaInicial = "oral",
  categoriaTematicaInicial,
}: {
  protocolos: ProtocoloResumo[];
  ativosSugestao?: AtivoSugestao[];
  categoriaInicial?: CategoriaProtocolo;
  /** Categoria temática vinda de link (ex.: ficha do marcador, ?tema=...). */
  categoriaTematicaInicial?: string;
}) {
  const [categoriaAtiva, setCategoriaAtiva] = useState<CategoriaProtocolo>(categoriaInicial);
  const [busca, setBusca] = useState("");
  const [categoria, setCategoria] = useState(
    categoriaTematicaInicial &&
      protocolos.some(
        (p) => p.categoria_protocolo === categoriaInicial && p.categoria === categoriaTematicaInicial,
      )
      ? categoriaTematicaInicial
      : "",
  );
  const [forma, setForma] = useState("");
  const [favoritosIds, setFavoritosIds] = useState<Set<string>>(new Set());
  const [totalPersonalizados, setTotalPersonalizados] = useState(0);
  const [erroFavorito, setErroFavorito] = useState("");

  // Favoritos e contagem de personalizados vêm do Supabase dela; se a
  // leitura falhar, a biblioteca oficial continua funcionando e a aba
  // Meus Protocolos mostra o erro com opção de tentar de novo.
  useEffect(() => {
    let ativo = true;
    listarFavoritos()
      .then((favoritos) => {
        if (ativo) setFavoritosIds(new Set(favoritos.map((f) => f.protocolo_id)));
      })
      .catch(() => {});
    listarMeusProtocolos()
      .then((meus) => {
        if (ativo) setTotalPersonalizados(meus.length);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, []);

  const alternarFavorito = useCallback(
    async (protocoloId: string, categoriaProtocolo: string, favoritar: boolean) => {
      setErroFavorito("");
      setFavoritosIds((atual) => {
        const proximo = new Set(atual);
        if (favoritar) proximo.add(protocoloId);
        else proximo.delete(protocoloId);
        return proximo;
      });
      try {
        if (favoritar) await favoritarProtocolo(protocoloId, categoriaProtocolo);
        else await desfavoritarProtocolo(protocoloId);
      } catch (e) {
        setFavoritosIds((atual) => {
          const proximo = new Set(atual);
          if (favoritar) proximo.delete(protocoloId);
          else proximo.add(protocoloId);
          return proximo;
        });
        setErroFavorito(
          e instanceof Error
            ? `Não foi possível atualizar o favorito: ${e.message}`
            : "Não foi possível atualizar o favorito.",
        );
      }
    },
    [],
  );

  const daCategoria = useMemo(
    () => protocolos.filter((p) => p.categoria_protocolo === categoriaAtiva),
    [protocolos, categoriaAtiva],
  );

  const categorias = useMemo(
    () => [...new Set(daCategoria.map((p) => p.categoria))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [daCategoria],
  );
  const rotuloFormaVia = categoriaAtiva === "oral" ? "Forma" : "Via";
  const formas = useMemo(
    () =>
      [
        ...new Set(
          daCategoria.flatMap((p) => (categoriaAtiva === "oral" ? [p.forma] : p.vias)),
        ),
      ].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [daCategoria, categoriaAtiva],
  );

  const resultados = useMemo(() => {
    const termo = normalizar(busca);
    return daCategoria.filter((p) => {
      if (categoria && p.categoria !== categoria) return false;
      if (forma && p.forma !== forma && !p.vias.includes(forma)) return false;
      if (!termo) return true;
      const campos = [p.titulo, p.categoria, p.forma, p.objetivo, p.taxa_sucesso ?? "", ...p.vias, ...p.ativos];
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
    if (categoria === "meus") return totalPersonalizados;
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

      {categoriaAtiva === "meus" ? (
        <MeusProtocolos
          protocolosOficiais={protocolos}
          ativosSugestao={ativosSugestao}
          onContagemPersonalizados={setTotalPersonalizados}
        />
      ) : daCategoria.length === 0 ? (
        <EstadoAguardando categoria={categoriaAtiva} />
      ) : (
        <>
          {erroFavorito && (
            <div className="mensagem-erro" role="alert"><p>{erroFavorito}</p></div>
          )}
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
              <span>{rotuloFormaVia}</span>
              <select value={forma} onChange={(e) => setForma(e.target.value)}>
                <option value="">{categoriaAtiva === "oral" ? "Todas as formas" : "Todas as vias"}</option>
                {formas.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </label>
          </div>

          {categoriaAtiva === "peptideo" && (
            <div className="painel painel-pendencias">
              <h2>Conferência pendente — decidir depois</h2>
              <p>
                As fichas recebidas listam os ativos de cada protocolo, mas sem dose,
                via nem frequência por item — e o resumo também não traz a composição.
                Nada foi inventado: cada item aparece como “Não informada na ficha” até
                você enviar/completar essas informações.{" "}
                {daCategoria.filter((p) => p.categoria === "Outros").length} de{" "}
                {daCategoria.length} protocolos estão na categoria temática “Outros” da
                fonte, para você manter ou reorganizar depois.
              </p>
            </div>
          )}

          {categoriaAtiva === "injetavel" && (
            <div className="painel painel-pendencias">
              <h2>Conferências pendentes — decidir depois</h2>
              <p>
                Nada aqui foi resolvido sem você: {daCategoria.filter((p) => p.categoria === "Outros").length} de{" "}
                {daCategoria.length} protocolos estão na categoria temática “Outros” da fonte,{" "}
                {daCategoria.reduce((total, p) => total + p.itens_ampola_sem_concentracao, 0)} itens têm dose em
                ampola sem concentração informada e{" "}
                {daCategoria.reduce((total, p) => total + p.itens_casamento_pendente, 0)} itens aguardam
                confirmação de casamento com a ficha do ativo (sem link até você decidir). Os títulos{" "}
                {TITULOS_MENCIONADOS_SEM_PROTOCOLO_INJETAVEL.join(", ")} são mencionados nas fichas, mas não são
                protocolos injetáveis no documento recebido.
              </p>
            </div>
          )}

          <p className="contador-resultados" aria-live="polite">
            {resultados.length} {resultados.length === 1 ? "protocolo encontrado" : "protocolos encontrados"} de {daCategoria.length} em {ROTULO_CATEGORIA_PROTOCOLO[categoriaAtiva]}
          </p>

          {resultados.length === 0 ? (
            <div className="estado-vazio">
              <Search size={34} aria-hidden />
              <h2>Nenhum protocolo encontrado</h2>
              <p>Tente outro termo ou limpe os filtros de categoria e {rotuloFormaVia.toLowerCase()}.</p>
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
                      <span className="card-estrela">
                        <BotaoFavorito
                          protocoloId={protocolo.id}
                          categoria={protocolo.categoria_protocolo}
                          favorito={favoritosIds.has(protocolo.id)}
                          onAlternar={(id, cat, favoritar) => void alternarFavorito(id, cat, favoritar)}
                        />
                      </span>
                    </div>
                    <h2>{protocolo.titulo}</h2>
                    <p className="ativo-descricao">{resumir(protocolo.objetivo)}</p>
                    <dl className="ativo-dados">
                      <div>
                        <dt>Ativos</dt>
                        <dd>{visiveis.join(", ")}{restantes > 0 ? ` +${restantes} ativos` : ""}</dd>
                      </div>
                      {protocolo.categoria_protocolo === "oral" ? (
                        <div><dt>Modo de uso</dt><dd>{resumir(protocolo.modo_de_uso, 90)}</dd></div>
                      ) : (
                        <>
                          <div><dt>Duração</dt><dd>{protocolo.duracao ?? "Não informada"}</dd></div>
                          {protocolo.taxa_sucesso && (
                            <div><dt>Taxa de sucesso (ficha)</dt><dd>{resumir(protocolo.taxa_sucesso, 110)}</dd></div>
                          )}
                          {protocolo.vias.length > 0 && (
                            <div><dt>Vias</dt><dd>{protocolo.vias.join(", ")}</dd></div>
                          )}
                        </>
                      )}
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
