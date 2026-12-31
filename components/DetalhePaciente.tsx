"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  FileDown,
  FileText,
  Apple,
  ArrowLeft,
  ClipboardList,
  FileSearch,
  FlaskConical,
  GitCompareArrows,
  LayoutDashboard,
  Pencil,
  Pill,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import FormularioPaciente from "@/components/FormularioPaciente";
import AnamneseCompletaPaciente from "@/components/AnamneseCompletaPaciente";
import AnamneseLinkPaciente from "@/components/AnamneseLinkPaciente";
import { FotoFuncionalPaciente } from "@/components/QuestionariosQrm";
import ComparativoPaciente from "@/components/ComparativoPaciente";
import PlanoAlimentarPaciente from "@/components/PlanoAlimentarPaciente";
import {
  PacientePrescricoes,
  PacienteProntuario,
  PacienteSolicitarExames,
  PacienteVisaoGeral,
} from "@/components/PacienteArea";
import {
  OBJETIVOS_PACIENTE,
  SERVICOS_ANALISE,
  formatarData,
  idadeEmAnos,
  normalizarObjetivos,
  normalizarServicos,
  resumoAnamnese,
  rotulosObjetivos,
  rotulosServicos,
  type Analise,
  type Paciente,
  type ResultadoAnalise,
} from "@/lib/fase-b";
import {
  buscarPaciente,
  excluirAnalise,
  listarAnalises,
  listarResultadosDeAnalises,
  excluirRelatorioGerado,
  salvarRelatoriosConjuntos,
} from "@/lib/fase-b-dados";
import {
  coberturaDaAnalise,
  conjuntoDesatualizado,
  criarRelatorioConjunto,
  desfazerRelatorioConjunto,
  examesSemResultados,
  regenerarRelatorioConjunto,
  type RelatorioConjuntoSalvo,
} from "@/lib/analise-um-a-um";
import { listarLinksAnamnese } from "@/lib/anamnese-link-dados";
import type { AnamneseLink } from "@/lib/anamnese-link";
import { contextoCicloDaAnalise, resumoContextoCiclo } from "@/lib/ciclo";

const ABAS = [
  { id: "geral", rotulo: "Visão geral", Icone: LayoutDashboard },
  { id: "exames", rotulo: "Exames e Relatórios", Icone: FileSearch },
  { id: "anamnese", rotulo: "Anamnese", Icone: ClipboardList },
  { id: "prontuario", rotulo: "Prontuário", Icone: Activity },
  { id: "prescricoes", rotulo: "Prescrições", Icone: Pill },
  { id: "solicitar", rotulo: "Solicitar Exames", Icone: FlaskConical },
  { id: "comparativo", rotulo: "Comparativo", Icone: GitCompareArrows },
  { id: "plano", rotulo: "Plano alimentar", Icone: Apple },
] as const;

type AbaId = (typeof ABAS)[number]["id"];

/**
 * Ficha do paciente em abas, como nos prints dela: visão geral com
 * linha do tempo, exames, anamnese, prontuário, prescrições,
 * solicitar exames e comparativo — cada coisa no seu lugar.
 */
