"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { rotuloVia } from "@/lib/texto";
import {
  ROTULO_TIPO_MEU_PROTOCOLO,
  TIPOS_MEU_PROTOCOLO,
  itemVazio,
  prepararParaSalvar,
  sugerirAtivos,
  validarMeuProtocolo,
  type AtivoSugestao,
  type DadosMeuProtocolo,
  type ItemMeuProtocolo,
  type MeuProtocolo,
  type TipoMeuProtocolo,
} from "@/lib/meus-protocolos";

function dadosIniciais(protocolo?: MeuProtocolo | null): DadosMeuProtocolo {
  if (!protocolo) {
    return {
      nome: "",
      tipo: "oral",
      objetivo: "",
      duracao: "",
      forma: "",
      ativos: [itemVazio()],
      modo_uso: "",
      descricao: "",
      contraindicacoes: "",
    };
  }
  return {
    nome: protocolo.nome,
    tipo: protocolo.tipo,
    objetivo: protocolo.objetivo ?? "",
    duracao: protocolo.duracao ?? "",
    forma: protocolo.forma ?? "",
    ativos: protocolo.ativos.length > 0 ? protocolo.ativos : [itemVazio()],
    modo_uso: protocolo.modo_uso ?? "",
    descricao: protocolo.descricao ?? "",
    contraindicacoes: protocolo.contraindicacoes ?? "",
  };
}

/**
 * Formulário "Novo protocolo personalizado" (também usado para editar),
 * nos campos do print de referência: Nome*, Tipo, Objetivo, Duração,
 * Forma, Ativos/Doses (Nome/Dose/Via/Frequência, adicionar e remover
 * linha), Modo de uso, Descrição/observações e Contraindicações.
 * Ao digitar o nome do ativo, sugere apresentações da biblioteca e
 * guarda o ativo_id da escolhida, sem impedir texto livre.
 */
