"use client";

import { useMemo, useState } from "react";
import { FileDown, Mail, MessageCircle, RefreshCw, Save } from "lucide-react";
import ConfigDocumentoForm from "@/components/ConfigDocumento";
import { formatarData, type Analise, type Paciente, type ResultadoAnalise } from "@/lib/fase-b";
import {
  gerarRelatorioModelo,
  mesclarRegeneracao,
  preencherSecoesRelatorio,
  montarMensagemCompartilhamento,
  secoesEditadasManualmente,
  SECOES_RELATORIO_MODELO,
  type ConfigDocumento,
  type RelatorioModeloSalvo,
  type SecaoRelatorioModelo,
  type SecoesRelatorioModelo,
} from "@/lib/relatorio-modelo";
import { salvarRelatorioModelo } from "@/lib/fase-b-dados";

type Props = {
  paciente: Paciente;
  analise: Analise;
  analises: Analise[];
  resultados: ResultadoAnalise[];
  config: ConfigDocumento;
  aoSalvarConfig: (config: ConfigDocumento) => void;
  aoSalvarPaciente: (paciente: Paciente) => void;
  /** relatorio = só leitura simples; demais = aba de edição aberta. */
  abaEdicao?: string;
};

function paragrafos(texto: string) {
  return texto
    .split("\n")
    .map((linha) => linha.trimEnd())
    .filter((linha, indice, todas) => linha.trim() || (indice > 0 && todas[indice - 1].trim()))
    .map((linha, indice) =>
      linha.trim() ? (
        <p key={indice} className={linha.startsWith("- ") ? "relatorio-modelo-item" : undefined}>
          {linha}
        </p>
      ) : null,
    );
}

/**
 * Relatório modelo editável (Fase 3): texto por seções gerado por
 * regras sobre números confirmados, tabela evolutiva travada nos
 * dados, PDF pela impressão do navegador e compartilhamento que só
 * abre a mensagem pronta — nada é enviado sozinho.
 */