export default function DetalhePaciente({ pacienteId }: { pacienteId: string }) {
  const [paciente, setPaciente] = useState<Paciente | null | undefined>(undefined);
  const [analises, setAnalises] = useState<Analise[]>([]);
  const [resultados, setResultados] = useState<ResultadoAnalise[]>([]);
  const [links, setLinks] = useState<AnamneseLink[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [excluindoAnalise, setExcluindoAnalise] = useState<Analise | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [aba, setAba] = useState<AbaId>("geral");
  const [selecionadas, setSelecionadas] = useState<string[]>([]);
  const [itensConjunto, setItensConjunto] = useState<string[]>(["exame"]);
  const [objetivosConjunto, setObjetivosConjunto] = useState<string[]>([]);
  const [avisoConjunto, setAvisoConjunto] = useState<string | null>(null);
  const [confirmandoExcluirRelatorio, setConfirmandoExcluirRelatorio] = useState<string | null>(null);

  useEffect(() => {
    const abaPedida = new URLSearchParams(window.location.search).get("aba");
    if (abaPedida && ABAS.some((item) => item.id === abaPedida)) {
      setAba(abaPedida as AbaId);
    }
    let ativo = true;
    (async () => {
      try {
        const [p, lista, listaLinks] = await Promise.all([
          buscarPaciente(pacienteId),
          listarAnalises(pacienteId),
          listarLinksAnamnese(pacienteId).catch(() => [] as AnamneseLink[]),
        ]);
        const listaResultados = await listarResultadosDeAnalises(lista.map((a) => a.id));
        if (!ativo) return;
        setPaciente(p);
        setObjetivosConjunto(normalizarObjetivos(p?.anamnese?.objetivos_paciente));
        setAnalises(lista);
        setLinks(listaLinks);
        setResultados(listaResultados);
      } catch (e) {
        if (!ativo) return;
        setErro(e instanceof Error ? e.message : "Não foi possível carregar o paciente.");
        setPaciente(null);
      }
    })();
    return () => {
      ativo = false;
    };
  }, [pacienteId]);

  if (paciente === undefined) return <p className="descricao">Carregando paciente...</p>;

  if (!paciente) {
    return (
      <>
        <Link className="voltar" href="/pacientes">
          <ArrowLeft size={17} aria-hidden /> Voltar para Pacientes
        </Link>
        <section className="painel">
          <h1>Paciente não encontrado</h1>
          <p>
            {erro
              ? `Não foi possível carregar: ${erro}`
              : "Este paciente não existe nos seus cadastros ou foi excluído."}
          </p>
        </section>
      </>
    );
  }

  const idade = idadeEmAnos(paciente.data_nascimento);
  const anamnese = resumoAnamnese(paciente.anamnese);
  const cadastro = paciente.anamnese?.cadastro ?? {};
  const iniciais = paciente.nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase())
    .join("");
  const conjuntos = paciente.anamnese?.relatorios_conjuntos ?? [];

  async function salvarConjuntos(novos: RelatorioConjuntoSalvo[], aviso: string) {
    setOcupado(true);
    try {
      const atualizado = await salvarRelatoriosConjuntos(pacienteId, novos);
      setPaciente(atualizado);
      setAvisoConjunto(aviso);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar o relatório conjunto.");
    } finally {
      setOcupado(false);
    }
  }

  async function deletarRelatorioGerado(conjuntoId: string) {
    setOcupado(true);
    try {
      const atualizado = await excluirRelatorioGerado(pacienteId, conjuntoId);
      setPaciente(atualizado);
      setConfirmandoExcluirRelatorio(null);
      setAvisoConjunto(
        "Relatório deletado do histórico. Os exames analisados continuam salvos, sem apagar nada.",
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível deletar o relatório.");
    } finally {
      setOcupado(false);
    }
  }

  function gerarConjunto() {
    const escolhidas = analises.filter((a) => selecionadas.includes(a.id));
    if (escolhidas.length < 1) {
      setAvisoConjunto("Marque ao menos um exame analisado para gerar o relatório.");
      return;
    }
    if (itensConjunto.length === 0) {
      setAvisoConjunto("Marque ao menos um item para gerar: Exame, Plano Alimentar, Suplementação Oral, Injetável ou Peptídeos.");
      return;
    }
    // Nunca relatório vazio em silêncio: exame selecionado sem
    // marcador lançado bloqueia a geração, nomeado um a um.
    const semResultados = examesSemResultados(escolhidas, resultados);
    if (semResultados.length) {
      setAvisoConjunto(
        `Ainda não dá para gerar: ${semResultados.map((b) => b.mensagem).join(" ")}`,
      );
      return;
    }
    const conjunto = criarRelatorioConjunto({
      id: `conjunto-${Date.now()}`,
      analises: escolhidas,
      servicos: normalizarServicos(itensConjunto),
      objetivos: normalizarObjetivos(objetivosConjunto),
      anamneseRegistrada: anamneseRegistrada,
    });
    void salvarConjuntos(
      [...conjuntos, conjunto],
      "Relatório criado a partir da sua seleção, sem reconferir nada. Ele aparece logo abaixo, em Relatórios gerados.",
    );
  }

  const anamneseRegistrada =
    anamnese.length > 0 || links.some((link) => link.status === "aplicado");
  const anamnesePendenteRevisao = links.some((link) => link.status === "respondido");
  const textoAnamneseConjunto = anamnesePendenteRevisao
    ? "Anamnese respondida pelo link e aguardando sua revisão na aba Anamnese. Aplique antes de gerar para ela entrar na correlação."
    : anamneseRegistrada
      ? "Anamnese registrada: só as queixas serão correlacionadas com os marcadores alterados."
      : "Sem anamnese registrada ainda: o relatório sai só dos exames. Envie o link pela aba Anamnese quando quiser.";

  const propsArea = {
    paciente,
    analises,
    resultados,
    links,
    aoSalvarPaciente: setPaciente,
  };

  async function confirmarExclusaoAnalise() {
    if (!excluindoAnalise) return;
    setOcupado(true);
    try {
      await excluirAnalise(excluindoAnalise.id);
      setAnalises((atual) => atual.filter((a) => a.id !== excluindoAnalise.id));
      setResultados((atual) => atual.filter((r) => r.analise_id !== excluindoAnalise.id));
      setExcluindoAnalise(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível excluir a análise.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <Link className="voltar" href="/pacientes">
        <ArrowLeft size={17} aria-hidden /> Voltar para Pacientes
      </Link>
      <div className="meus-cabecalho">
        <div>
          <h1>{paciente.nome}</h1>
          <p className="descricao">Detalhes do paciente, exames, anamnese e prontuário.</p>
        </div>
        <span className="card-acoes-botoes">
          <button type="button" className="botao-secundario" onClick={() => setEditando(true)}>
            <Pencil size={16} aria-hidden /> Editar cadastro
          </button>
          <button type="button" className="botao-secundario" onClick={() => setAba("anamnese")}>
            <Send size={16} aria-hidden /> Enviar anamnese
          </button>
          {analises[0] && (
            <Link className="botao-primario" href={`/analises/${analises[0].id}`}>
              <FileText size={17} aria-hidden /> Abrir relatório
            </Link>
          )}
          <Link className="botao-secundario" href={`/nova-analise?paciente=${paciente.id}`}>
            <Plus size={16} aria-hidden /> Analisar exame
          </Link>
        </span>
      </div>

      <p className="form-dica guia-simples">
        <strong>Analisar exame</strong> salva um por vez no histórico, sem escolher itens. Depois selecione um ou vários exames e gere o relatório escolhendo os itens.
      </p>

      {erro && (
        <div className="aviso aviso-erro mensagem-erro" role="alert">
          <p>{erro}</p>
        </div>
      )}

      <section className="ficha-secao paciente-informacoes" aria-labelledby="info-paciente-titulo">
        <h3 id="info-paciente-titulo">Informações do paciente</h3>
        <div className="paciente-info-grade">
          <span className="paciente-avatar" aria-hidden>{iniciais || "P"}</span>
          <div>
            <strong>{paciente.nome}</strong>
            <p className="card-texto">
              {paciente.sexo ? `${paciente.sexo} · ` : ""}
              {idade !== null ? `${idade} anos · ` : ""}
              {paciente.data_nascimento
                ? `Nascimento ${formatarData(paciente.data_nascimento)}`
                : "Nascimento não informado"}
            </p>
            <p className="card-texto">
              {[paciente.telefone, paciente.email, cadastro.cidade && cadastro.estado ? `${cadastro.cidade}/${cadastro.estado}` : cadastro.cidade]
                .filter(Boolean)
                .join(" · ") || "Contato não informado"}
            </p>
          </div>
          <div>
            <span className="composicao-nota">Cadastrado em</span>
            <p>{formatarData(paciente.created_at)}</p>
          </div>
        </div>
        {paciente.observacoes && <p>{paciente.observacoes}</p>}
      </section>

      <div className="abas paciente-abas" role="tablist" aria-label="Área do paciente">
        {ABAS.map(({ id, rotulo, Icone }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={aba === id}
            className={`aba ${aba === id ? "ativa" : ""}`}
            onClick={() => setAba(id)}
          >
            <Icone size={16} aria-hidden /> {rotulo}
            {id === "exames" && <span className="aba-contador">{analises.length}</span>}
          </button>
        ))}
      </div>

      {aba === "geral" && (
        <PacienteVisaoGeral {...propsArea} irParaAba={(id) => setAba(id as AbaId)} />
      )}

      {aba === "exames" && (
        <section className="ficha-secao fluxo-simples historico-simples" aria-labelledby="historico-titulo">
          <div className="meus-cabecalho">
            <h3 id="historico-titulo">
              <FileSearch size={19} aria-hidden /> Histórico de exames ({analises.length})
            </h3>
            <Link className="botao-primario" href={`/nova-analise?paciente=${paciente.id}`}>
              <Plus size={16} aria-hidden /> Analisar exame
            </Link>
          </div>
          {analises.length === 0 ? (
            <p>
              Nenhum exame ainda. Toque em <strong>Analisar exame</strong>, confira um exame e ele aparece aqui.
            </p>
          ) : (
            <div className="paciente-tabela-wrap">
              <table className="paciente-tabela">
                <thead>
                  <tr><th>Juntar</th><th>Exame</th><th>Data</th><th>Cobertura</th><th>Status</th><th>Ações</th></tr>
                </thead>
                <tbody>
                  {analises.map((analise) => (
                    <tr key={analise.id}>
                      <td>
                        <input
                          type="checkbox"
                          aria-label={`Selecionar exame de ${formatarData(analise.data_coleta ?? analise.created_at)} para o relatório conjunto`}
                          checked={selecionadas.includes(analise.id)}
                          onChange={(e) =>
                            setSelecionadas((atual) =>
                              e.target.checked
                                ? [...atual, analise.id]
                                : atual.filter((id) => id !== analise.id),
                            )
                          }
                        />
                      </td>
                      <td>
                        {rotulosServicos(analise.servicos).join(" + ") || "Análise de Exame Laboratorial"}
                        {analise.laboratorio ? (
                          <span className="composicao-nota"> · {analise.laboratorio}</span>
                        ) : null}
                      </td>
                      <td>
                        {formatarData(analise.data_coleta ?? analise.created_at)}
                        {resumoContextoCiclo(
                          contextoCicloDaAnalise(
                            paciente.anamnese?.ciclos_analises,
                            analise.id,
                          ),
                        ) && (
                          <span className="composicao-nota">
                            {" "}
                            ·{" "}
                            {resumoContextoCiclo(
                              contextoCicloDaAnalise(
                                paciente.anamnese?.ciclos_analises,
                                analise.id,
                              ),
                            )}
                          </span>
                        )}
                      </td>
                      <td className="cobertura-exame">
                        {coberturaDaAnalise(analise, resultados, paciente.anamnese?.auditorias_laudo).texto}
                      </td>
                      <td>
                        <span className="selo">
                          {analise.status === "concluido" ? "Concluído" : "Rascunho"}
                        </span>
                      </td>
                      <td>
                        <span className="card-acoes-botoes">
                          <Link className="botao-primario" href={`/analises/${analise.id}`}>
                            <FileText size={15} aria-hidden /> Abrir relatório
                          </Link>
                          <Link className="botao-secundario" href={`/analises/${analise.id}?editar=1`}>
                            <Pencil size={15} aria-hidden /> Editar
                          </Link>
                          <Link className="botao-secundario" href={`/analises/${analise.id}?pdf=1`}>
                            <FileDown size={15} aria-hidden /> Baixar PDF
                          </Link>
                          <button
                            type="button"
                            className="botao-icone botao-icone-perigo"
                            aria-label="Excluir esta análise"
                            onClick={() => setExcluindoAnalise(analise)}
                          >
                            <Trash2 size={16} aria-hidden />
                          </button>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {analises.length > 0 && (
            <>
              <div className="conjunto-montar">
                <h4>Gerar relatório</h4>
                <p className="form-dica">
                  {selecionadas.length} exame(s) marcado(s) — um só já gera, vários geram o descritivo temporal. Agora sim escolha os itens e objetivos; desfazer depois não apaga nenhum exame do histórico.
                </p>
                <p className="form-dica">{textoAnamneseConjunto}</p>
                <fieldset className="itens-conjunto">
                  <legend>Itens para gerar</legend>
                  <div className="objetivos-grade">
                    {SERVICOS_ANALISE.map((servico) => (
                      <label key={servico.id} className={`objetivo-chip${itensConjunto.includes(servico.id) ? " marcado" : ""}`}>
                        <input
                          type="checkbox"
                          checked={itensConjunto.includes(servico.id)}
                          onChange={(e) => setItensConjunto((atual) => e.target.checked ? [...atual, servico.id] : atual.filter((id) => id !== servico.id))}
                        />
                        {servico.titulo}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset className="itens-conjunto">
                  <legend>Objetivos da paciente</legend>
                  <div className="objetivos-grade">
                    {OBJETIVOS_PACIENTE.map((objetivo) => (
                      <label key={objetivo.id} className={`objetivo-chip${objetivosConjunto.includes(objetivo.id) ? " marcado" : ""}`}>
                        <input
                          type="checkbox"
                          checked={objetivosConjunto.includes(objetivo.id)}
                          onChange={(e) => setObjetivosConjunto((atual) => e.target.checked ? [...atual, objetivo.id] : atual.filter((id) => id !== objetivo.id))}
                        />
                        {objetivo.rotulo}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <span className="card-acoes-botoes">
                  <button type="button" className="botao-primario" disabled={ocupado} onClick={gerarConjunto}>
                    {selecionadas.length > 1 ? "Gerar relatório temporal" : "Gerar relatório"}
                  </button>
                  {selecionadas.length > 0 && (
                    <button type="button" className="botao-secundario" onClick={() => setSelecionadas([])}>
                      Limpar seleção
                    </button>
                  )}
                </span>
              </div>
              {avisoConjunto && (
                <div className="aviso" role="status"><p>{avisoConjunto}</p></div>
              )}
              <h4>Histórico de relatórios gerados ({conjuntos.length})</h4>
              <p className="form-dica">
                Cada relatório gerado fica aqui, com os exames analisados, os itens e as
                metas/objetivos que entraram. Gerar outro, com outros exames, itens ou
                metas, acrescenta um novo sem apagar os anteriores.
              </p>
              {conjuntos.length === 0 ? (
                <p className="form-dica">
                  Nenhum ainda: marque os exames acima e gere o primeiro.
                </p>
              ) : (
                <ul className="ficha-lista">
                  {[...conjuntos].reverse().map((conjunto) => {
                    const desatualizado = conjuntoDesatualizado(conjunto, analises);
                    const examesDoRelatorio = analises.filter((a) =>
                      conjunto.analise_ids.includes(a.id),
                    );
                    const datas = examesDoRelatorio
                      .map((a) => formatarData(a.data_coleta ?? a.created_at))
                      .join(" · ");
                    const confirmando = confirmandoExcluirRelatorio === conjunto.id;
                    return (
                      <li key={conjunto.id}>
                        <strong>
                          {conjunto.analise_ids.length > 1
                            ? "Relatório descritivo temporal"
                            : "Relatório"}
                        </strong>
                        {conjunto.criado_em
                          ? <> · gerado em {formatarData(conjunto.criado_em)}</>
                          : null}
                        <br />
                        Exames analisados ({examesDoRelatorio.length}): {datas || "exame removido do histórico"}
                        <br />
                        Itens: {rotulosServicos(conjunto.servicos).join(" + ") || "todos"}
                        <br />
                        Metas/objetivos: {rotulosObjetivos(conjunto.objetivos).join("; ") || "nenhuma marcada"}
                        {desatualizado
                          ? <><br />Uma análise individual foi corrigida depois: regenere para atualizar, sem perder suas edições de texto.</>
                          : null}
                        <span className="card-acoes-botoes">
                          <Link className="botao-primario" href={`/pacientes/${paciente.id}/conjunto/${conjunto.id}`}>
                            <FileText size={15} aria-hidden /> Abrir
                          </Link>
                          <Link className="botao-secundario" href={`/pacientes/${paciente.id}/conjunto/${conjunto.id}?editar=1`}>
                            <Pencil size={15} aria-hidden /> Editar
                          </Link>
                          <Link className="botao-secundario" href={`/pacientes/${paciente.id}/conjunto/${conjunto.id}?baixar=1`}>
                            <FileDown size={15} aria-hidden /> Baixar PDF
                          </Link>
                          {desatualizado && (
                            <button
                              type="button"
                              className="botao-secundario"
                              disabled={ocupado}
                              onClick={() =>
                                void salvarConjuntos(
                                  conjuntos.map((c) =>
                                    c.id === conjunto.id
                                      ? regenerarRelatorioConjunto(c, analises)
                                      : c,
                                  ),
                                  "Relatório regenerado com as correções das análises individuais.",
                                )
                              }
                            >
                              Regenerar
                            </button>
                          )}
                          {!confirmando ? (
                            <button
                              type="button"
                              className="botao-secundario botao-perigo"
                              disabled={ocupado}
                              onClick={() => setConfirmandoExcluirRelatorio(conjunto.id)}
                            >
                              <Trash2 size={15} aria-hidden /> Deletar relatório
                            </button>
                          ) : (
                            <>
                              <span role="alert">
                                Deletar só este relatório? Os exames do histórico continuam salvos.
                              </span>
                              <button
                                type="button"
                                className="botao-secundario botao-perigo"
                                disabled={ocupado}
                                onClick={() => void deletarRelatorioGerado(conjunto.id)}
                              >
                                Confirmar exclusão
                              </button>
                              <button
                                type="button"
                                className="botao-secundario"
                                disabled={ocupado}
                                onClick={() => setConfirmandoExcluirRelatorio(null)}
                              >
                                Cancelar
                              </button>
                            </>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </section>
      )}

      {aba === "anamnese" && (
        <>
          <section className="ficha-secao" aria-labelledby="anamnese-titulo">
            <h3 id="anamnese-titulo">Anamnese resumida</h3>
            {anamnese.length === 0 ? (
              <p>
                Anamnese ainda não registrada. Edite o cadastro ou envie o link para a
                pessoa preencher — a análise cruza o exame com essa história.
              </p>
            ) : (
              <dl className="ficha-resumo">
                {anamnese.map((linha) => (
                  <div key={linha.rotulo}>
                    <dt>{linha.rotulo}</dt>
                    <dd>{linha.texto}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
          <AnamneseCompletaPaciente
            key={paciente.updated_at}
            paciente={paciente}
            aoSalvar={setPaciente}
          />
          <FotoFuncionalPaciente paciente={paciente} analises={analises} resultados={resultados} />
          <AnamneseLinkPaciente paciente={paciente} aoSalvar={setPaciente} />
        </>
      )}

      {aba === "prontuario" && <PacienteProntuario {...propsArea} />}
      {aba === "prescricoes" && <PacientePrescricoes {...propsArea} />}
      {aba === "solicitar" && <PacienteSolicitarExames {...propsArea} />}
      {aba === "comparativo" && <ComparativoPaciente paciente={propsArea.paciente} analises={propsArea.analises} resultados={propsArea.resultados} />}
      {aba === "plano" && (
        <PlanoAlimentarPaciente
          key={paciente.updated_at}
          paciente={paciente}
          analises={propsArea.analises}
          resultados={propsArea.resultados}
          aoSalvar={setPaciente}
        />
      )}

      {editando && (
        <FormularioPaciente
          paciente={paciente}
          aoFechar={() => setEditando(false)}
          aoSalvar={(salvo) => {
            setPaciente(salvo);
            setEditando(false);
          }}
        />
      )}

      {excluindoAnalise && (
        <div className="modal-fundo" role="dialog" aria-modal="true" aria-labelledby="excluir-analise-titulo">
          <div className="modal-cartao modal-cartao-pequeno">
            <h2 id="excluir-analise-titulo">Excluir análise?</h2>
            <p>
              A análise de {formatarData(excluindoAnalise.data_coleta ?? excluindoAnalise.created_at)}{" "}
              e os resultados lançados nela serão apagados. Essa ação não tem desfazer.
            </p>
            <div className="modal-rodape">
              <button
                type="button"
                className="botao-secundario"
                onClick={() => setExcluindoAnalise(null)}
                disabled={ocupado}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="botao-perigo"
                onClick={() => void confirmarExclusaoAnalise()}
                disabled={ocupado}
              >
                {ocupado ? "Excluindo..." : "Excluir análise"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
