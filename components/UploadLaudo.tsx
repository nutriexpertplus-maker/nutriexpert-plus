"use client";

import { useState } from "react";
import { Check, FileUp, X } from "lucide-react";
import { analisarNumero, formatarNumero, type ResultadoLancado } from "@/lib/fase-b";
import {
  analisarTextoLaudo,
  avisosItemExtraido,
  extrairTextoPdf,
  type ItemAuditoriaLaudo,
  type ItemExtraidoLaudo,
  type LaudoExtraido,
} from "@/lib/laudo-pdf";
import { buscarMarcador } from "@/lib/marcadores";

type Decisao = "pendente" | "aceito" | "recusado";

type ItemConferencia = {
  item: ItemExtraidoLaudo;
  valorTexto: string;
  unidade: string;
  decisao: Decisao;
};

/**
 * Upload do PDF do laudo com conferência obrigatória item a item
 * (Fase 2 do relatório comparativo).
 *
 * - A extração roda neste navegador: o arquivo não vai para
 *   terceiros nem para IA externa, e não fica guardado — só nesta
 *   sessão de conferência (declarado na tela).
 * - Cada item aparece ao lado da linha do laudo, editável; só entra
 *   na análise o que ela aceitar, um a um.
 * - Não reconhecidos ficam listados para lançamento manual.
 */
