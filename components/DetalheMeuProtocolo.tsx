"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock3, Pencil, ScrollText, Trash2 } from "lucide-react";
import FormularioMeuProtocolo from "@/components/FormularioMeuProtocolo";
import {
  ROTULO_TIPO_MEU_PROTOCOLO,
  listaContraindicacoes,
  type AtivoSugestao,
  type DadosMeuProtocolo,
  type MeuProtocolo,
} from "@/lib/meus-protocolos";
import {
  atualizarMeuProtocolo,
  buscarMeuProtocolo,
  excluirMeuProtocolo,
} from "@/lib/meus-protocolos-dados";

/**
 * Página completa de um protocolo personalizado, buscado no Supabase
 * dela. Item com ativo_id liga para a ficha da biblioteca; texto livre
 * aparece sem link, como ela escreveu. Editar reabre o formulário
 * preenchido; excluir pede confirmação e volta para a aba.
 */
export default function DetalheMeuProtocolo({
  id,
  ativosSugestao,
}: {
  id: string;
  ativosSugestao: AtivoSugestao[];
}) {
  const router = useRouter();
  const [protocolo, setProtocolo] = useState<MeuProtocolo | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [editando, setEditando] = useState(false);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [trabalhando, setTrabalhando] = useState(false);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro("");
    try {
      setProtocolo(await buscarMeuProtocolo(id));
    } catch (e) {
      setErro(
        e instanceof Error
          ? `Não foi possível carregar o protocolo: ${e.message}`
          : "Não foi possível carregar o protocolo.",
      );
    } finally {
      setCarregando(false);
    }
  }, [id]);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  async function salvarEdicao(dados: DadosMeuProtocolo) {
    const atualizado = await atualizarMeuProtocolo(id, dados);
    setProtocolo(atualizado);
    setEditando(false);
  }

  async function confirmarExclusao() {
    setTrabalhando(true);
    setErro("");
    try {
      await excluirMeuProtocolo(id);
      router.push("/bibliotecas/protocolos?categoria=meus-protocolos");
    } catch (e) {
      setErro(
        e instanceof Error
          ? `Não foi possível excluir: ${e.message}`
          : "Não foi possível excluir o protocolo.",
      );
      setTrabalhando(false);
      setConfirmandoExclusao(false);
    }
  }

  const voltar = (
    <Link className="voltar" href="/bibliotecas/protocolos?categoria=meus-protocolos">
      <ArrowLeft size={17} aria-hidden /> Voltar para Meus Protocolos
    </Link>
  );

  if (carregando) {
    return (
      <div>
        {voltar}
        <p className="contador-resultados">Carregando seu protocolo...</p>
      </div>
    );
  }

  if (!protocolo) {
    return (
      <div>
        {voltar}
        <div className="estado-vazio">
          <ScrollText size={34} aria-hidden />
          <h2>Protocolo não encontrado</h2>
          <p>
            {erro ||
              "Este protocolo personalizado não existe na sua conta — pode ter sido excluído."}
          </p>
          {erro && (
            <button type="button" className="botao-secundario" onClick={() => void carregar()}>
              Tentar de novo
            </button>
          )}
        </div>
      </div>
    );
  }

  const contraindicacoes = listaContraindicacoes(protocolo.contraindicacoes);

  return (
    <div>
      {voltar}

      {erro && (
        <div className="mensagem-erro" role="alert"><p>{erro}</p></div>
      )}

      <div className="ficha-cabecalho">
        <div>
          <h1>{protocolo.nome}</h1>
          {protocolo.objetivo && <p className="descricao">{protocolo.objetivo}</p>}
        </div>
        <div className="ficha-selos">
          <span className="selo selo-categoria">{ROTULO_TIPO_MEU_PROTOCOLO[protocolo.tipo]}</span>
          {protocolo.forma && <span className="selo">{protocolo.forma}</span>}
          <span className="selo">Meu protocolo</span>
        </div>
      </div>

      <div className="card-acoes detalhe-acoes">
        <button type="button" className="botao-secundario" onClick={() => setEditando(true)}>
          <Pencil size={16} aria-hidden /> Editar
        </button>
        <button
          type="button"
          className="botao-secundario botao-secundario-perigo"
          onClick={() => setConfirmandoExclusao(true)}
        >
          <Trash2 size={16} aria-hidden /> Excluir
        </button>
      </div>

      <dl className="ficha-resumo">
        <div><dt>Objetivo</dt><dd>{protocolo.objetivo || "Não informado"}</dd></div>
        <div><dt>Modo de uso</dt><dd>{protocolo.modo_uso || "Não informado"}</dd></div>
        <div>
          <dt><Clock3 size={14} aria-hidden /> Duração total</dt>
          <dd>{protocolo.duracao || "Não informada"}</dd>
        </div>
      </dl>

      <section className="painel">
        <h2><ScrollText size={19} aria-hidden /> Ativos e dosagens ({protocolo.ativos.length})</h2>
        {protocolo.ativos.length === 0 ? (
          <p className="nao-informado">Nenhum ativo informado neste protocolo.</p>
        ) : (
          <>
            <p>Ativo ligado à biblioteca abre a ficha completa dele; item sem ficha fica marcado para sua revisão.</p>
            {[...new Set(protocolo.ativos.map((a) => a.bloco ?? ""))].map((bloco) => (
              <div key={bloco || "sem-bloco"}>
                {bloco && <h3>{bloco}</h3>}
                <ul className="composicao-lista">
                  {protocolo.ativos
                    .map((item, i) => ({ item, i }))
                    .filter(({ item }) => (item.bloco ?? "") === bloco)
                    .map(({ item, i }) => (
                      <li key={`${item.nome}-${i}`} className="composicao-item">
                        <span className="composicao-ativo">
                          {item.ativo_id ? (
                            <Link className="link-acao" href={`/bibliotecas/ativos/${item.ativo_id}`}>
                              {item.nome}
                            </Link>
                          ) : (
                            <span>
                              {item.nome}{" "}
                              <span className="selo">sem ficha na biblioteca</span>
                            </span>
                          )}
                          {(item.via || item.frequencia) && (
                            <span className="composicao-via">
                              {[item.via && `Via: ${item.via}`, item.frequencia && `Frequência: ${item.frequencia}`]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          )}
                          {item.alternativa && (
                            <span className="selo">
                              Alternativa OU: {item.alternativa} — escolha uma e apague as outras
                            </span>
                          )}
                          {item.observacao && (
                            <span className="composicao-nota">{item.observacao}</span>
                          )}
                        </span>
                        <span className="composicao-dose">{item.dose || "Dose a conferir"}</span>
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </>
        )}
      </section>

      <div className="ficha-grade">
        <section className="ficha-bloco">
          <h3>Descrição / observações</h3>
          {protocolo.descricao ? (
            <p>{protocolo.descricao}</p>
          ) : (
            <p className="nao-informado">Não informado.</p>
          )}
        </section>
        <section className="ficha-bloco">
          <h3>Contraindicações</h3>
          {contraindicacoes.length > 0 ? (
            <ul className="ficha-lista">
              {contraindicacoes.map((item, i) => <li key={`${item}-${i}`}>{item}</li>)}
            </ul>
          ) : (
            <p className="nao-informado">Não informado.</p>
          )}
        </section>
      </div>

      <div className="painel painel-prescrever">
        <button type="button" className="botao-primario" disabled>
          <ScrollText size={17} aria-hidden /> Prescrever
        </button>
        <span className="nota-honesta">A prescrição para pacientes entra em uma próxima etapa; por enquanto, este botão fica desativado.</span>
      </div>

      {editando && (
        <FormularioMeuProtocolo
          protocolo={protocolo}
          ativosSugestao={ativosSugestao}
          onSalvar={salvarEdicao}
          onCancelar={() => setEditando(false)}
        />
      )}

      {confirmandoExclusao && (
        <div className="modal-fundo" role="dialog" aria-modal="true" aria-labelledby="titulo-excluir-detalhe">
          <div className="modal-cartao modal-cartao-pequeno">
            <h2 id="titulo-excluir-detalhe">Excluir protocolo?</h2>
            <p>
              “{protocolo.nome}” será apagado da sua conta e não poderá ser
              recuperado. Os protocolos oficiais da biblioteca não são afetados.
            </p>
            <div className="modal-rodape">
              <button
                type="button"
                className="botao-secundario"
                onClick={() => setConfirmandoExclusao(false)}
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
