"use client";

import { useRef, useState } from "react";
import { Check, FileUp, Pencil, Play, RotateCcw, Trash2, X } from "lucide-react";
import { analisarNumero, formatarNumero, type ResultadoLancado } from "@/lib/fase-b";
import {
  analisarTextoLaudo,
  avisosItemExtraido,
  extrairTextoPdf,
  type ItemAuditoriaLaudo,
  type LaudoExtraido,
} from "@/lib/laudo-pdf";
import {
  confiancaDoTrecho,
  detectarTipoArquivo,
  ocrFoto,
  ocrPdfEscaneado,
  type ControleOcr,
  type OrigemLaudo,
  type ProgressoOcr,
} from "@/lib/laudo-ocr";
import {
  dataDoNomeArquivo,
  type ItemConferenciaLaudo,
  type MetaLaudoAnexo,
} from "@/lib/laudo-lote";
import { buscarMarcador } from "@/lib/marcadores";

export type AnexoAnalisado = {
  arquivoNome: string;
  laudo: LaudoExtraido;
  meta: MetaLaudoAnexo;
  conferencia: ItemConferenciaLaudo[];
};

type ArquivoNaFila = { id: string; arquivo: File; erro: string | null };

let sequenciaFila = 0;

/**
 * Anexar vários exames de uma vez: ela monta a fila (PDF, PDF
 * escaneado e fotos, de datas diferentes), remove o que não quiser
 * e só manda analisar depois de terminar de anexar. A leitura roda
 * neste navegador, arquivo a arquivo; cada um vira uma coleta com
 * conferência item a item na etapa Exame.
 */