export default function UploadLaudo({
  marcadoresJaLancados,
  dataColetaAtual,
  aoAceitar,
  aoRegistrarAuditoria,
  aoSugerirColeta,
  aoCarregarLaudo,
}: {
  marcadoresJaLancados: string[];
  dataColetaAtual: string;
  aoAceitar: (resultado: ResultadoLancado) => void;
  aoRegistrarAuditoria: (item: ItemAuditoriaLaudo) => void;
  aoSugerirColeta: (dataColeta: string | null, laboratorio: string | null) => void;
  aoCarregarLaudo: (meta: {
    arquivo_nome: string;
    arquivo_tamanho_bytes: number;
    data_coleta_extraida: string | null;
    laboratorio_extraido: string | null;
    nao_reconhecidos: string[];
  }) => void;
}) {
  const [lendo, setLendo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [arquivoNome, setArquivoNome] = useState<string | null>(null);
  const [laudo, setLaudo] = useState<LaudoExtraido | null>(null);
  const [itens, setItens] = useState<ItemConferencia[]>([]);

  async function aoEscolherArquivo(arquivo: File | undefined) {
    if (!arquivo) return;
    setLendo(true);
    setErro(null);
    setLaudo(null);
    setItens([]);
    try {
      const texto = await extrairTextoPdf(arquivo);
      if (texto.replace(/\s/g, "").length < 40) {
        setArquivoNome(arquivo.name);
        setErro(
          "Não encontrei texto legível neste PDF — ele parece escaneado ou foto. Nesta fase lemos PDF com texto selecionável; lance os resultados manualmente abaixo, sem perder nada.",
        );
        return;
      }
      const extraido = analisarTextoLaudo(texto);
      setArquivoNome(arquivo.name);
      setLaudo(extraido);
      setItens(
        extraido.itens.map((item) => ({
          item,
          valorTexto:
            item.valor !== null ? formatarNumero(item.valor) : (item.valor_texto ?? ""),
          unidade: item.unidade,
          decisao: "pendente" as Decisao,
        })),
      );
      aoSugerirColeta(extraido.data_coleta, extraido.laboratorio);
      aoCarregarLaudo({
        arquivo_nome: arquivo.name,
        arquivo_tamanho_bytes: arquivo.size,
        data_coleta_extraida: extraido.data_coleta,
        laboratorio_extraido: extraido.laboratorio,
        nao_reconhecidos: extraido.nao_reconhecidos,
      });
    } catch (e) {
      setErro(
        e instanceof Error
          ? e.message
          : "Não foi possível ler este PDF. Confira o arquivo ou lance manualmente.",
      );
    } finally {
      setLendo(false);
    }
  }

  function atualizar(id: string, mudanca: Partial<ItemConferencia>) {
    setItens((atual) =>
      atual.map((i) => (i.item.id === id ? { ...i, ...mudanca } : i)),
    );
  }

  function decidir(conferencia: ItemConferencia, aceitar: boolean) {
    const { item } = conferencia;
    const marcador = buscarMarcador(item.marcador_id);
    if (!marcador) return;
    const valorEditado =
      marcador.tipo_resultado === "quantitativo"
        ? analisarNumero(conferencia.valorTexto)
        : null;
    const confirmado = aceitar
      ? {
          valor: valorEditado,
          valor_texto:
            marcador.tipo_resultado === "quantitativo"
              ? null
              : conferencia.valorTexto.trim() || null,
          unidade: conferencia.unidade.trim() || marcador.unidade_padrao,
        }
      : null;
    const corrigido =
      confirmado !== null &&
      (confirmado.valor !== item.valor ||
        confirmado.valor_texto !== item.valor_texto ||
        confirmado.unidade !== item.unidade);
    aoRegistrarAuditoria({
      marcador_id: item.marcador_id,
      nome_extraido: item.nome_extraido,
      trecho: item.trecho,
      extraido: {
        valor: item.valor,
        valor_texto: item.valor_texto,
        unidade: item.unidade,
      },
      confirmado,
      decisao: aceitar ? (corrigido ? "aceito_corrigido" : "aceito") : "recusado",
      referencia_laudo: item.referencia_laudo,
    });
    if (aceitar && confirmado) {
      aoAceitar({
        marcador_id: item.marcador_id,
        valor: confirmado.valor,
        valor_texto: confirmado.valor_texto,
        unidade: confirmado.unidade,
      });
    }
    atualizar(item.id, { decisao: aceitar ? "aceito" : "recusado" });
  }

  const pendentes = itens.filter((i) => i.decisao === "pendente").length;

  return (
    <section className="ficha-secao laudo-secao" aria-labelledby="laudo-titulo">
      <h3 id="laudo-titulo">Anexar PDF do laudo — conferência item a item</h3>
      <p className="form-dica">
        A leitura acontece <strong>neste navegador</strong>: o arquivo não é enviado a
        terceiros nem a IA externa e <strong>não fica guardado</strong> — vale só para
        esta conferência. Cada item extraído aparece ao lado da linha do laudo;{" "}
        <strong>nada entra na análise sem você aceitar, um a um</strong>. PDF escaneado
        ou foto ainda não é lido: nesse caso, lance manualmente.
      </p>
      <label className="botao-secundario laudo-botao">
        <FileUp size={16} aria-hidden />
        {lendo ? "Lendo o PDF..." : "Escolher PDF do laudo"}
        <input
          type="file"
          accept="application/pdf,.pdf"
          hidden
          disabled={lendo}
          onChange={(e) => void aoEscolherArquivo(e.target.files?.[0])}
        />
      </label>
      {arquivoNome && <p className="form-dica">Arquivo: {arquivoNome}</p>}
      {erro && (
        <div className="aviso aviso-atencao" role="alert">
          <p>{erro}</p>
        </div>
      )}

      {laudo && (
        <>
          <p className="form-dica">
            {laudo.itens.length} item(ns) reconhecido(s) nos 92 marcadores
            {pendentes > 0 ? ` · ${pendentes} aguardando sua decisão` : " · todos decididos"}.
            {laudo.data_coleta
              ? ` Data da coleta lida no laudo: ${laudo.data_coleta.split("-").reverse().join("/")}${dataColetaAtual && dataColetaAtual !== laudo.data_coleta ? " — diferente da data preenchida acima, confira qual vale" : ""}.`
              : " Data da coleta não encontrada no laudo: preencha no campo acima."}
            {laudo.laboratorio ? ` Laboratório lido: ${laudo.laboratorio}.` : ""}
          </p>

          <ul className="laudo-itens">
            {itens.map((conferencia) => {
              const { item } = conferencia;
              const marcador = buscarMarcador(item.marcador_id);
              if (!marcador) return null;
              const valorEditado =
                marcador.tipo_resultado === "quantitativo"
                  ? analisarNumero(conferencia.valorTexto)
                  : null;
              const avisos = avisosItemExtraido(
                item,
                valorEditado,
                conferencia.unidade,
                marcadoresJaLancados,
              );
              const duplicado = marcadoresJaLancados.includes(item.marcador_id);
              const valorInvalido =
                marcador.tipo_resultado === "quantitativo" && valorEditado === null;
              return (
                <li
                  key={item.id}
                  className={`laudo-item laudo-item-${conferencia.decisao}`}
                >
                  <div className="laudo-item-cabecalho">
                    <strong>{marcador.nome}</strong>
                    <span className="composicao-nota">
                      {marcador.grupo} · lido como “{item.nome_extraido}”
                      {item.referencia_laudo
                        ? ` · referência no laudo: ${item.referencia_laudo}`
                        : ""}
                    </span>
                    {conferencia.decisao === "aceito" && (
                      <span className="selo">
                        <Check size={14} aria-hidden /> Aceito e lançado
                      </span>
                    )}
                    {conferencia.decisao === "recusado" && (
                      <span className="selo selo-neutro">Recusado</span>
                    )}
                  </div>
                  <p className="laudo-trecho">
                    Linha do laudo: <code>{item.trecho}</code>
                  </p>
                  <div className="lancamento-linha">
                    <label className="filtro">
                      <span>
                        {marcador.tipo_resultado === "quantitativo"
                          ? "Valor conferido"
                          : "Resultado conferido"}
                      </span>
                      <input
                        type="text"
                        inputMode={
                          marcador.tipo_resultado === "quantitativo" ? "decimal" : "text"
                        }
                        value={conferencia.valorTexto}
                        disabled={conferencia.decisao !== "pendente"}
                        onChange={(e) =>
                          atualizar(item.id, { valorTexto: e.target.value })
                        }
                      />
                    </label>
                    <label className="filtro">
                      <span>Unidade</span>
                      <input
                        type="text"
                        value={conferencia.unidade}
                        disabled={conferencia.decisao !== "pendente"}
                        onChange={(e) =>
                          atualizar(item.id, { unidade: e.target.value })
                        }
                      />
                    </label>
                    {conferencia.decisao === "pendente" && (
                      <>
                        <button
                          type="button"
                          className="botao-primario"
                          disabled={duplicado || valorInvalido}
                          title={
                            duplicado
                              ? "Já lançado nesta análise: remova o anterior para trocar"
                              : valorInvalido
                                ? "Confira o valor antes de aceitar"
                                : undefined
                          }
                          onClick={() => decidir(conferencia, true)}
                        >
                          <Check size={16} aria-hidden /> Aceitar e lançar
                        </button>
                        <button
                          type="button"
                          className="botao-secundario"
                          onClick={() => decidir(conferencia, false)}
                        >
                          <X size={16} aria-hidden /> Recusar
                        </button>
                      </>
                    )}
                  </div>
                  {avisos.map((aviso) => (
                    <div key={aviso} className="aviso aviso-atencao" role="alert">
                      <p>{aviso}</p>
                    </div>
                  ))}
                </li>
              );
            })}
          </ul>

          {laudo.nao_reconhecidos.length > 0 && (
            <div className="laudo-nao-reconhecidos">
              <h4>Não reconhecidos ({laudo.nao_reconhecidos.length}) — lance manualmente</h4>
              <p className="form-dica">
                Estas linhas têm cara de resultado, mas não casaram com os 92 marcadores.
                Nada foi chutado: confira no laudo e lance pela busca abaixo se fizer
                parte da análise.
              </p>
              <ul className="ficha-lista">
                {laudo.nao_reconhecidos.map((linha, indice) => (
                  <li key={`${indice}-${linha}`}>
                    <code>{linha}</code>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
