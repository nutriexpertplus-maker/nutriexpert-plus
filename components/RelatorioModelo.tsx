"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { FileDown, Mail, MessageCircle, RefreshCw, Save } from "lucide-react";
import ConfigDocumentoForm from "@/components/ConfigDocumento";
import { formatarData, type Analise, type Paciente, type ResultadoAnalise } from "@/lib/fase-b";
import {
  gerarRelatorioModelo,
  mesclarRegeneracao,
  preencherSecoesRelatorio,
  limparTextoParaPdf,
  montarMensagemCompartilhamento,
  secoesDoRelatorio,
  secoesEditadasManualmente,
  SECOES_RELATORIO_MODELO,
  type ConfigDocumento,
  type RelatorioModeloSalvo,
  type SecaoRelatorioModelo,
  type SecoesRelatorioModelo,
} from "@/lib/relatorio-modelo";
import { salvarPlanoAlimentar, salvarRelatorioModelo } from "@/lib/fase-b-dados";
import { anamneseCompleta, rotulosObjetivos } from "@/lib/fase-b";
import { normalizarPlano, type PlanoAlimentarSalvo } from "@/lib/plano-alimentar";
import { dividirColetasParaTabela } from "@/lib/analise-um-a-um";
import { baixarPdfRelatorio } from "@/lib/pdf-relatorio";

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
  /** Chave do texto salvo quando é relatório conjunto (não o individual). */
  relatorioId?: string;
  /** Seleção do histórico: todas as análises passadas entram. */
  incluirTodasAnalises?: boolean;
  /** Veio do histórico pedindo baixar: gera o PDF ao abrir. */
  autoBaixar?: boolean;
};

function textoComNegrito(texto: string) {
  return texto.split(/(\*\*[^*]+\*\*)/g).map((parte, indice) =>
    parte.startsWith("**") && parte.endsWith("**") ? (
      <strong key={indice}>{parte.slice(2, -2)}</strong>
    ) : (
      parte
    ),
  );
}