export default function FormularioMeuProtocolo({
  protocolo,
  ativosSugestao,
  onSalvar,
  onCancelar,
}: {
  /** Protocolo existente para editar; null/ausente = novo. */
  protocolo?: MeuProtocolo | null;
  ativosSugestao: AtivoSugestao[];
  onSalvar: (dados: DadosMeuProtocolo) => Promise<void>;
  onCancelar: () => void;
}) {
  const [dados, setDados] = useState<DadosMeuProtocolo>(() => dadosIniciais(protocolo));
  const [erros, setErros] = useState<string[]>([]);
  const [erroSalvar, setErroSalvar] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [linhaSugerindo, setLinhaSugerindo] = useState<number | null>(null);

  const sugestoes = useMemo(() => {
    if (linhaSugerindo === null) return [];
    const item = dados.ativos[linhaSugerindo];
    if (!item || item.ativo_id) return [];
    return sugerirAtivos(item.nome, ativosSugestao);
  }, [linhaSugerindo, dados.ativos, ativosSugestao]);

  function alterar<K extends keyof DadosMeuProtocolo>(campo: K, valor: DadosMeuProtocolo[K]) {
    setDados((atual) => ({ ...atual, [campo]: valor }));
  }

  function alterarItem(indice: number, mudanca: Partial<ItemMeuProtocolo>) {
    setDados((atual) => ({
      ...atual,
      ativos: atual.ativos.map((item, i) => (i === indice ? { ...item, ...mudanca } : item)),
    }));
  }

  function digitarNomeAtivo(indice: number, nome: string) {
    // Editou o nome depois de escolher uma sugestão: solta o vínculo,
    // para o link nunca apontar para um ativo diferente do escrito.
    alterarItem(indice, { nome, ativo_id: null });
    setLinhaSugerindo(indice);
  }

  function escolherSugestao(indice: number, sugestao: AtivoSugestao) {
    alterarItem(indice, { nome: sugestao.nome, ativo_id: sugestao.id });
    setLinhaSugerindo(null);
  }

  async function salvar() {
    const problemas = validarMeuProtocolo(dados);
    setErros(problemas);
    setErroSalvar("");
    if (problemas.length > 0) return;
    setSalvando(true);
    try {
      await onSalvar(prepararParaSalvar(dados));
    } catch (erro) {
      setErroSalvar(
        erro instanceof Error
          ? `Não foi possível salvar: ${erro.message}`
          : "Não foi possível salvar. Tente de novo.",
      );
      setSalvando(false);
    }
  }

  return (
    <div className="modal-fundo" role="dialog" aria-modal="true" aria-labelledby="titulo-form-protocolo">
      <div className="modal-cartao">
        <div className="modal-cabecalho">
          <div>
            <h2 id="titulo-form-protocolo">
              {protocolo ? "Editar protocolo personalizado" : "Novo protocolo personalizado"}
            </h2>
            <p>Crie seu próprio protocolo e salve para reutilizar depois.</p>
          </div>
          <button type="button" className="botao-icone" onClick={onCancelar} aria-label="Fechar">
            <X size={20} aria-hidden />
          </button>
        </div>

        {erros.length > 0 && (
          <div className="mensagem-erro" role="alert">
            {erros.map((erro) => <p key={erro}>{erro}</p>)}
          </div>
        )}
        {erroSalvar && (
          <div className="mensagem-erro" role="alert"><p>{erroSalvar}</p></div>
        )}

        <div className="form-grade">
          <label className="filtro">
            <span>Nome *</span>
            <input
              type="text"
              value={dados.nome}
              onChange={(e) => alterar("nome", e.target.value)}
              placeholder="Ex.: Protocolo emagrecimento"
              autoFocus
            />
          </label>
          <label className="filtro">
            <span>Tipo</span>
            <select
              value={dados.tipo}
              onChange={(e) => alterar("tipo", e.target.value as TipoMeuProtocolo)}
            >
              {TIPOS_MEU_PROTOCOLO.map((tipo) => (
                <option key={tipo} value={tipo}>{ROTULO_TIPO_MEU_PROTOCOLO[tipo]}</option>
              ))}
            </select>
          </label>
          <label className="filtro form-largo">
            <span>Objetivo</span>
            <input
              type="text"
              value={dados.objetivo}
              onChange={(e) => alterar("objetivo", e.target.value)}
              placeholder="Ex.: Perda de gordura"
            />
          </label>
          <label className="filtro">
            <span>Duração</span>
            <input
              type="text"
              value={dados.duracao}
              onChange={(e) => alterar("duracao", e.target.value)}
              placeholder="Ex.: 12 semanas"
            />
          </label>
          <label className="filtro">
            <span>Forma</span>
            <input
              type="text"
              value={dados.forma}
              onChange={(e) => alterar("forma", e.target.value)}
              placeholder="Ex.: Cápsula, SC..."
            />
          </label>
        </div>

        <div className="form-ativos-cabecalho">
          <strong>Ativos / Doses</strong>
          <button
            type="button"
            className="botao-secundario"
            onClick={() => alterar("ativos", [...dados.ativos, itemVazio()])}
          >
            <Plus size={16} aria-hidden /> Adicionar
          </button>
        </div>
        <p className="form-dica">
          Comece a digitar o nome e escolha uma apresentação da biblioteca para
          ligar o item à ficha do ativo — ou escreva livremente, se preferir.
        </p>

        <div className="form-ativos">
          {dados.ativos.map((item, indice) => (
            <div className="form-ativo-linha" key={indice}>
              <span className="form-ativo-nome">
                <input
                  type="text"
                  value={item.nome}
                  onChange={(e) => digitarNomeAtivo(indice, e.target.value)}
                  onFocus={() => setLinhaSugerindo(indice)}
                  onBlur={() => window.setTimeout(() => setLinhaSugerindo(null), 150)}
                  placeholder="Nome"
                  aria-label={`Nome do ativo ${indice + 1}`}
                />
                {item.ativo_id ? (
                  <span className="selo form-ativo-ligado">ligado à ficha da biblioteca</span>
                ) : (
                  item.nome.trim() && (
                    <span className="selo">sem ficha na biblioteca</span>
                  )
                )}
                {item.bloco && <span className="selo">{item.bloco}</span>}
                {item.alternativa && (
                  <span className="selo">
                    Alternativa OU: {item.alternativa} — escolha uma e apague as outras
                  </span>
                )}
                {item.observacao && (
                  <span className="composicao-nota">{item.observacao}</span>
                )}
                {linhaSugerindo === indice && sugestoes.length > 0 && (
                  <span className="sugestoes" role="listbox" aria-label="Sugestões da biblioteca">
                    {sugestoes.map((sugestao) => (
                      <button
                        key={sugestao.id}
                        type="button"
                        role="option"
                        aria-selected={false}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => escolherSugestao(indice, sugestao)}
                      >
                        <strong>{sugestao.nome}</strong>
                        <span>
                          apresentação {rotuloVia(sugestao.via).toLowerCase()}
                          {sugestao.dose_tipica ? ` · dose típica na ficha: ${sugestao.dose_tipica}` : ""}
                        </span>
                      </button>
                    ))}
                  </span>
                )}
              </span>
              <input
                type="text"
                value={item.dose}
                onChange={(e) => alterarItem(indice, { dose: e.target.value })}
                placeholder="Dose"
                aria-label={`Dose do ativo ${indice + 1}`}
              />
              <input
                type="text"
                value={item.via}
                onChange={(e) => alterarItem(indice, { via: e.target.value })}
                placeholder="Via"
                aria-label={`Via do ativo ${indice + 1}`}
              />
              <input
                type="text"
                value={item.frequencia}
                onChange={(e) => alterarItem(indice, { frequencia: e.target.value })}
                placeholder="Frequência"
                aria-label={`Frequência do ativo ${indice + 1}`}
              />
              <button
                type="button"
                className="botao-icone botao-icone-perigo"
                onClick={() =>
                  alterar(
                    "ativos",
                    dados.ativos.length > 1
                      ? dados.ativos.filter((_, i) => i !== indice)
                      : [itemVazio()],
                  )
                }
                aria-label={`Remover ativo ${indice + 1}`}
              >
                <Trash2 size={17} aria-hidden />
              </button>
            </div>
          ))}
        </div>

        <div className="form-grade">
          <label className="filtro form-largo">
            <span>Modo de uso</span>
            <textarea
              value={dados.modo_uso}
              onChange={(e) => alterar("modo_uso", e.target.value)}
              rows={3}
            />
          </label>
          <label className="filtro form-largo">
            <span>Descrição / observações</span>
            <textarea
              value={dados.descricao}
              onChange={(e) => alterar("descricao", e.target.value)}
              rows={3}
            />
          </label>
          <label className="filtro form-largo">
            <span>Contraindicações (separe por vírgula)</span>
            <input
              type="text"
              value={dados.contraindicacoes}
              onChange={(e) => alterar("contraindicacoes", e.target.value)}
            />
          </label>
        </div>

        <div className="modal-rodape">
          <button type="button" className="botao-secundario" onClick={onCancelar} disabled={salvando}>
            Cancelar
          </button>
          <button type="button" className="botao-primario" onClick={salvar} disabled={salvando}>
            {salvando ? "Salvando..." : "Salvar"}
          </button>
        </div>
      </div>
    </div>
  );
}
