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
  formatarData,
  idadeEmAnos,
  resumoAnamnese,
  rotuloServico,
  type Analise,
  type Paciente,
  type ResultadoAnalise,
} from "@/lib/fase-b";
import {
  buscarPaciente,
  excluirAnalise,
  listarAnalises,
  listarResultadosDeAnalises,
  salvarRelatoriosConjuntos,
} from "@/lib/fase-b-dados";
import {
  coberturaDaAnalise,
  conjuntoDesatualizado,
  criarRelatorioConjunto,
  desfazerRelatorioConjunto,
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
  const [avisoConjunto, setAvisoConjunto] = useState<string | null>(null);

  useEffect(() => {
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

  function gerarConjunto() {
    const escolhidas = analises.filter((a) => selecionadas.includes(a.id));
    if (escolhidas.length < 2) {
      setAvisoConjunto("Marque ao menos dois exames analisados para gerar o relatório completo e temporal.");
      return;
    }
    const conjunto = criarRelatorioConjunto({
      id: `conjunto-${Date.now()}`,
      analises: escolhidas,
      servicos: [...new Set(escolhidas.flatMap((a) => a.servicos))],
    });
    void salvarConjuntos(
      [...conjuntos, conjunto],
      "Relatório completo e temporal criado a partir da sua seleção, sem reconferir nada. Ele aparece logo abaixo, em Relatórios conjuntos.",
    );
  }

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
            <Plus size={17} aria-hidden /> Nova Análise
          </Link>
        </span>
      </div>

      <div className="aviso guia-relatorio" role="note">
        <p>
          <strong>Relatórios ficam aqui:</strong> aba <strong>Exames e Relatórios</strong>{" "}
          → <strong>Abrir relatório</strong>. Para corrigir marcador ou texto, use{" "}
          <strong>Editar</strong> na mesma linha.
        </p>
      </div>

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
        <section className="ficha-secao" aria-labelledby="historico-titulo">
          <div className="meus-cabecalho">
            <h3 id="historico-titulo">
              <FileSearch size={19} aria-hidden /> Histórico de exames ({analises.length})
            </h3>
            <Link className="botao-primario" href={`/nova-analise?paciente=${paciente.id}`}>
              <Plus size={17} aria-hidden /> Nova Análise
            </Link>
          </div>
          {analises.length === 0 ? (
            <p>
              Nenhuma análise ainda para esta pessoa. Comece pela Nova Análise: lançar os
              resultados, conferir item a item e gerar o relatório.
            </p>
          ) : (
            <div className="paciente-tabela-wrap">
              <table className="paciente-tabela">
                <thead>
                  <tr><th>Juntar</th><th>Relatório / exame</th><th>Data</th><th>Cobertura da leitura</th><th>Status</th><th>Ações</th></tr>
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
                        {analise.servicos.map(rotuloServico).join(" + ") || "Análise laboratorial"}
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
              <div className="conjunto-selecao">
                <span>
                  {selecionadas.length} exame(s) marcado(s) para juntar. O relatório
                  conjunto é um documento à parte: desfazer não apaga nenhuma análise
                  individual.
                </span>
                <button type="button" className="botao-primario" disabled={ocupado} onClick={gerarConjunto}>
                  Gerar análise completa e temporal
                </button>
                {selecionadas.length > 0 && (
                  <button type="button" className="botao-secundario" onClick={() => setSelecionadas([])}>
                    Limpar seleção
                  </button>
                )}
              </div>
              {avisoConjunto && (
                <div className="aviso" role="status"><p>{avisoConjunto}</p></div>
              )}
              <h4>Relatórios conjuntos ({conjuntos.length})</h4>
              {conjuntos.length === 0 ? (
                <p className="form-dica">
                  Nenhum ainda: marque os exames acima e gere o primeiro. Dá para gerar
                  outro conjunto com outra seleção, sem refazer conferência.
                </p>
              ) : (
                <ul className="ficha-lista">
                  {conjuntos.map((conjunto) => {
                    const desatualizado = conjuntoDesatualizado(conjunto, analises);
                    const datas = analises
                      .filter((a) => conjunto.analise_ids.includes(a.id))
                      .map((a) => formatarData(a.data_coleta ?? a.created_at))
                      .join(" · ");
                    return (
                      <li key={conjunto.id}>
                        <strong>Completo e temporal</strong> — {datas}
                        {desatualizado
                          ? " · uma análise individual foi corrigida depois: regenere para atualizar, sem perder suas edições de texto."
                          : ""}
                        <span className="card-acoes-botoes">
                          <Link className="botao-primario" href={`/pacientes/${paciente.id}/conjunto/${conjunto.id}`}>
                            <FileText size={15} aria-hidden /> Abrir relatório conjunto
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
                                  "Relatório conjunto regenerado com as correções das análises individuais.",
                                )
                              }
                            >
                              Regenerar
                            </button>
                          )}
                          <button
                            type="button"
                            className="botao-secundario"
                            disabled={ocupado}
                            onClick={() =>
                              void salvarConjuntos(
                                desfazerRelatorioConjunto(conjuntos, conjunto.id),
                                "Seleção desfeita: só o relatório conjunto saiu. As análises individuais continuam intactas.",
                              )
                            }
                          >
                            Desfazer seleção
                          </button>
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