export default function UploadLaudo({
  aoAnalisarAnexos,
}: {
  aoAnalisarAnexos: (anexos: AnexoAnalisado[]) => void;
}) {
  const [fila, setFila] = useState<ArquivoNaFila[]>([]);
  const [lendo, setLendo] = useState(false);
  const [arquivoAtual, setArquivoAtual] = useState<string | null>(null);
  const [progresso, setProgresso] = useState<ProgressoOcr | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const controleOcr = useRef<ControleOcr>({ cancelado: false });

  function adicionarArquivos(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    const novos = [...arquivos].map((arquivo) => ({
      id: `fila-${++sequenciaFila}`,
      arquivo,
      erro:
        detectarTipoArquivo(arquivo) === "outro"
          ? "Não é PDF nem foto (JPG, PNG ou WebP) — remova ou troque o arquivo."
          : null,
    }));
    setFila((atual) => [...atual, ...novos]);
    setAviso(null);
  }

  async function lerArquivo(arquivo: File): Promise<AnexoAnalisado> {
    const tipo = detectarTipoArquivo(arquivo);
    let texto: string;
    let origem: OrigemLaudo;
    let paginas = 1;
    let confianca: number | null = null;
    let palavras: { texto: string; confianca: number }[] = [];
    let passadas = 0;
    if (tipo === "imagem") {
      const ocr = await ocrFoto(arquivo, setProgresso, controleOcr.current);
      texto = ocr.texto;
      origem = "foto";
      paginas = ocr.paginas;
      confianca = ocr.confianca_media;
      palavras = ocr.palavras;
      passadas = ocr.passadas;
    } else {
      texto = await extrairTextoPdf(arquivo);
      origem = "pdf_texto";
      if (texto.replace(/\s/g, "").length < 40) {
        const ocr = await ocrPdfEscaneado(arquivo, setProgresso, controleOcr.current);
        texto = ocr.texto;
        origem = "pdf_escaneado";
        paginas = ocr.paginas;
        confianca = ocr.confianca_media;
        palavras = ocr.palavras;
      passadas = ocr.passadas;
      }
    }
    if (texto.replace(/\s/g, "").length < 40) {
      throw new Error(
        "Não consegui ler texto legível neste arquivo — a foto pode estar torta, borrada ou com sombra. Tente outra foto, com boa luz e página inteira enquadrada, ou lance manualmente.",
      );
    }
    const laudo = analisarTextoLaudo(texto);
    if (palavras.length) {
      for (const item of laudo.itens) {
        item.confianca = confiancaDoTrecho(palavras, item.trecho);
      }
    }
    return {
      arquivoNome: arquivo.name,
      laudo,
      meta: {
        arquivo_nome: arquivo.name,
        arquivo_tamanho_bytes: arquivo.size,
        origem,
        paginas,
        confianca_media: confianca,
        data_coleta_extraida: laudo.data_coleta,
        laboratorio_extraido: laudo.laboratorio,
        nao_reconhecidos: laudo.nao_reconhecidos,
        descartados: laudo.descartados,
        itens_reconhecidos: laudo.itens.length,
        passadas_ocr: passadas || undefined,
      },
      conferencia: laudo.itens.map((item) => ({
        item,
        valorTexto:
          item.valor !== null ? formatarNumero(item.valor) : (item.valor_texto ?? ""),
        unidade: item.unidade,
        decisao: "pendente" as const,
        arquivoNome: arquivo.name,
      })),
    };
  }

  async function analisarAnexos() {
    const validos = fila.filter((item) => !item.erro);
    if (!validos.length) return;
    setLendo(true);
    setAviso(null);
    controleOcr.current = { cancelado: false };
    const analisados: AnexoAnalisado[] = [];
    const falhas = new Map<string, string>();
    try {
      for (const item of validos) {
        if (controleOcr.current.cancelado) break;
        setArquivoAtual(item.arquivo.name);
        setProgresso(null);
        try {
          analisados.push(await lerArquivo(item.arquivo));
        } catch (e) {
          if (controleOcr.current.cancelado) break;
          falhas.set(
            item.id,
            e instanceof Error ? e.message : "Não foi possível ler este arquivo.",
          );
        }
      }
    } finally {
      setLendo(false);
      setArquivoAtual(null);
      setProgresso(null);
    }
    if (analisados.length) {
      aoAnalisarAnexos(analisados);
      const lidos = new Set(analisados.map((a) => a.arquivoNome));
      setFila((atual) =>
        atual
          .filter((item) => !lidos.has(item.arquivo.name) || falhas.has(item.id))
          .map((item) =>
            falhas.has(item.id) ? { ...item, erro: falhas.get(item.id) ?? null } : item,
          ),
      );
      setAviso(
        `${analisados.length} exame(s) lido(s) e viraram coletas abaixo, cada uma com sua data para conferir. Nada foi analisado nem salvo ainda: confira item a item em cada coleta.`,
      );
    } else if (controleOcr.current.cancelado) {
      setAviso("Leitura cancelada. Os arquivos continuam na fila para tentar de novo.");
    } else {
      setFila((atual) =>
        atual.map((item) =>
          falhas.has(item.id) ? { ...item, erro: falhas.get(item.id) ?? null } : item,
        ),
      );
    }
  }

  return (
    <section className="ficha-secao laudo-secao" aria-labelledby="laudo-titulo">
      <h3 id="laudo-titulo">Analisar um exame por vez</h3>
      <p className="form-dica">
        Anexe <strong>um exame</strong> — ou vários de uma vez, como atalho: eles entram
        numa fila e a conferência é <strong>um a um, em sequência</strong>, cada um com a
        sua cobertura (o que leu, o que faltou). PDF, PDF escaneado e foto (JPG, PNG ou
        WebP); no escaneado, a leitura focada faz passadas extras só nele. Monte a fila
        com calma, remova o que não quiser e só depois toque em{" "}
        <strong>Analisar anexos</strong>. A leitura acontece{" "}
        <strong>neste navegador</strong>, sem enviar a terceiros nem a IA externa, e os
        arquivos <strong>não ficam guardados</strong>. Cada exame vira uma coleta com data
        detectada (editável) e conferência item a item —{" "}
        <strong>nada entra sem você aceitar</strong>. Para a foto ler bem: boa luz, página
        inteira enquadrada, sem sombra e sem inclinar.
      </p>
      <label className="botao-secundario laudo-botao">
        <FileUp size={16} aria-hidden />
        Escolher PDFs ou fotos dos exames
        <input
          type="file"
          multiple
          accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          hidden
          disabled={lendo}
          onChange={(e) => {
            adicionarArquivos(e.target.files);
            e.target.value = "";
          }}
        />
      </label>

      {fila.length > 0 && (
        <>
          <ul className="laudo-fila">
            {fila.map((item) => {
              const dataNome = dataDoNomeArquivo(item.arquivo.name);
              return (
                <li key={item.id} className="laudo-fila-item">
                  <span>
                    <strong>{item.arquivo.name}</strong>{" "}
                    <span className="composicao-nota">
                      ({(item.arquivo.size / 1024 / 1024).toLocaleString("pt-BR", {
                        maximumFractionDigits: 1,
                      })}{" "}
                      MB
                      {dataNome
                        ? ` · data no nome: ${dataNome.split("-").reverse().join("/")}`
                        : ""}
                      )
                    </span>
                    {item.erro && <span className="laudo-fila-erro">{item.erro}</span>}
                  </span>
                  <button
                    type="button"
                    className="botao-icone botao-icone-perigo"
                    aria-label={`Remover ${item.arquivo.name} da fila`}
                    disabled={lendo}
                    onClick={() =>
                      setFila((atual) => atual.filter((f) => f.id !== item.id))
                    }
                  >
                    <Trash2 size={16} aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="painel-rodape">
            <span>
              {fila.length} arquivo(s) na fila. Pode anexar mais antes de analisar.
            </span>
            <button
              type="button"
              className="botao-primario"
              disabled={lendo || fila.every((item) => item.erro)}
              onClick={() => void analisarAnexos()}
            >
              <Play size={16} aria-hidden />
              {lendo ? "Lendo os exames..." : "Terminei de anexar — analisar"}
            </button>
          </div>
        </>
      )}

      {lendo && (
        <div className="laudo-progresso" role="status" aria-live="polite">
          <p className="form-dica">
            Lendo {arquivoAtual}
            {progresso
              ? ` — ${progresso.etapa}${progresso.totalPaginas > 1 ? `, página ${progresso.pagina} de ${progresso.totalPaginas}` : ""} (${progresso.percentual}%)`
              : ""}
            . A leitura acontece neste aparelho e pode levar alguns segundos por página.
          </p>
          {progresso && (
            <div
              className="laudo-progresso-barra"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progresso.percentual}
            >
              <span style={{ width: `${progresso.percentual}%` }} />
            </div>
          )}
          <button
            type="button"
            className="botao-secundario"
            onClick={() => {
              controleOcr.current.cancelado = true;
            }}
          >
            <X size={16} aria-hidden /> Cancelar leitura
          </button>
        </div>
      )}
      {aviso && (
        <div className="aviso" role="status">
          <p>{aviso}</p>
        </div>
      )}
    </section>
  );
}

/**
 * Conferência item a item de uma coleta vinda de anexo: cada item ao
 * lado da linha lida, editável; só entra o que ela aceitar, um a um.
 */
export function ConferenciaLaudo({
  conferencia,
  marcadoresJaLancados,
  aoAtualizar,
  aoAceitar,
  aoRegistrarAuditoria,
  aoCorrigirAceito,
  aoReabrir,
}: {
  conferencia: ItemConferenciaLaudo[];
  marcadoresJaLancados: string[];
  aoAtualizar: (conferencia: ItemConferenciaLaudo[]) => void;
  aoAceitar: (resultado: ResultadoLancado) => void;
  aoRegistrarAuditoria: (item: ItemAuditoriaLaudo) => void;
  /** Corrigir valor/unidade de item já aceito, sem perder os demais. */
  aoCorrigirAceito: (resultado: ResultadoLancado, valorTexto: string) => void;
  /** Voltar o item para a conferência (aceito ou recusado). */
  aoReabrir: (marcadorId: string) => void;
}) {
  function atualizar(id: string, mudanca: Partial<ItemConferenciaLaudo>) {
    aoAtualizar(
      conferencia.map((c) => (c.item.id === id ? { ...c, ...mudanca } : c)),
    );
  }

  function decidir(itemConferencia: ItemConferenciaLaudo, aceitar: boolean) {
    const { item } = itemConferencia;
    const marcador = buscarMarcador(item.marcador_id);
    if (!marcador) return;
    const valorEditado =
      marcador.tipo_resultado === "quantitativo"
        ? analisarNumero(itemConferencia.valorTexto)
        : null;
    const confirmado = aceitar
      ? {
          valor: valorEditado,
          valor_texto:
            marcador.tipo_resultado === "quantitativo"
              ? null
              : itemConferencia.valorTexto.trim() || null,
          unidade: itemConferencia.unidade.trim() || marcador.unidade_padrao,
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
      observacoes: item.observacoes,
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

  const pendentes = conferencia.filter((c) => c.decisao === "pendente").length;

  return (
    <>
      <p className="form-dica">
        {conferencia.length} item(ns) reconhecido(s) no banco de marcadores
        {pendentes > 0
          ? ` · ${pendentes} aguardando sua decisão`
          : " · todos decididos"}
        . Confira cada valor ao lado da linha lida, principalmente os avisados como baixa
        confiança ou unidade inferida.
      </p>
      <ul className="laudo-itens">
        {conferencia.map((itemConferencia) => {
          const { item } = itemConferencia;
          const marcador = buscarMarcador(item.marcador_id);
          if (!marcador) return null;
          const valorEditado =
            marcador.tipo_resultado === "quantitativo"
              ? analisarNumero(itemConferencia.valorTexto)
              : null;
          const jaLancadoPorOutro =
            itemConferencia.decisao !== "aceito" &&
            marcadoresJaLancados.includes(item.marcador_id);
          const avisos = avisosItemExtraido(
            item,
            valorEditado,
            itemConferencia.unidade,
            jaLancadoPorOutro ? marcadoresJaLancados : [],
          );
          const duplicado = jaLancadoPorOutro;
          const valorInvalido =
            marcador.tipo_resultado === "quantitativo" && valorEditado === null;
          return (
            <li
              key={item.id}
              className={`laudo-item laudo-item-${itemConferencia.decisao}`}
            >
              <div className="laudo-item-cabecalho">
                <strong>{marcador.nome}</strong>
                <span className="composicao-nota">
                  {marcador.grupo} · lido como “{item.nome_extraido}”
                  {item.referencia_laudo
                    ? ` · referência no laudo: ${item.referencia_laudo}`
                    : ""}
                </span>
                {itemConferencia.decisao === "aceito" && (
                  <span className="selo">
                    <Check size={14} aria-hidden /> Aceito e lançado
                  </span>
                )}
                {itemConferencia.decisao === "recusado" && (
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
                    value={itemConferencia.valorTexto}
                    disabled={itemConferencia.decisao === "recusado"}
                    onChange={(e) =>
                      atualizar(item.id, { valorTexto: e.target.value })
                    }
                  />
                </label>
                <label className="filtro">
                  <span>Unidade</span>
                  <input
                    type="text"
                    value={itemConferencia.unidade}
                    disabled={itemConferencia.decisao === "recusado"}
                    onChange={(e) => atualizar(item.id, { unidade: e.target.value })}
                  />
                </label>
                {itemConferencia.decisao === "pendente" && (
                  <>
                    <button
                      type="button"
                      className="botao-primario"
                      disabled={duplicado || valorInvalido}
                      title={
                        duplicado
                          ? "Já lançado nesta coleta: remova o anterior para trocar"
                          : valorInvalido
                            ? "Confira o valor antes de aceitar"
                            : undefined
                      }
                      onClick={() => decidir(itemConferencia, true)}
                    >
                      <Check size={16} aria-hidden /> Aceitar e lançar
                    </button>
                    <button
                      type="button"
                      className="botao-secundario"
                      onClick={() => decidir(itemConferencia, false)}
                    >
                      <X size={16} aria-hidden /> Recusar
                    </button>
                  </>
                )}
                {itemConferencia.decisao === "aceito" && (
                  <>
                    <button
                      type="button"
                      className="botao-primario"
                      disabled={valorInvalido}
                      title={valorInvalido ? "Confira o valor antes de salvar a correção" : undefined}
                      onClick={() =>
                        aoCorrigirAceito(
                          {
                            marcador_id: item.marcador_id,
                            valor: valorEditado,
                            valor_texto:
                              marcador.tipo_resultado === "quantitativo"
                                ? null
                                : itemConferencia.valorTexto.trim() || null,
                            unidade:
                              itemConferencia.unidade.trim() ||
                              marcador.unidade_padrao,
                          },
                          itemConferencia.valorTexto,
                        )
                      }
                    >
                      <Pencil size={16} aria-hidden /> Editar aceito — salvar correção
                    </button>
                    <button
                      type="button"
                      className="botao-secundario"
                      onClick={() => aoReabrir(item.marcador_id)}
                    >
                      <RotateCcw size={16} aria-hidden /> Reabrir item
                    </button>
                  </>
                )}
                {itemConferencia.decisao === "recusado" && (
                  <button
                    type="button"
                    className="botao-secundario"
                    onClick={() => aoReabrir(item.marcador_id)}
                  >
                    <RotateCcw size={16} aria-hidden /> Reabrir item
                  </button>
                )}
              </div>
              {itemConferencia.decisao === "aceito" && (
                <p className="form-dica">
                  Aceito não é definitivo: corrija o valor/unidade aqui e toque em
                  “Editar aceito — salvar correção”, ou reabra o item para decidir de
                  novo. Na lista “Resultados aceitos e lançados”, acima, cada linha
                  também tem Editar aceito, Reabrir e Remover. A correção fica
                  registrada na auditoria.
                </p>
              )}
              {avisos.map((aviso) => (
                <div key={aviso} className="aviso aviso-atencao" role="alert">
                  <p>{aviso}</p>
                </div>
              ))}
            </li>
          );
        })}
      </ul>
    </>
  );
}
