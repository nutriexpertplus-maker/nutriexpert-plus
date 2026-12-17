"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Copy, Download, Pencil, Plus, Printer, Trash2, X } from "lucide-react";
import {
  formatarData,
  formatarNumero,
  rotuloServico,
  type Analise,
  type Paciente,
  type ResultadoAnalise,
} from "@/lib/fase-b";
import {
  CAMPOS_ANTROPOMETRIA,
  PAINEIS_EXAMES,
  calcularImc,
  montarComparativo,
  montarLinhaDoTempo,
  relacaoCinturaQuadril,
  validarEvolucao,
  type EvolucaoProntuario,
  type PrescricaoManual,
  type SolicitacaoExames,
} from "@/lib/paciente-area";
import { salvarExtensoesPaciente } from "@/lib/fase-b-dados";
import type { AnamneseLink } from "@/lib/anamnese-link";

type Props = {
  paciente: Paciente;
  analises: Analise[];
  resultados: ResultadoAnalise[];
  links: AnamneseLink[];
  aoSalvarPaciente: (paciente: Paciente) => void;
};

function novoId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function baixarTexto(nomeArquivo: string, texto: string) {
  const blob = new Blob([texto], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeArquivo;
  a.click();
  URL.revokeObjectURL(url);
}

function useSalvarExtensoes(props: Props) {
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  async function salvar(
    extensoes: Parameters<typeof salvarExtensoesPaciente>[1],
  ): Promise<boolean> {
    setOcupado(true);
    setErro(null);
    try {
      const atualizado = await salvarExtensoesPaciente(props.paciente.id, extensoes);
      props.aoSalvarPaciente(atualizado);
      return true;
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar. Tente de novo.");
      return false;
    } finally {
      setOcupado(false);
    }
  }
  return { erro, ocupado, salvar };
}

function AvisoErro({ erro }: { erro: string | null }) {
  if (!erro) return null;
  return (
    <div className="aviso aviso-erro mensagem-erro" role="alert">
      <p>Não foi possível salvar: {erro}</p>
    </div>
  );
}

/** Visão geral: contadores, pendências e linha do tempo do paciente. */
export function PacienteVisaoGeral(props: Props & { irParaAba: (aba: string) => void }) {
  const { paciente, analises, links } = props;
  const evolucoes = paciente.anamnese?.prontuario_evolucoes ?? [];
  const prescricoes = paciente.anamnese?.prescricoes_manuais ?? [];
  const solicitacoes = paciente.anamnese?.solicitacoes_exames ?? [];
  const respostasPendentes = links.filter((l) => l.status === "respondido").length;
  const proximoRetorno = [...evolucoes]
    .filter((e) => e.data_retorno)
    .sort((a, b) => b.data_consulta.localeCompare(a.data_consulta))[0];
  const eventos = montarLinhaDoTempo({
    cadastroEm: paciente.created_at,
    analises,
    evolucoes,
    prescricoes,
    solicitacoes,
    linksAnamnese: links,
  });
  return (
    <>
      <div className="paciente-contadores">
        <button type="button" className="paciente-contador" onClick={() => props.irParaAba("exames")}>
          <strong>{analises.length}</strong><span>Análises / exames</span>
        </button>
        <button type="button" className="paciente-contador" onClick={() => props.irParaAba("prontuario")}>
          <strong>{evolucoes.length}</strong><span>Evoluções</span>
        </button>
        <button type="button" className="paciente-contador" onClick={() => props.irParaAba("prescricoes")}>
          <strong>{prescricoes.length}</strong><span>Prescrições manuais</span>
        </button>
        <button type="button" className="paciente-contador" onClick={() => props.irParaAba("solicitar")}>
          <strong>{solicitacoes.length}</strong><span>Solicitações de exames</span>
        </button>
      </div>
      {respostasPendentes > 0 && (
        <div className="aviso aviso-atencao">
          <p>
            {respostasPendentes} resposta(s) de anamnese aguardando sua revisão na aba
            Anamnese. Nada entra na ficha sem você aplicar.
          </p>
        </div>
      )}
      {proximoRetorno?.data_retorno && (
        <section className="ficha-secao">
          <h3>Próximo retorno registrado</h3>
          <p>
            {formatarData(proximoRetorno.data_retorno)}
            {proximoRetorno.observacoes_retorno
              ? ` — ${proximoRetorno.observacoes_retorno}`
              : ""}
          </p>
        </section>
      )}
      <section className="ficha-secao" aria-labelledby="linha-tempo-titulo">
        <h3 id="linha-tempo-titulo">Linha do tempo</h3>
        <ol className="linha-tempo">
          {eventos.map((evento) => (
            <li key={evento.id}>
              <span className="linha-tempo-periodo">{formatarData(evento.data)}</span>
              <p>
                {evento.href ? (
                  <Link className="link-acao" href={evento.href}>{evento.titulo}</Link>
                ) : (
                  <strong>{evento.titulo}</strong>
                )}{" "}
                — {evento.detalhe}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

const EVOLUCAO_VAZIA = (): EvolucaoProntuario => ({
  id: novoId(),
  data_consulta: new Date().toISOString().slice(0, 10),
  analise_id: null,
  antropometria: {},
  sintomas_queixas: "",
  exame_fisico: "",
  diagnostico_nutricional: "",
  plano_tratamento: "",
  plano_alimentar: "",
  suplementacao_prescrita: "",
  orientacoes_gerais: "",
  data_retorno: "",
  observacoes_retorno: "",
  criado_em: new Date().toISOString(),
  atualizado_em: new Date().toISOString(),
});

/** Prontuário: histórico de evoluções + formulário de nova evolução. */
export function PacienteProntuario(props: Props) {
  const evolucoes = useMemo(
    () =>
      [...(props.paciente.anamnese?.prontuario_evolucoes ?? [])].sort((a, b) =>
        b.data_consulta.localeCompare(a.data_consulta),
      ),
    [props.paciente.anamnese],
  );
  const [formulario, setFormulario] = useState<EvolucaoProntuario | null>(null);
  const [excluindo, setExcluindo] = useState<EvolucaoProntuario | null>(null);
  const { erro, ocupado, salvar } = useSalvarExtensoes(props);
  const [problema, setProblema] = useState<string | null>(null);

  async function salvarEvolucao() {
    if (!formulario) return;
    const validacao = validarEvolucao(formulario);
    if (validacao) {
      setProblema(validacao);
      return;
    }
    setProblema(null);
    const atualizada = { ...formulario, atualizado_em: new Date().toISOString() };
    const lista = evolucoes.some((e) => e.id === atualizada.id)
      ? evolucoes.map((e) => (e.id === atualizada.id ? atualizada : e))
      : [atualizada, ...evolucoes];
    if (await salvar({ prontuario_evolucoes: lista })) setFormulario(null);
  }

  const imc = formulario
    ? calcularImc(formulario.antropometria.peso_kg, formulario.antropometria.altura_cm)
    : null;
  const rcq = formulario
    ? relacaoCinturaQuadril(
        formulario.antropometria.circ_abdominal_cm,
        formulario.antropometria.circ_quadril_cm,
      )
    : null;

  return (
    <section className="ficha-secao" aria-labelledby="prontuario-titulo">
      <div className="meus-cabecalho">
        <div>
          <h3 id="prontuario-titulo">Prontuário — histórico de evoluções</h3>
          <p className="descricao">
            Consulta, antropometria, avaliação, conduta e retorno, salvos no seu
            Supabase junto à ficha do paciente.
          </p>
        </div>
        <button type="button" className="botao-primario" onClick={() => setFormulario(EVOLUCAO_VAZIA())}>
          <Plus size={17} aria-hidden /> Nova evolução
        </button>
      </div>
      <AvisoErro erro={erro} />
      {evolucoes.length === 0 && !formulario && (
        <p>Nenhuma evolução registrada ainda. Use “Nova evolução” na primeira consulta.</p>
      )}
      <ul className="ficha-lista historico-lista">
        {evolucoes.map((evolucao) => {
          const imcEvolucao = calcularImc(
            evolucao.antropometria.peso_kg,
            evolucao.antropometria.altura_cm,
          );
          return (
            <li key={evolucao.id}>
              <span>
                <strong>{formatarData(evolucao.data_consulta)}</strong>
                <span className="composicao-nota">
                  {evolucao.antropometria.peso_kg ? ` · Peso ${evolucao.antropometria.peso_kg} kg` : ""}
                  {imcEvolucao !== null ? ` · IMC ${formatarNumero(imcEvolucao)}` : ""}
                  {evolucao.diagnostico_nutricional.trim()
                    ? ` · ${evolucao.diagnostico_nutricional.trim()}`
                    : ""}
                  {evolucao.data_retorno
                    ? ` · Retorno ${formatarData(evolucao.data_retorno)}`
                    : ""}
                </span>
              </span>
              <span className="card-acoes-botoes">
                <button type="button" className="botao-icone" aria-label="Editar evolução" onClick={() => setFormulario(evolucao)}>
                  <Pencil size={16} aria-hidden />
                </button>
                <button type="button" className="botao-icone botao-icone-perigo" aria-label="Excluir evolução" onClick={() => setExcluindo(evolucao)}>
                  <Trash2 size={16} aria-hidden />
                </button>
              </span>
            </li>
          );
        })}
      </ul>

      {formulario && (
        <div className="paciente-formulario">
          <h4>{evolucoes.some((e) => e.id === formulario.id) ? "Editar evolução" : "Nova evolução"}</h4>
          <div className="form-grade">
            <label className="filtro">
              <span>Data da consulta *</span>
              <input type="date" value={formulario.data_consulta}
                onChange={(e) => setFormulario({ ...formulario, data_consulta: e.target.value })} />
            </label>
            <label className="filtro">
              <span>Vincular a exame (opcional)</span>
              <select value={formulario.analise_id ?? ""}
                onChange={(e) => setFormulario({ ...formulario, analise_id: e.target.value || null })}>
                <option value="">Nenhum</option>
                {props.analises.map((analise) => (
                  <option key={analise.id} value={analise.id}>
                    Análise de {formatarData(analise.data_coleta ?? analise.created_at)} — {analise.servicos.map(rotuloServico).join("; ") || "sem serviço"}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <h4>Antropometria</h4>
          <div className="form-grade paciente-antropometria">
            {CAMPOS_ANTROPOMETRIA.map((campo) => (
              <label key={campo.chave} className="filtro">
                <span>{campo.rotulo}</span>
                <input type="text" inputMode="decimal" placeholder={campo.dica}
                  value={formulario.antropometria[campo.chave] ?? ""}
                  onChange={(e) =>
                    setFormulario({
                      ...formulario,
                      antropometria: { ...formulario.antropometria, [campo.chave]: e.target.value },
                    })
                  } />
              </label>
            ))}
            <label className="filtro">
              <span>IMC (calculado)</span>
              <input type="text" readOnly value={imc !== null ? formatarNumero(imc) : "—"} />
            </label>
            <label className="filtro">
              <span>Relação cintura/quadril (calculada)</span>
              <input type="text" readOnly value={rcq !== null ? formatarNumero(rcq) : "—"} />
            </label>
          </div>
          <h4>Avaliação e conduta</h4>
          <div className="form-grade">
            {(
              [
                ["sintomas_queixas", "Sintomas atuais / queixas"],
                ["exame_fisico", "Observações do exame físico"],
                ["diagnostico_nutricional", "Diagnóstico nutricional"],
                ["plano_tratamento", "Plano de tratamento"],
                ["plano_alimentar", "Plano alimentar prescrito"],
                ["suplementacao_prescrita", "Suplementação prescrita"],
                ["orientacoes_gerais", "Orientações gerais"],
              ] as [keyof EvolucaoProntuario, string][]
            ).map(([chave, rotulo]) => (
              <label key={chave} className="filtro form-largo">
                <span>{rotulo}</span>
                <textarea rows={3} value={String(formulario[chave] ?? "")}
                  onChange={(e) => setFormulario({ ...formulario, [chave]: e.target.value })} />
              </label>
            ))}
            <label className="filtro">
              <span>Data de retorno</span>
              <input type="date" value={formulario.data_retorno}
                onChange={(e) => setFormulario({ ...formulario, data_retorno: e.target.value })} />
            </label>
            <label className="filtro">
              <span>Observações do retorno</span>
              <input type="text" placeholder="Ex.: trazer novos exames" value={formulario.observacoes_retorno}
                onChange={(e) => setFormulario({ ...formulario, observacoes_retorno: e.target.value })} />
            </label>
          </div>
          {problema && (
            <div className="aviso aviso-erro mensagem-erro" role="alert"><p>{problema}</p></div>
          )}
          <div className="modal-rodape">
            <button type="button" className="botao-secundario" onClick={() => setFormulario(null)} disabled={ocupado}>
              <X size={16} aria-hidden /> Cancelar
            </button>
            <button type="button" className="botao-primario" onClick={() => void salvarEvolucao()} disabled={ocupado}>
              {ocupado ? "Salvando..." : "Salvar evolução"}
            </button>
          </div>
        </div>
      )}

      {excluindo && (
        <div className="modal-fundo" role="dialog" aria-modal="true">
          <div className="modal-cartao modal-cartao-pequeno">
            <h2>Excluir evolução?</h2>
            <p>A evolução de {formatarData(excluindo.data_consulta)} será apagada. Sem desfazer.</p>
            <div className="modal-rodape">
              <button type="button" className="botao-secundario" onClick={() => setExcluindo(null)} disabled={ocupado}>Cancelar</button>
              <button type="button" className="botao-perigo" disabled={ocupado}
                onClick={async () => {
                  if (await salvar({ prontuario_evolucoes: evolucoes.filter((e) => e.id !== excluindo.id) })) {
                    setExcluindo(null);
                  }
                }}>
                Excluir evolução
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/** Prescrições: manuais salvas + análises concluídas como origem. */
export function PacientePrescricoes(props: Props) {
  const prescricoes = useMemo(
    () =>
      [...(props.paciente.anamnese?.prescricoes_manuais ?? [])].sort((a, b) =>
        b.data.localeCompare(a.data),
      ),
    [props.paciente.anamnese],
  );
  const [formulario, setFormulario] = useState<PrescricaoManual | null>(null);
  const [vendo, setVendo] = useState<PrescricaoManual | null>(null);
  const { erro, ocupado, salvar } = useSalvarExtensoes(props);
  const [problema, setProblema] = useState<string | null>(null);

  async function salvarPrescricao() {
    if (!formulario) return;
    if (!formulario.titulo.trim() || !formulario.texto.trim()) {
      setProblema("Informe título e texto da prescrição.");
      return;
    }
    setProblema(null);
    const atualizada = { ...formulario, atualizado_em: new Date().toISOString() };
    const lista = prescricoes.some((p) => p.id === atualizada.id)
      ? prescricoes.map((p) => (p.id === atualizada.id ? atualizada : p))
      : [atualizada, ...prescricoes];
    if (await salvar({ prescricoes_manuais: lista })) setFormulario(null);
  }

  return (
    <section className="ficha-secao" aria-labelledby="prescricoes-titulo">
      <div className="meus-cabecalho">
        <div>
          <h3 id="prescricoes-titulo">Prescrições</h3>
          <p className="descricao">
            Prescrição manual escrita por você. O sistema não prescreve sozinho:
            sugestões da análise continuam sendo sugestões para sua avaliação.
          </p>
        </div>
        <button type="button" className="botao-primario"
          onClick={() =>
            setFormulario({
              id: novoId(), titulo: "", data: new Date().toISOString().slice(0, 10),
              status: "rascunho", texto: "",
              criado_em: new Date().toISOString(), atualizado_em: new Date().toISOString(),
            })
          }>
          <Plus size={17} aria-hidden /> Nova prescrição manual
        </button>
      </div>
      <AvisoErro erro={erro} />
      {prescricoes.length === 0 && props.analises.length === 0 && !formulario && (
        <p>Nenhuma prescrição ainda. Crie uma manual ou gere uma análise primeiro.</p>
      )}
      <div className="paciente-tabela-wrap">
        <table className="paciente-tabela">
          <thead>
            <tr><th>Título</th><th>Origem</th><th>Data</th><th>Status</th><th>Ações</th></tr>
          </thead>
          <tbody>
            {prescricoes.map((prescricao) => (
              <tr key={prescricao.id}>
                <td>{prescricao.titulo}</td>
                <td><span className="selo">Manual</span></td>
                <td>{formatarData(prescricao.data)}</td>
                <td>{prescricao.status === "pronta" ? "Pronta" : "Rascunho"}</td>
                <td>
                  <span className="card-acoes-botoes">
                    <button type="button" className="botao-secundario" onClick={() => setVendo(prescricao)}>Ver</button>
                    <button type="button" className="botao-icone" aria-label="Baixar prescrição"
                      onClick={() => baixarTexto(`prescricao-${prescricao.data}.txt`, `${prescricao.titulo}\nPaciente: ${props.paciente.nome}\nData: ${formatarData(prescricao.data)}\n\n${prescricao.texto}`)}>
                      <Download size={16} aria-hidden />
                    </button>
                    <button type="button" className="botao-icone" aria-label="Editar prescrição" onClick={() => setFormulario(prescricao)}>
                      <Pencil size={16} aria-hidden />
                    </button>
                    <button type="button" className="botao-icone botao-icone-perigo" aria-label="Excluir prescrição"
                      onClick={() => void salvar({ prescricoes_manuais: prescricoes.filter((p) => p.id !== prescricao.id) })}>
                      <Trash2 size={16} aria-hidden />
                    </button>
                  </span>
                </td>
              </tr>
            ))}
            {props.analises.map((analise) => (
              <tr key={analise.id}>
                <td>Relatório de análise — {analise.servicos.map(rotuloServico).join("; ") || "exame"}</td>
                <td><span className="selo">Do exame</span></td>
                <td>{formatarData(analise.data_coleta ?? analise.created_at)}</td>
                <td>{analise.status === "concluido" ? "Concluída" : "Rascunho"}</td>
                <td><Link className="link-acao" href={`/analises/${analise.id}`}>Ver resultado</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {formulario && (
        <div className="paciente-formulario">
          <h4>{prescricoes.some((p) => p.id === formulario.id) ? "Editar prescrição" : "Nova prescrição manual"}</h4>
          <div className="form-grade">
            <label className="filtro form-largo">
              <span>Título *</span>
              <input type="text" value={formulario.titulo} placeholder="Ex.: Suplementação oral — fase 1"
                onChange={(e) => setFormulario({ ...formulario, titulo: e.target.value })} />
            </label>
            <label className="filtro">
              <span>Data</span>
              <input type="date" value={formulario.data}
                onChange={(e) => setFormulario({ ...formulario, data: e.target.value })} />
            </label>
            <label className="filtro">
              <span>Status</span>
              <select value={formulario.status}
                onChange={(e) => setFormulario({ ...formulario, status: e.target.value as PrescricaoManual["status"] })}>
                <option value="rascunho">Rascunho</option>
                <option value="pronta">Pronta</option>
              </select>
            </label>
            <label className="filtro form-largo">
              <span>Texto da prescrição *</span>
              <textarea rows={8} value={formulario.texto}
                placeholder="Ativos, doses, horários e orientações, do seu jeito."
                onChange={(e) => setFormulario({ ...formulario, texto: e.target.value })} />
            </label>
          </div>
          {problema && <div className="aviso aviso-erro mensagem-erro" role="alert"><p>{problema}</p></div>}
          <div className="modal-rodape">
            <button type="button" className="botao-secundario" onClick={() => setFormulario(null)} disabled={ocupado}>Cancelar</button>
            <button type="button" className="botao-primario" onClick={() => void salvarPrescricao()} disabled={ocupado}>
              {ocupado ? "Salvando..." : "Salvar prescrição"}
            </button>
          </div>
        </div>
      )}

      {vendo && (
        <div className="modal-fundo" role="dialog" aria-modal="true">
          <div className="modal-cartao">
            <div className="modal-cabecalho">
              <div>
                <h2>{vendo.titulo}</h2>
                <p>{props.paciente.nome} · {formatarData(vendo.data)} · {vendo.status === "pronta" ? "Pronta" : "Rascunho"}</p>
              </div>
              <button type="button" className="botao-icone" aria-label="Fechar" onClick={() => setVendo(null)}>
                <X size={18} aria-hidden />
              </button>
            </div>
            <pre className="paciente-texto-longo">{vendo.texto}</pre>
          </div>
        </div>
      )}
    </section>
  );
}

/** Solicitar exames: painéis prontos editáveis ou lista do zero. */
export function PacienteSolicitarExames(props: Props) {
  const solicitacoes = useMemo(
    () =>
      [...(props.paciente.anamnese?.solicitacoes_exames ?? [])].sort((a, b) =>
        b.data.localeCompare(a.data),
      ),
    [props.paciente.anamnese],
  );
  const [montando, setMontando] = useState<SolicitacaoExames | null>(null);
  const [exameExtra, setExameExtra] = useState("");
  const [copiado, setCopiado] = useState<string | null>(null);
  const { erro, ocupado, salvar } = useSalvarExtensoes(props);
  const [problema, setProblema] = useState<string | null>(null);

  function comecar(painelId: string | null) {
    const painel = PAINEIS_EXAMES.find((p) => p.id === painelId);
    setMontando({
      id: novoId(),
      titulo: painel ? painel.titulo : "Solicitação de exames",
      data: new Date().toISOString().slice(0, 10),
      painel: painel?.id ?? null,
      exames: painel ? [...painel.exames] : [],
      observacoes: "",
      status: "rascunho",
      criado_em: new Date().toISOString(),
      atualizado_em: new Date().toISOString(),
    });
  }

  function textoSolicitacao(solicitacao: SolicitacaoExames): string {
    return [
      `Solicitação de exames — ${props.paciente.nome}`,
      `Data: ${formatarData(solicitacao.data)}`,
      "",
      ...solicitacao.exames.map((exame) => `- ${exame}`),
      ...(solicitacao.observacoes.trim() ? ["", `Observações: ${solicitacao.observacoes.trim()}`] : []),
    ].join("\n");
  }

  async function salvarSolicitacao() {
    if (!montando) return;
    if (!montando.titulo.trim() || montando.exames.length === 0) {
      setProblema("Informe o título e marque ao menos um exame.");
      return;
    }
    setProblema(null);
    const atualizada = { ...montando, atualizado_em: new Date().toISOString() };
    const lista = solicitacoes.some((s) => s.id === atualizada.id)
      ? solicitacoes.map((s) => (s.id === atualizada.id ? atualizada : s))
      : [atualizada, ...solicitacoes];
    if (await salvar({ solicitacoes_exames: lista })) setMontando(null);
  }

  return (
    <section className="ficha-secao" aria-labelledby="solicitar-titulo">
      <div className="meus-cabecalho">
        <div>
          <h3 id="solicitar-titulo">Solicitações de exames</h3>
          <p className="descricao">
            Monte um painel pronto ou do zero, ajuste exame a exame e copie/baixe a
            solicitação. Cabeçalho e assinatura em PDF ficam para a etapa de
            configurações do documento.
          </p>
        </div>
        <button type="button" className="botao-primario" onClick={() => comecar(null)}>
          <Plus size={17} aria-hidden /> Nova solicitação
        </button>
      </div>
      <AvisoErro erro={erro} />

      {!montando && (
        <>
          <h4>Painéis prontos (sugestões editáveis)</h4>
          <div className="grade-ativos paciente-paineis">
            {PAINEIS_EXAMES.map((painel) => (
              <article className="cartao card-ativo" key={painel.id}>
                <h3 className="card-titulo">{painel.titulo}</h3>
                <p className="card-texto">{painel.descricao}</p>
                <p className="card-texto">{painel.exames.length} exames</p>
                <button type="button" className="botao-secundario" onClick={() => comecar(painel.id)}>
                  Usar este painel
                </button>
              </article>
            ))}
          </div>
        </>
      )}

      {montando && (
        <div className="paciente-formulario">
          <h4>Montar solicitação</h4>
          <div className="form-grade">
            <label className="filtro">
              <span>Título *</span>
              <input type="text" value={montando.titulo}
                onChange={(e) => setMontando({ ...montando, titulo: e.target.value })} />
            </label>
            <label className="filtro">
              <span>Data</span>
              <input type="date" value={montando.data}
                onChange={(e) => setMontando({ ...montando, data: e.target.value })} />
            </label>
            <label className="filtro">
              <span>Status</span>
              <select value={montando.status}
                onChange={(e) => setMontando({ ...montando, status: e.target.value as SolicitacaoExames["status"] })}>
                <option value="rascunho">Rascunho</option>
                <option value="pronta">Pronta</option>
              </select>
            </label>
          </div>
          <p className="form-dica">{montando.exames.length} exame(s) marcado(s). Desmarque o que não quiser pedir.</p>
          <div className="paciente-exames-marcados">
            {montando.exames.map((exame) => (
              <label key={exame} className="anamnese-chip anamnese-chip-ativo paciente-exame-chip">
                <input type="checkbox" checked
                  onChange={() =>
                    setMontando({ ...montando, exames: montando.exames.filter((e) => e !== exame) })
                  } />
                {exame}
              </label>
            ))}
            {montando.exames.length === 0 && <p>Nenhum exame marcado ainda. Adicione abaixo.</p>}
          </div>
          <div className="lancamento-linha">
            <label className="filtro">
              <span>Adicionar exame</span>
              <input type="text" value={exameExtra} placeholder="Nome do exame"
                onChange={(e) => setExameExtra(e.target.value)} />
            </label>
            <button type="button" className="botao-secundario"
              onClick={() => {
                const nome = exameExtra.trim();
                if (nome && !montando.exames.includes(nome)) {
                  setMontando({ ...montando, exames: [...montando.exames, nome] });
                }
                setExameExtra("");
              }}>
              <Plus size={16} aria-hidden /> Adicionar
            </button>
          </div>
          <label className="filtro form-largo">
            <span>Observações para o laboratório</span>
            <textarea rows={2} value={montando.observacoes}
              placeholder="Ex.: jejum de 12 horas, coletar pela manhã"
              onChange={(e) => setMontando({ ...montando, observacoes: e.target.value })} />
          </label>
          {problema && <div className="aviso aviso-erro mensagem-erro" role="alert"><p>{problema}</p></div>}
          <div className="modal-rodape">
            <button type="button" className="botao-secundario" onClick={() => setMontando(null)} disabled={ocupado}>Cancelar</button>
            <button type="button" className="botao-primario" onClick={() => void salvarSolicitacao()} disabled={ocupado}>
              {ocupado ? "Salvando..." : "Salvar solicitação"}
            </button>
          </div>
        </div>
      )}

      <h4>Histórico de solicitações ({solicitacoes.length})</h4>
      {solicitacoes.length === 0 ? (
        <p>Nenhuma solicitação salva ainda.</p>
      ) : (
        <ul className="ficha-lista historico-lista">
          {solicitacoes.map((solicitacao) => (
            <li key={solicitacao.id}>
              <span>
                <strong>{solicitacao.titulo}</strong>
                <span className="composicao-nota">
                  {" "}· {formatarData(solicitacao.data)} · {solicitacao.exames.length} exame(s) ·{" "}
                  {solicitacao.status === "pronta" ? "Pronta" : "Rascunho"}
                </span>
              </span>
              <span className="card-acoes-botoes">
                <button type="button" className="botao-icone" aria-label="Copiar solicitação"
                  onClick={async () => {
                    await navigator.clipboard.writeText(textoSolicitacao(solicitacao));
                    setCopiado(solicitacao.id);
                  }}>
                  <Copy size={16} aria-hidden />
                </button>
                <button type="button" className="botao-icone" aria-label="Baixar solicitação"
                  onClick={() => baixarTexto(`solicitacao-exames-${solicitacao.data}.txt`, textoSolicitacao(solicitacao))}>
                  <Download size={16} aria-hidden />
                </button>
                <button type="button" className="botao-icone" aria-label="Imprimir página" onClick={() => window.print()}>
                  <Printer size={16} aria-hidden />
                </button>
                <button type="button" className="botao-icone" aria-label="Editar solicitação" onClick={() => setMontando(solicitacao)}>
                  <Pencil size={16} aria-hidden />
                </button>
                <button type="button" className="botao-icone botao-icone-perigo" aria-label="Excluir solicitação"
                  onClick={() => void salvar({ solicitacoes_exames: solicitacoes.filter((s) => s.id !== solicitacao.id) })}>
                  <Trash2 size={16} aria-hidden />
                </button>
              </span>
              {copiado === solicitacao.id && <span className="selo">Copiado</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Comparativo de marcadores entre coletas, sem interpretação automática. */
export function PacienteComparativo(props: Props) {
  const linhas = useMemo(
    () => montarComparativo(props.analises, props.resultados),
    [props.analises, props.resultados],
  );
  const datas = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const linha of linhas) {
      for (const valor of linha.valores) mapa.set(valor.analiseId, valor.data);
    }
    return [...mapa.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  }, [linhas]);

  return (
    <section className="ficha-secao" aria-labelledby="comparativo-titulo">
      <h3 id="comparativo-titulo">Comparativo de exames</h3>
      <p className="descricao">
        Evolução dos marcadores lançados em 2 ou mais coletas, com variação entre a
        primeira e a última. Organização dos dados para sua avaliação — sem
        interpretação automática.
      </p>
      {linhas.length === 0 ? (
        <p>
          Ainda não há marcador repetido em duas coletas. Lance uma nova análise com os
          mesmos marcadores e o comparativo aparece aqui.
        </p>
      ) : (
        <div className="paciente-tabela-wrap">
          <table className="paciente-tabela">
            <thead>
              <tr>
                <th>Marcador</th>
                {datas.map(([id, data]) => (
                  <th key={id}>{formatarData(data)}</th>
                ))}
                <th>Variação</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((linha) => (
                <tr key={linha.marcadorId}>
                  <td>
                    {linha.nome}
                    {linha.unidade ? <span className="composicao-nota"> ({linha.unidade})</span> : null}
                  </td>
                  {datas.map(([id]) => {
                    const valor = linha.valores.find((v) => v.analiseId === id);
                    return (
                      <td key={id}>
                        {valor
                          ? valor.valor !== null
                            ? formatarNumero(valor.valor)
                            : (valor.valorTexto ?? "—")
                          : "—"}
                      </td>
                    );
                  })}
                  <td>
                    {linha.variacaoPercentual !== null
                      ? `${linha.variacaoPercentual > 0 ? "+" : ""}${formatarNumero(linha.variacaoPercentual)}%`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
