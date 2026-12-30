"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FolderHeart, Pencil, Plus, ScrollText, Star, Trash2 } from "lucide-react";
import FormularioMeuProtocolo from "@/components/FormularioMeuProtocolo";
import type { ProtocoloResumo } from "@/components/BibliotecaProtocolos";
import { ROTULO_CATEGORIA_PROTOCOLO } from "@/lib/protocolos";
import {
  ROTULO_TIPO_MEU_PROTOCOLO,
  type AtivoSugestao,
  type DadosMeuProtocolo,
  type MeuProtocolo,
  type ProtocoloFavorito,
} from "@/lib/meus-protocolos";
import {
  NOME_MODELO_MURILO,
  copiaModeloMurilo,
} from "@/lib/modelo-murilo-intestinal";
import {
  MODELOS_GABRIEL_CARVALHO,
  copiaModeloGabriel,
} from "@/lib/modelos-gabriel-carvalho";
import {
  MODELOS_MURILO_FORMULAS,
  copiaModeloMuriloFormulas,
} from "@/lib/modelos-murilo-formulas";
import {
  atualizarMeuProtocolo,
  criarMeuProtocolo,
  desfavoritarProtocolo,
  excluirMeuProtocolo,
  listarFavoritos,
  listarMeusProtocolos,
} from "@/lib/meus-protocolos-dados";

function resumir(texto: string, limite = 140): string {
  return texto.length > limite ? `${texto.slice(0, limite).trim()}…` : texto;
}

/**
 * Aba Meus Protocolos: protocolos personalizados criados por ela e
 * favoritos da biblioteca oficial, salvos no Supabase dela (RLS).
 * Personalizados: criar, abrir detalhe, editar e excluir (com
 * confirmação). Favoritos: lista com link para a página oficial.
 */