function paragrafos(texto: string) {
  const linhas = limparTextoParaPdf(texto).split("\n");
  const blocos: React.ReactNode[] = [];
  let itens: string[] = [];
  const fecharLista = () => {
    if (!itens.length) return;
    blocos.push(
      <ul key={`lista-${blocos.length}`} className="relatorio-lista">
        {itens.map((item, indice) => (
          <li key={indice}>{textoComNegrito(item)}</li>
        ))}
      </ul>,
    );
    itens = [];
  };
  linhas.forEach((linha, indice) => {
    const limpa = linha.trim();
    if (limpa.startsWith("- ")) {
      itens.push(limpa.slice(2));
      return;
    }
    fecharLista();
    if (limpa) blocos.push(<p key={indice}>{textoComNegrito(limpa)}</p>);
  });
  fecharLista();
  return blocos;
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
        incluirTodasAnalises: props.incluirTodasAnalises,
      }),
    [
      props.paciente,
      props.analise,
      props.analises,
      props.resultados,
      props.incluirTodasAnalises,
    ],
  );

  const salvoInicial = useMemo(
    () =>
      props.paciente.anamnese?.relatorios_modelo?.find(
        (r) => r.analise_id === (props.relatorioId ?? props.analise.id),
      ) ?? null,
    // Só o valor de entrada: depois quem manda é o estado local.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [props.analise.id],
  );

  const [secoes, setSecoes] = useState<SecoesRelatorioModelo>(
    preencherSecoesRelatorio(salvoInicial?.secoes, gerado.secoesBase, salvoInicial?.secoes_base),
  );
  const [base, setBase] = useState<SecoesRelatorioModelo>(gerado.secoesBase);
  const [versao, setVersao] = useState(salvoInicial?.versao ?? 0);
  const [emissoes, setEmissoes] = useState(salvoInicial?.emissoes ?? []);
  const [salvando, setSalvando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmandoDoZero, setConfirmandoDoZero] = useState(false);

  // Texto acompanha os dados (correção 30/12/2026): se os
  // resultados chegam/corrigem depois da primeira montagem, as
  // seções não editadas recebem o texto novo — nunca fica o
  // relatório vazio da montagem inicial. Edição manual é preservada.
  const baseAplicadaRef = useRef(JSON.stringify(base));
  useEffect(() => {
    const novaBaseJson = JSON.stringify(gerado.secoesBase);
    if (novaBaseJson === baseAplicadaRef.current) return;
    baseAplicadaRef.current = novaBaseJson;
    setSecoes((atual) => mesclarRegeneracao(atual, base, gerado.secoesBase).secoes);
    setBase(gerado.secoesBase);
    // `base` entra só como foto anterior da mescla.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gerado.secoesBase]);

  // Persistência (30/12/2026): relatório gerado se salva sozinho.
  // Antes, sair sem tocar em Salvar fazia o relatório grande
  // "virar pequeno" ao voltar — só o editor aparecia, sem o
  // documento salvo. Agora a versão gerada grava no Supabase dela
  // assim que nasce com resultados, preservando edições manuais.
  const autosalvoRef = useRef<string>("");
  useEffect(() => {
    if (props.resultados.length === 0) return;
    const chave = `${props.relatorioId ?? props.analise.id}|${JSON.stringify(gerado.secoesBase)}`;
    if (autosalvoRef.current === chave) return;
    if (salvoInicial && JSON.stringify(salvoInicial.secoes_base) === JSON.stringify(gerado.secoesBase)) {
      autosalvoRef.current = chave;
      return;
    }
    autosalvoRef.current = chave;
    void salvar(secoes, gerado.secoesBase, emissoes, "Relatório salvo automaticamente.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gerado.secoesBase, props.resultados.length]);

  // Plano Alimentar escolhido e ainda sem plano montado: o
  // sistema gera o plano simples (usuais, objetivos, queixas e
  // marcadores alterados), salva na paciente e preenche a seção —
  // ela personaliza depois na aba Plano alimentar ou aqui no texto.
  // Edição manual da seção nunca é sobrescrita.
  const planoGeradoRef = useRef<string>("");
  useEffect(() => {
    const incluidos = secoesDoRelatorio(props.analise.servicos);
    if (!incluidos.includes("plano_alimentar")) return;
    const planoSalvo = normalizarPlano(props.paciente.anamnese?.plano_alimentar);
    const temItens = planoSalvo.refeicoes.some((r) => r.itens.length > 0);
    if (temItens) return;
    if (secoes.plano_alimentar !== base.plano_alimentar) return;
    const chave = `${props.paciente.id}|${props.relatorioId ?? props.analise.id}`;
    if (planoGeradoRef.current === chave) return;
    planoGeradoRef.current = chave;
    void (async () => {
      try {
        const resposta = await fetch("/api/alimentos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            plano: planoSalvo,
            contexto: {
              objetivos:
                gerado.objetivosTexto.split("; ").filter(Boolean).length > 0
                  ? gerado.objetivosTexto.split("; ").filter(Boolean)
                  : rotulosObjetivos(props.paciente.anamnese?.objetivos_paciente),
              queixas: anamneseCompleta(props.paciente.anamnese).queixas_principais,
              marcadoresAlterados: gerado.marcadoresAlterados,
            },
          }),
        });
        const dados = (await resposta.json()) as {
          plano?: PlanoAlimentarSalvo;
          texto?: string;
        };
        if (!resposta.ok || !dados.plano || !dados.texto) return;
        const pacienteAtualizada = await salvarPlanoAlimentar(
          props.paciente.id,
          normalizarPlano(dados.plano),
        );
        props.aoSalvarPaciente(pacienteAtualizada);
        setSecoes((atual) =>
          atual.plano_alimentar === base.plano_alimentar
            ? { ...atual, plano_alimentar: dados.texto as string }
            : atual,
        );
        setBase((atual) => ({ ...atual, plano_alimentar: dados.texto as string }));
        setAviso(
          "Plano alimentar simples gerado pelo sistema e salvo na paciente — personalize na aba Plano alimentar ou editando o texto aqui.",
        );
      } catch {
        // Sem plano gerado, a seção fica como estava para ela montar.
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.analise.id, props.paciente.id]);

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
  // Só as seções dos serviços marcados entram no relatório/PDF.
  const secoesIncluidas = secoesDoRelatorio(props.analise.servicos);
  const mostrarExame =
    props.analise.servicos.length === 0 || props.analise.servicos.includes("exame");
  const coletas = gerado.comparativo.coletas;

  function montarSalvo(
    novasSecoes: SecoesRelatorioModelo,
    novaBase: SecoesRelatorioModelo,
    novasEmissoes = emissoes,
    novaVersao = versao + 1,
  ): RelatorioModeloSalvo {
    const agora = new Date().toISOString();
    return {
      analise_id: props.relatorioId ?? props.analise.id,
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
    // PDF gerado pelo sistema, modelo limpo: sem cabeçalho/rodapé
    // do navegador, sem URL, data de impressão nem página.
    const secoesPdf = SECOES_RELATORIO_MODELO.filter((secao) =>
      secoesIncluidas.includes(secao.id),
    ).map((secao) => ({
      titulo: secao.titulo,
      texto: limparTextoParaPdf(secoes[secao.id]),
    }));
    baixarPdfRelatorio(
      {
        marca: props.config.cabecalho_nome,
        contato: props.config.cabecalho_contato,
        titulo:
          props.analises.length > 1
            ? "Relatório descritivo temporal"
            : "Relatório de Análise Laboratorial",
        paciente: gerado.pacienteNome,
        contexto: gerado.contextoPaciente,
        periodo: gerado.periodoTexto,
        secoes: secoesPdf,
        tabela: mostrarExame
          ? {
              datas: coletas.map((coleta) => formatarData(coleta.data)),
              linhas: gerado.gruposTabela.flatMap((grupo) =>
                grupo.linhas.map((linha) => ({
                  grupo: grupo.grupo,
                  nome: linha.nome,
                  valores: coletas.map(
                    (coleta) => linha.valores[coleta.analiseId]?.texto ?? "—",
                  ),
                  faixa: linha.faixaTexto,
                  leitura: linha.leitura,
                })),
              ),
            }
          : undefined,
        assinaturaNome: props.config.profissional_nome || props.config.cabecalho_nome,
        assinaturaRegistro: props.config.registro_profissional,
        assinaturaTexto: props.config.assinatura_texto,
      },
      `Relatorio-${props.paciente.nome.replace(/[^\p{L}\p{N}]+/gu, "-")}-v${modelo.versao}.pdf`,
    );
  }

  // Botão "Baixar PDF" de fora (ficha/relatório) pede o mesmo PDF.
  useEffect(() => {
    const aoPedir = () => void baixarPdf();
    window.addEventListener("nutriexpert-baixar-pdf", aoPedir);
    return () => window.removeEventListener("nutriexpert-baixar-pdf", aoPedir);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secoes, base, emissoes, versao, gerado]);

  const autoBaixadoRef = useRef(false);
  useEffect(() => {
    if (!props.autoBaixar || autoBaixadoRef.current || props.resultados.length === 0) return;
    autoBaixadoRef.current = true;
    const temporizador = window.setTimeout(() => void baixarPdf(), 600);
    return () => window.clearTimeout(temporizador);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.autoBaixar, props.resultados.length]);

  const mensagem = montarMensagemCompartilhamento({
    pacienteNome: props.paciente.nome,
    periodoTexto: gerado.periodoTexto,
  });
  const linkWhatsApp = `https://wa.me/?text=${encodeURIComponent(mensagem.texto)}`;
  const linkEmail = `mailto:?subject=${encodeURIComponent(mensagem.assunto)}&body=${encodeURIComponent(mensagem.texto)}`;

  return (
    <>
      {mostrarEditor && (
      <section className="ficha-secao nao-imprimir fluxo-simples" aria-labelledby="relatorio-modelo-titulo">
        <h3 id="relatorio-modelo-titulo">Editar relatório</h3>
        <p className="descricao">Edite o texto. É isso que sai no PDF; fontes ficam só na tela.</p>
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

        {SECOES_RELATORIO_MODELO.filter(
          (secao) =>
            (secoesDaAba[aba] ?? []).includes(secao.id) &&
            secoesIncluidas.includes(secao.id),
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
            Baixar gera o PDF limpo do sistema, sem cabeçalho/rodapé do navegador. Compartilhar só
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
              <FileDown size={16} aria-hidden /> Baixar PDF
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

      {/* Relatório limpo: idêntico na tela e no PDF baixado. */}
      <article
        className="relatorio-impressao"
        aria-label="Relatório de análise laboratorial"
      >
        <header className="relatorio-cabecalho">
          <div className="relatorio-marca">
            <strong>{props.config.cabecalho_nome}</strong>
            {props.config.cabecalho_contato ? <span>{props.config.cabecalho_contato}</span> : null}
          </div>
          <p className="relatorio-olho">Avaliação clínica e nutricional integrada</p>
          <h2>{props.analises.length > 1 ? "Relatório descritivo temporal" : "Relatório de Análise Laboratorial"}</h2>
          <p className="relatorio-paciente">
            Paciente: <strong>{gerado.pacienteNome}</strong>
            {gerado.contextoPaciente ? ` · ${gerado.contextoPaciente}` : ""}
          </p>
          <p className="relatorio-periodo">{gerado.periodoTexto}</p>
        </header>

        {mostrarExame && (
        <section className="relatorio-secao">
          <h3>1. Resumo clínico e principais alertas</h3>
          <div className="relatorio-alertas">{paragrafos(secoes.alertas)}</div>
        </section>
        )}

        {mostrarExame && (
        <section className="relatorio-secao">
          <h3>2. Evolução laboratorial comparativa</h3>
          {dividirColetasParaTabela(coletas).map((parte, indiceParte) => (
          <div className="relatorio-tabela-wrap" key={indiceParte}>
            {coletas.length > parte.length && (
              <p className="relatorio-tabela-parte">
                Datas {indiceParte * parte.length + 1}–
                {indiceParte * parte.length + parte.length} de {coletas.length} — a
                faixa se repete em cada parte, nada é cortado.
              </p>
            )}
            <table className="relatorio-tabela">
              <thead>
                <tr>
                  <th className="relatorio-col-marcador">Marcador</th>
                  {parte.map((coleta) => (
                    <th key={coleta.analiseId}>{formatarData(coleta.data)}</th>
                  ))}
                  <th className="relatorio-col-faixa">Faixa</th>
                  <th>{coletas.length > 1 ? "Tendência" : "Leitura"}</th>
                </tr>
              </thead>
              <tbody>
                {gerado.gruposTabela.map((grupo) => (
                  <React.Fragment key={grupo.grupo}>
                    <tr className="relatorio-grupo-linha">
                      <td colSpan={parte.length + 3}>{grupo.grupo}</td>
                    </tr>
                    {grupo.linhas.map((linha) => (
                      <tr key={linha.marcadorId}>
                        <td className="relatorio-marcador relatorio-col-marcador">{linha.nome}</td>
                        {parte.map((coleta) => {
                          const valor = linha.valores[coleta.analiseId];
                          return (
                            <td
                              key={coleta.analiseId}
                              data-rotulo={formatarData(coleta.data)}
                              className={valor ? `relatorio-valor-${valor.classe}` : undefined}
                            >
                              {valor ? valor.texto : "—"}
                            </td>
                          );
                        })}
                        <td className="relatorio-faixa relatorio-col-faixa" data-rotulo="Faixa">{linha.faixaTexto}</td>
                        <td
                          data-rotulo={coletas.length > 1 ? "Tendência" : "Leitura"}
                          className={`relatorio-valor-${linha.classeLeitura}`}
                        >
                          {linha.leitura}
                        </td>
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
          ))}
          {gerado.comparativo.razoes.length > 0 && (
            <p className="relatorio-razoes">
              {gerado.comparativo.razoes
                .map(
                  (razao) =>
                    `${razao.nome}: ${razao.pontos
                      .map((ponto) => ponto.valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 }))
                      .join(" → ")}`,
                )
                .join(" · ")}
            </p>
          )}
        </section>
        )}

        {SECOES_RELATORIO_MODELO.filter(
          (secao) => secao.id !== "alertas" && secoesIncluidas.includes(secao.id),
        ).map((secao, indice) => (
          <section key={secao.id} className="relatorio-secao">
            <h3>
              {indice + (mostrarExame ? 3 : 1)}. {secao.titulo}
            </h3>
            {paragrafos(secoes[secao.id as SecaoRelatorioModelo])}
          </section>
        ))}

        <footer className="relatorio-assinatura">
          <div className="relatorio-linha-assinatura" />
          <strong>{props.config.profissional_nome || props.config.cabecalho_nome}</strong>
          {props.config.registro_profissional ? (
            <span>{props.config.registro_profissional}</span>
          ) : null}
          {props.config.assinatura_texto ? <span>{props.config.assinatura_texto}</span> : null}
        </footer>
      </article>
    </>
  );
}