export default function RelatorioModelo(props: Props) {
  const gerado = useMemo(
    () =>
      gerarRelatorioModelo({
        paciente: props.paciente,
        analise: props.analise,
        analises: props.analises,
        resultados: props.resultados,
      }),
    [props.paciente, props.analise, props.analises, props.resultados],
  );

  const salvoInicial = useMemo(
    () =>
      props.paciente.anamnese?.relatorios_modelo?.find(
        (r) => r.analise_id === props.analise.id,
      ) ?? null,
    // Só o valor de entrada: depois quem manda é o estado local.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [props.analise.id],
  );

  const [secoes, setSecoes] = useState<SecoesRelatorioModelo>(
    preencherSecoesRelatorio(salvoInicial?.secoes, gerado.secoesBase),
  );
  const [base, setBase] = useState<SecoesRelatorioModelo>(
    preencherSecoesRelatorio(salvoInicial?.secoes_base, gerado.secoesBase),
  );
  const [versao, setVersao] = useState(salvoInicial?.versao ?? 0);
  const [emissoes, setEmissoes] = useState(salvoInicial?.emissoes ?? []);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmandoDoZero, setConfirmandoDoZero] = useState(false);

  const editadas = secoesEditadasManualmente({ secoes, secoes_base: base });
  const aba = props.abaEdicao ?? "resumo";
  const secoesDaAba: Record<string, string[]> = {
    resumo: ["alertas", "analise_integrada", "pontos_medica", "reavaliacao"],
    plano: ["plano_alimentar"],
    suplementacao: ["sugestoes_suplementacao"],
    injetaveis: ["injetaveis"],
    peptideos: ["peptideos"],
  };
  const mostrarEditor = aba !== "relatorio" && aba !== "marcadores" && aba !== "detalhes";
  const coletas = gerado.comparativo.coletas;

  function montarSalvo(
    novasSecoes: SecoesRelatorioModelo,
    novaBase: SecoesRelatorioModelo,
    novasEmissoes = emissoes,
    novaVersao = versao + 1,
  ): RelatorioModeloSalvo {
    const agora = new Date().toISOString();
    return {
      analise_id: props.analise.id,
      versao: novaVersao,
      gerado_em: salvoInicial?.gerado_em ?? agora,
      atualizado_em: agora,
      secoes_base: novaBase,
      secoes: novasSecoes,
      emissoes: novasEmissoes,
    };
  }

  async function salvar(
    novasSecoes = secoes,
    novaBase = base,
    novasEmissoes = emissoes,
    mensagem = "Alterações salvas no seu Supabase.",
  ) {
    setSalvando(true);
    setErro(null);
    setAviso(null);
    try {
      const modelo = montarSalvo(novasSecoes, novaBase, novasEmissoes);
      const paciente = await salvarRelatorioModelo(props.paciente.id, modelo);
      props.aoSalvarPaciente(paciente);
      setSecoes(novasSecoes);
      setBase(novaBase);
      setEmissoes(novasEmissoes);
      setVersao(modelo.versao);
      setAviso(mensagem);
      return modelo;
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar o relatório modelo.");
      return null;
    } finally {
      setSalvando(false);
    }
  }

  function regenerarPreservando() {
    const { secoes: mescladas, preservadas } = mesclarRegeneracao(
      secoes,
      base,
      gerado.secoesBase,
    );
    setSecoes(mescladas);
    setBase(gerado.secoesBase);
    setAviso(
      preservadas.length
        ? `Texto regenerado pelas regras. Suas edições foram preservadas em: ${preservadas
            .map((id) => SECOES_RELATORIO_MODELO.find((s) => s.id === id)?.titulo ?? id)
            .join(", ")}. Salve para gravar.`
        : "Texto regenerado pelas regras, sem edições manuais para preservar. Salve para gravar.",
    );
  }

  function regenerarDoZero() {
    if (editadas.length && !confirmandoDoZero) {
      setConfirmandoDoZero(true);
      setAviso(
        "Regenerar do zero apaga suas edições manuais. Toque de novo em Regenerar do zero para confirmar, ou em Regenerar preservando edições para manter.",
      );
      return;
    }
    setConfirmandoDoZero(false);
    setSecoes(gerado.secoesBase);
    setBase(gerado.secoesBase);
    setAviso("Texto regenerado do zero pelas regras. Salve para gravar.");
  }

  async function registrarEmissao(canal: "pdf_impressao" | "whatsapp" | "email") {
    const novas = [...emissoes, { em: new Date().toISOString(), canal, versao: versao + 1 }];
    return salvar(secoes, base, novas, "Relatório salvo e emissão registrada.");
  }

  async function baixarPdf() {
    const modelo = await registrarEmissao("pdf_impressao");
    if (!modelo) return;
    const tituloAnterior = document.title;
    document.title = `Relatorio-${props.paciente.nome.replace(/[^\p{L}\p{N}]+/gu, "-")}-v${modelo.versao}`;
    window.print();
    window.setTimeout(() => {
      document.title = tituloAnterior;
    }, 1000);
  }

  const mensagem = montarMensagemCompartilhamento({
    pacienteNome: props.paciente.nome,
    periodoTexto: gerado.periodoTexto,
  });
  const linkWhatsApp = `https://wa.me/?text=${encodeURIComponent(mensagem.texto)}`;
  const linkEmail = `mailto:?subject=${encodeURIComponent(mensagem.assunto)}&body=${encodeURIComponent(mensagem.texto)}`;

  return (
    <>
      {mostrarEditor && (
      <section className="ficha-secao nao-imprimir" aria-labelledby="relatorio-modelo-titulo">
        <h3 id="relatorio-modelo-titulo">Editar relatório</h3>
        <p className="descricao">
          Formato dos seus relatórios de exemplo, gerado por regras sobre os números já
          confirmados: alertas com critério visível, tabela evolutiva por sistema, análise
          cruzando a anamnese, pontos para a equipe médica, sugestões sem dose automática,
          plano alimentar e reavaliação. <strong>Os números da tabela são travados</strong> —
          editar o texto não altera valor nenhum. Sem diagnóstico e sem meta sem fonte.
        </p>
        <p className="form-dica">
          {versao > 0
            ? `Versão salva: ${versao}.`
            : "Ainda não salvo: o texto abaixo nasceu agora, pelas regras."}{" "}
          {editadas.length
            ? `Seções editadas por você: ${editadas
                .map((id) => SECOES_RELATORIO_MODELO.find((s) => s.id === id)?.titulo ?? id)
                .join(", ")}.`
            : "Nenhuma seção editada à mão ainda."}{" "}
          Regenerar preserva suas edições; só o botão “do zero” apaga, pedindo confirmação.
        </p>

        {erro && (
          <div className="aviso aviso-erro" role="alert">
            <p>{erro}</p>
          </div>
        )}
        {aviso && (
          <div className="aviso" role="status">
            <p>{aviso}</p>
          </div>
        )}

        {SECOES_RELATORIO_MODELO.filter((secao) =>
          (secoesDaAba[aba] ?? []).includes(secao.id),
        ).map((secao) => (
          <label className="filtro relatorio-modelo-secao" key={secao.id}>
            <span>
              {secao.titulo}
              {editadas.includes(secao.id) ? " · editada por você" : ""}
            </span>
            <textarea
              rows={secao.id === "analise_integrada" ? 12 : 7}
              value={secoes[secao.id]}
              onChange={(e) =>
                setSecoes({ ...secoes, [secao.id]: e.target.value } as SecoesRelatorioModelo)
              }
              aria-label={secao.titulo}
            />
          </label>
        ))}

        <details className="relatorio-modelo-config">
          <summary>Cabeçalho e assinatura do PDF</summary>
          <ConfigDocumentoForm config={props.config} aoSalvar={props.aoSalvarConfig} />
        </details>

        <div className="painel-rodape">
          <span>
            Baixar abre a impressão do navegador: escolha “Salvar como PDF”. Compartilhar só
            abre a mensagem pronta no WhatsApp/e-mail, sem valores de exame no link — você
            confere, anexa o PDF baixado e envia. Nada sai sozinho.
          </span>
          <span className="card-acoes-botoes">
            <button type="button" className="botao-secundario" onClick={regenerarPreservando}>
              <RefreshCw size={16} aria-hidden /> Regenerar preservando edições
            </button>
            <button type="button" className="botao-secundario" onClick={regenerarDoZero}>
              {confirmandoDoZero ? "Confirmar: regenerar do zero" : "Regenerar do zero"}
            </button>
            <button
              type="button"
              className="botao-secundario"
              disabled={salvando}
              onClick={() => void salvar()}
            >
              <Save size={16} aria-hidden /> {salvando ? "Salvando..." : "Salvar alterações"}
            </button>
            <button
              type="button"
              className="botao-primario"
              disabled={salvando}
              onClick={() => void baixarPdf()}
            >
              <FileDown size={16} aria-hidden /> Baixar PDF / imprimir
            </button>
            <a
              className="botao-secundario"
              href={linkWhatsApp}
              target="_blank"
              rel="noreferrer"
              onClick={() => void registrarEmissao("whatsapp")}
            >
              <MessageCircle size={16} aria-hidden /> WhatsApp
            </a>
            <a
              className="botao-secundario"
              href={linkEmail}
              onClick={() => void registrarEmissao("email")}
            >
              <Mail size={16} aria-hidden /> E-mail
            </a>
          </span>
        </div>
        {emissoes.length > 0 && (
          <p className="form-dica">
            Emissões registradas:{" "}
            {emissoes
              .map(
                (e) =>
                  `${new Date(e.em).toLocaleString("pt-BR")} (${e.canal === "pdf_impressao" ? "PDF/impressão" : e.canal}, versão ${e.versao})`,
              )
              .join("; ")}
            .
          </p>
        )}
      </section>
      )}

      {/* Relatório simples na tela e no PDF, layout verde próprio. */}
      <article className={`relatorio-impressao ${aba !== "relatorio" ? "relatorio-so-impressao" : ""}`} aria-label="Prévia imprimível do relatório modelo">
        <header className="relatorio-impressao-cabecalho">
          <div>
            <strong>{props.config.cabecalho_nome}</strong>
            <span>{props.config.cabecalho_subtitulo}</span>
            {props.config.cabecalho_contato ? <span>{props.config.cabecalho_contato}</span> : null}
          </div>
          <span className="relatorio-impressao-selo">Relatório laboratorial</span>
        </header>

        <section>
          <h2>
            {gerado.pacienteNome}
            {gerado.contextoPaciente ? ` · ${gerado.contextoPaciente}` : ""}
          </h2>
          <p>
            {gerado.periodoTexto} · Serviços: {gerado.servicosTexto} · Emitido em{" "}
            {new Date().toLocaleDateString("pt-BR")}
            {versao > 0 ? ` · versão ${versao}` : ""}
          </p>
        </section>

        <section>
          <h3>1. Resumo e principais alertas</h3>
          {paragrafos(secoes.alertas)}
        </section>

        <section>
          <h3>2. Evolução dos exames por sistema</h3>
          <p className="relatorio-impressao-nota">
            Números vindos dos lançamentos confirmados; coleta sem o marcador aparece “—”.
            Referência impressa está rotulada “a confirmar”; faixa funcional só onde foi
            definida com fonte. Tendência é leitura de direção, não diagnóstico.
          </p>
          {gerado.gruposTabela.map((grupo) => (
            <div key={grupo.grupo} className="relatorio-impressao-grupo">
              <h4>{grupo.grupo}</h4>
              <div className="paciente-tabela-wrap">
                <table className="paciente-tabela relatorio-impressao-tabela">
                  <thead>
                    <tr>
                      <th>Marcador</th>
                      {coletas.map((coleta) => (
                        <th key={coleta.analiseId}>
                          {formatarData(coleta.data)}
                          {coleta.laboratorio ? (
                            <span className="composicao-nota"> · {coleta.laboratorio}</span>
                          ) : null}
                          {coleta.rotuloCiclo ? (
                            <span className="composicao-nota">{coleta.rotuloCiclo}</span>
                          ) : null}
                        </th>
                      ))}
                      <th>Tendência</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grupo.linhas.map((linha) => (
                      <tr key={linha.marcadorId}>
                        <td>
                          <strong>{linha.nome}</strong>
                          <span className="composicao-nota">{linha.referenciaTexto}</span>
                          {linha.alertas.map((alerta) => (
                            <span key={alerta} className="comparativo-alerta-linha">
                              {alerta}
                            </span>
                          ))}
                        </td>
                        {coletas.map((coleta) => {
                          const valor = linha.valores[coleta.analiseId];
                          return (
                            <td key={coleta.analiseId}>
                              {valor ? (
                                <>
                                  {valor.texto}
                                  {valor.posicao ? (
                                    <span className="composicao-nota">{valor.posicao}</span>
                                  ) : null}
                                </>
                              ) : (
                                "—"
                              )}
                            </td>
                          );
                        })}
                        <td>{linha.tendencia}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
          {gerado.comparativo.razoes.length > 0 && (
            <>
              <h4>Razões calculadas por data</h4>
              <ul>
                {gerado.comparativo.razoes.map((razao) => (
                  <li key={razao.id}>
                    {razao.nome}:{" "}
                    {razao.pontos
                      .map((p) => `${formatarData(p.data)} ${p.valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}`)
                      .join(" → ")}
                    . Meta a definir com fonte.
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        {SECOES_RELATORIO_MODELO.filter((s) => s.id !== "alertas").map((secao, indice) => (
          <section key={secao.id}>
            <h3>{indice + 3}. {secao.titulo}</h3>
            {paragrafos(secoes[secao.id as SecaoRelatorioModelo])}
          </section>
        ))}

        <footer className="relatorio-impressao-assinatura">
          <p>
            Leitura com olhar funcional, sem substituir avaliação clínica nem diagnóstico
            médico. Sugestões são para avaliação da profissional, sem dose automática.
          </p>
          <div className="relatorio-impressao-linha-assinatura" />
          <strong>{props.config.profissional_nome || "Assinatura"}</strong>
          {props.config.registro_profissional ? (
            <span>{props.config.registro_profissional}</span>
          ) : null}
          {props.config.assinatura_texto ? <span>{props.config.assinatura_texto}</span> : null}
        </footer>
      </article>
    </>
  );
}