export default function MeusProtocolos({
  protocolosOficiais,
  ativosSugestao,
  onContagemPersonalizados,
}: {
  protocolosOficiais: ProtocoloResumo[];
  ativosSugestao: AtivoSugestao[];
  onContagemPersonalizados?: (total: number) => void;
}) {
  const [personalizados, setPersonalizados] = useState<MeuProtocolo[] | null>(null);
  const [favoritos, setFavoritos] = useState<ProtocoloFavorito[] | null>(null);
  const [erro, setErro] = useState("");
  const [formulario, setFormulario] = useState<"novo" | MeuProtocolo | null>(null);
  const [excluindo, setExcluindo] = useState<MeuProtocolo | null>(null);
  const [trabalhando, setTrabalhando] = useState(false);

  const carregar = useCallback(async () => {
    setErro("");
    try {
      const [meus, favs] = await Promise.all([listarMeusProtocolos(), listarFavoritos()]);
      setPersonalizados(meus);
      setFavoritos(favs);
      onContagemPersonalizados?.(meus.length);
    } catch (e) {
      setErro(
        e instanceof Error
          ? `Não foi possível carregar seus protocolos: ${e.message}`
          : "Não foi possível carregar seus protocolos.",
      );
      setPersonalizados((atual) => atual ?? []);
      setFavoritos((atual) => atual ?? []);
    }
  }, [onContagemPersonalizados]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const [criandoModelo, setCriandoModelo] = useState<string | null>(null);
  const copiaModeloExistente = personalizados?.find(
    (p) => p.nome === NOME_MODELO_MURILO,
  );

  async function criarCopiaModelo(nome: string, dados: DadosMeuProtocolo) {
    setCriandoModelo(nome);
    setErro("");
    try {
      await criarMeuProtocolo(dados);
      await carregar();
    } catch (e) {
      setErro(
        e instanceof Error
          ? `Não foi possível criar a cópia do modelo: ${e.message}`
          : "Não foi possível criar a cópia do modelo.",
      );
    } finally {
      setCriandoModelo(null);
    }
  }

  async function salvar(dados: DadosMeuProtocolo) {
    if (formulario === "novo" || formulario === null) {
      await criarMeuProtocolo(dados);
    } else {
      await atualizarMeuProtocolo(formulario.id, dados);
    }
    setFormulario(null);
    await carregar();
  }

  async function confirmarExclusao() {
    if (!excluindo) return;
    setTrabalhando(true);
    setErro("");
    try {
      await excluirMeuProtocolo(excluindo.id);
      setExcluindo(null);
      await carregar();
    } catch (e) {
      setErro(
        e instanceof Error
          ? `Não foi possível excluir: ${e.message}`
          : "Não foi possível excluir o protocolo.",
      );
    } finally {
      setTrabalhando(false);
    }
  }

  async function removerFavorito(protocoloId: string) {
    setErro("");
    setFavoritos((atual) => atual?.filter((f) => f.protocolo_id !== protocoloId) ?? atual);
    try {
      await desfavoritarProtocolo(protocoloId);
    } catch (e) {
      setErro(
        e instanceof Error
          ? `Não foi possível remover o favorito: ${e.message}`
          : "Não foi possível remover o favorito.",
      );
      await carregar();
    }
  }

  const carregando = personalizados === null || favoritos === null;
  const oficiaisPorId = new Map(protocolosOficiais.map((p) => [p.id, p]));

  return (
    <div>
      <div className="meus-cabecalho">
        <div>
          <h2>Meus protocolos</h2>
          <p>Protocolos personalizados e favoritos ficam aqui, salvos na sua conta.</p>
        </div>
        <button type="button" className="botao-primario" onClick={() => setFormulario("novo")}>
          <Plus size={17} aria-hidden /> Novo protocolo
        </button>
      </div>

      {erro && (
        <div className="mensagem-erro" role="alert">
          <p>{erro}</p>
          <button type="button" className="botao-secundario" onClick={() => void carregar()}>
            Tentar de novo
          </button>
        </div>
      )}

      <article className="ativo-card" style={{ marginBottom: "1.2rem" }}>
        <div className="ativo-card-topo">
          <span className="selo selo-categoria">Modelo editável</span>
          <span className="selo">Suplementação Oral</span>
        </div>
        <h2>{NOME_MODELO_MURILO}</h2>
        <p className="ativo-descricao">
          Blocos de modulação intestinal completados com o caderno de
          fórmulas do Murilo: comerciais ligados às fichas novas marcadas,
          alternativas OU para você escolher por bloco e coadjuvantes
          declarados. O Intest Booster duplicado segue como divergência
          para você resolver. Doses entram na sua conferência.
        </p>
        <div className="card-acoes">
          {copiaModeloExistente ? (
            <Link
              className="link-acao"
              href={`/bibliotecas/protocolos/meus/${copiaModeloExistente.id}`}
            >
              <ScrollText size={16} aria-hidden /> Abrir minha cópia editável
            </Link>
          ) : (
            <button
              type="button"
              className="botao-primario"
              onClick={() => void criarCopiaModelo(NOME_MODELO_MURILO, copiaModeloMurilo())}
              disabled={criandoModelo !== null || carregando}
            >
              <Plus size={16} aria-hidden />
              {criandoModelo === NOME_MODELO_MURILO
                ? "Criando..."
                : "Criar minha cópia editável"}
            </button>
          )}
        </div>
      </article>

      {MODELOS_MURILO_FORMULAS.map(({ nome, resumo, modelo }) => {
        const copiaExistente = personalizados?.find((p) => p.nome === nome);
        return (
          <article
            key={nome}
            className="ativo-card"
            style={{ marginBottom: "1.2rem" }}
          >
            <div className="ativo-card-topo">
              <span className="selo selo-categoria">Modelo editável</span>
              <span className="selo">Suplementação Oral</span>
            </div>
            <h2>{nome}</h2>
            <p className="ativo-descricao">{resumo}</p>
            <div className="card-acoes">
              {copiaExistente ? (
                <Link
                  className="link-acao"
                  href={`/bibliotecas/protocolos/meus/${copiaExistente.id}`}
                >
                  <ScrollText size={16} aria-hidden /> Abrir minha cópia
                  editável
                </Link>
              ) : (
                <button
                  type="button"
                  className="botao-primario"
                  onClick={() =>
                    void criarCopiaModelo(
                      nome,
                      copiaModeloMuriloFormulas(modelo),
                    )
                  }
                  disabled={criandoModelo !== null || carregando}
                >
                  <Plus size={16} aria-hidden />
                  {criandoModelo === nome
                    ? "Criando..."
                    : "Criar minha cópia editável"}
                </button>
              )}
            </div>
          </article>
        );
      })}

      {MODELOS_GABRIEL_CARVALHO.map(({ nome, resumo, modelo }) => {
        const copiaExistente = personalizados?.find((p) => p.nome === nome);
        return (
          <article
            key={nome}
            className="ativo-card"
            style={{ marginBottom: "1.2rem" }}
          >
            <div className="ativo-card-topo">
              <span className="selo selo-categoria">Modelo editável</span>
              <span className="selo">Suplementação Oral</span>
            </div>
            <h2>{nome}</h2>
            <p className="ativo-descricao">{resumo}</p>
            <div className="card-acoes">
              {copiaExistente ? (
                <Link
                  className="link-acao"
                  href={`/bibliotecas/protocolos/meus/${copiaExistente.id}`}
                >
                  <ScrollText size={16} aria-hidden /> Abrir minha cópia
                  editável
                </Link>
              ) : (
                <button
                  type="button"
                  className="botao-primario"
                  onClick={() =>
                    void criarCopiaModelo(nome, copiaModeloGabriel(modelo))
                  }
                  disabled={criandoModelo !== null || carregando}
                >
                  <Plus size={16} aria-hidden />
                  {criandoModelo === nome
                    ? "Criando..."
                    : "Criar minha cópia editável"}
                </button>
              )}
            </div>
          </article>
        );
      })}

      <h3 className="meus-secao-titulo">
        <FolderHeart size={18} aria-hidden /> Personalizados
        <span className="aba-contador">{personalizados?.length ?? 0}</span>
      </h3>
      {carregando ? (
        <p className="contador-resultados">Carregando seus protocolos...</p>
      ) : personalizados.length === 0 ? (
        <div className="estado-vazio">
          <FolderHeart size={34} aria-hidden />
          <h2>Você ainda não criou nenhum protocolo personalizado.</h2>
          <p>
            Toque em “Novo protocolo” para montar o seu: nome, tipo, objetivo e os
            ativos com dose, via e frequência. Ele fica salvo na sua conta para
            reutilizar depois.
          </p>
        </div>
      ) : (
        <div className="grade-ativos">
          {personalizados.map((protocolo) => {
            const visiveis = protocolo.ativos.slice(0, 3).map((a) => a.nome);
            const restantes = protocolo.ativos.length - visiveis.length;
            return (
              <article className="ativo-card" key={protocolo.id}>
                <div className="ativo-card-topo">
                  <span className="selo selo-categoria">{ROTULO_TIPO_MEU_PROTOCOLO[protocolo.tipo]}</span>
                  {protocolo.forma && <span className="selo">{protocolo.forma}</span>}
                </div>
                <h2>{protocolo.nome}</h2>
                {protocolo.objetivo && (
                  <p className="ativo-descricao">{resumir(protocolo.objetivo)}</p>
                )}
                <dl className="ativo-dados">
                  <div>
                    <dt>Ativos</dt>
                    <dd>
                      {visiveis.length > 0
                        ? `${visiveis.join(", ")}${restantes > 0 ? ` +${restantes} ativos` : ""}`
                        : "Nenhum ativo informado"}
                    </dd>
                  </div>
                  <div><dt>Duração</dt><dd>{protocolo.duracao || "Não informada"}</dd></div>
                </dl>
                <div className="card-acoes">
                  <Link className="link-acao" href={`/bibliotecas/protocolos/meus/${protocolo.id}`}>
                    <ScrollText size={16} aria-hidden /> Ver protocolo completo
                  </Link>
                  <span className="card-acoes-botoes">
                    <button
                      type="button"
                      className="botao-icone"
                      onClick={() => setFormulario(protocolo)}
                      aria-label={`Editar ${protocolo.nome}`}
                      title="Editar"
                    >
                      <Pencil size={16} aria-hidden />
                    </button>
                    <button
                      type="button"
                      className="botao-icone botao-icone-perigo"
                      onClick={() => setExcluindo(protocolo)}
                      aria-label={`Excluir ${protocolo.nome}`}
                      title="Excluir"
                    >
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <h3 className="meus-secao-titulo">
        <Star size={18} aria-hidden /> Favoritos
        <span className="aba-contador">{favoritos?.length ?? 0}</span>
      </h3>
      {carregando ? (
        <p className="contador-resultados">Carregando favoritos...</p>
      ) : favoritos.length === 0 ? (
        <div className="estado-vazio">
          <Star size={34} aria-hidden />
          <h2>Nenhum protocolo favoritado.</h2>
          <p>Clique na estrela nos cards da biblioteca para guardar um protocolo aqui.</p>
        </div>
      ) : (
        <div className="grade-ativos">
          {favoritos.map((favorito) => {
            const oficial = oficiaisPorId.get(favorito.protocolo_id);
            if (!oficial) {
              return (
                <article className="ativo-card" key={favorito.protocolo_id}>
                  <h2>Protocolo não encontrado na biblioteca</h2>
                  <p className="ativo-descricao">
                    Este favorito aponta para um protocolo que não está mais na
                    biblioteca oficial ({favorito.protocolo_id}).
                  </p>
                  <div className="card-acoes">
                    <button
                      type="button"
                      className="botao-secundario"
                      onClick={() => void removerFavorito(favorito.protocolo_id)}
                    >
                      Remover favorito
                    </button>
                  </div>
                </article>
              );
            }
            const visiveis = oficial.ativos.slice(0, 3);
            const restantes = oficial.ativos.length - visiveis.length;
            return (
              <article className="ativo-card" key={favorito.protocolo_id}>
                <div className="ativo-card-topo">
                  <span className="selo selo-categoria">{oficial.categoria}</span>
                  <span className="selo">{ROTULO_CATEGORIA_PROTOCOLO[oficial.categoria_protocolo]}</span>
                  <span className="selo">{oficial.forma}</span>
                </div>
                <h2>{oficial.titulo}</h2>
                <p className="ativo-descricao">{resumir(oficial.objetivo)}</p>
                <dl className="ativo-dados">
                  <div>
                    <dt>Ativos</dt>
                    <dd>{visiveis.join(", ")}{restantes > 0 ? ` +${restantes} ativos` : ""}</dd>
                  </div>
                  <div><dt>Duração</dt><dd>{oficial.duracao ?? "Não informada"}</dd></div>
                </dl>
                <div className="card-acoes">
                  <Link className="link-acao" href={`/bibliotecas/protocolos/${oficial.id}`}>
                    <ScrollText size={16} aria-hidden /> Ver protocolo completo
                  </Link>
                  <button
                    type="button"
                    className="botao-estrela ativa"
                    onClick={() => void removerFavorito(favorito.protocolo_id)}
                    aria-label={`Remover ${oficial.titulo} dos favoritos`}
                    title="Remover dos favoritos"
                  >
                    <Star size={19} aria-hidden fill="currentColor" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {formulario !== null && (
        <FormularioMeuProtocolo
          protocolo={formulario === "novo" ? null : formulario}
          ativosSugestao={ativosSugestao}
          onSalvar={salvar}
          onCancelar={() => setFormulario(null)}
        />
      )}

      {excluindo && (
        <div className="modal-fundo" role="dialog" aria-modal="true" aria-labelledby="titulo-excluir">
          <div className="modal-cartao modal-cartao-pequeno">
            <h2 id="titulo-excluir">Excluir protocolo?</h2>
            <p>
              “{excluindo.nome}” será apagado da sua conta e não poderá ser
              recuperado. Os protocolos oficiais da biblioteca não são afetados.
            </p>
            <div className="modal-rodape">
              <button
                type="button"
                className="botao-secundario"
                onClick={() => setExcluindo(null)}
                disabled={trabalhando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="botao-perigo"
                onClick={() => void confirmarExclusao()}
                disabled={trabalhando}
              >
                {trabalhando ? "Excluindo..." : "Excluir"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
