"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FlaskConical,
  Pencil,
  Plus,
  RotateCcw,
  Salad,
  Sparkles,
  Syringe,
  Trash2,
  X,
} from "lucide-react";
import BarraLeitura from "@/components/BarraLeitura";
import LinhaCiclo from "@/components/LinhaCiclo";
import UploadLaudo, { ConferenciaLaudo, type AnexoAnalisado } from "@/components/UploadLaudo";
import {
  agruparColetasPorData,
  avaliarExclusaoColeta,
  bloqueiosParaConferir,
  coletaEstaVazia,
  dataDoNomeArquivo,
  editarResultadoColeta,
  excluirColeta,
  novaColetaManual,
  reabrirItemColeta,
  removerResultadoColeta,
  type BloqueioFluxo,
  type ColetaTrabalho,
} from "@/lib/laudo-lote";
import {
  calcularCiclo,
  ehSexoFeminino,
  ehSexoMasculino,
  montarContextoCiclo,
  validarContextoCiclo,
  type SituacaoCiclo,
} from "@/lib/ciclo";
import FormularioPaciente from "@/components/FormularioPaciente";
import {
  SERVICOS_ANALISE,
  analisarNumero,
  avisoValorAbsurdo,
  formatarNumero,
  gerarTextoRelatorio,
  idadeEmAnos,
  lerResultado,
  resumoAnamnese,
  secoesAnamnesePreenchidas,
  rotuloServico,
  type Paciente,
  type ResultadoLancado,
} from "@/lib/fase-b";
import {
  criarAnaliseComResultados,
  excluirAnalise,
  listarPacientes,
  salvarRascunhoNovaAnalise,
} from "@/lib/fase-b-dados";
import {
  carregarRascunhosDoNavegador,
  descartarRascunho,
  gravarRascunhosNoNavegador,
  guardarRascunhoNaLista,
  interpretarRascunho,
  limparRascunhoAposGeracao,
  mesclarRascunhos,
  novoIdRascunho,
  rascunhoTemConteudo,
  resumoRascunho,
  type ArmazenamentoRascunho,
  type RascunhoNovaAnalise,
} from "@/lib/rascunho-analise";
import { MARCADORES_LANCAVEIS, buscarMarcador, rotuloSituacao, textoFaixaGovernante, type Marcador } from "@/lib/marcadores";
import { calcularRazoes } from "@/lib/quartis";
import { normalizar } from "@/lib/texto";
import { coberturaDaColeta, resumoFilaUmAUum } from "@/lib/analise-um-a-um";

const ICONES_SERVICO: Record<string, typeof FlaskConical> = {
  exame: FlaskConical,
  plano: Salad,
  injetavel: Syringe,
  peptideos: Sparkles,
};

type Etapa = 1 | 2 | 3 | 4;

/** localStorage do navegador dela, no formato do módulo de rascunho. */
const armazenamentoNavegador: ArmazenamentoRascunho = {
  ler: (chave) => window.localStorage.getItem(chave),
  gravar: (chave, valor) => window.localStorage.setItem(chave, valor),
  remover: (chave) => window.localStorage.removeItem(chave),
};

function horaDoRascunho(iso: string): string {
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "";
  return data.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Nova Análise em 3 passos (Serviços, Paciente, Exame) + conferência
 * item a item antes de gerar. O lançamento é manual: buscar o
 * marcador nos 92, lançar só o valor, ver a barrinha na hora.
 * Nada é analisado nem salvo sem a conferência confirmada.
 */

/**
 * Linha de resultado lançado, editável no lugar: corrigir
 * valor/unidade ou remover sem perder os demais — vale na lista da
 * coleta e na revisão final antes de gerar.
 */
function LinhaResultadoEditavel({
  marcador,
  resultado,
  leituraTitulo,
  rotuloQuartil,
  aoCorrigir,
  aoRemover,
  aoReabrir,
}: {
  marcador: Marcador;
  resultado: ResultadoLancado;
  leituraTitulo: string;
  rotuloQuartil?: string | null;
  aoCorrigir: (resultado: ResultadoLancado, valorTexto: string) => void;
  aoRemover: () => void;
  /** Item vindo de anexo: voltar para a conferência e decidir de novo. */
  aoReabrir?: () => void;
}) {
  const [editando, setEditando] = useState(false);
  const [valorTexto, setValorTexto] = useState(
    resultado.valor !== null
      ? formatarNumero(resultado.valor)
      : (resultado.valor_texto ?? ""),
  );
  const [unidade, setUnidade] = useState(resultado.unidade);
  const quantitativo = marcador.tipo_resultado === "quantitativo";
  const numero = quantitativo ? analisarNumero(valorTexto) : null;
  const invalido = quantitativo ? numero === null : !valorTexto.trim();
  if (!editando) {
    return (
      <li>
        <span>
          <strong>{marcador.nome}:</strong>{" "}
          {resultado.valor !== null
            ? `${formatarNumero(resultado.valor)} ${resultado.unidade}`
            : resultado.valor_texto}{" "}
          <span className="composicao-nota">· {leituraTitulo}</span>
          {rotuloQuartil && (
            <span className="composicao-nota"> · {rotuloQuartil}</span>
          )}
        </span>
        <span className="card-acoes-botoes">
          <button
            type="button"
            className="botao-secundario"
            onClick={() => {
              setValorTexto(
                resultado.valor !== null
                  ? formatarNumero(resultado.valor)
                  : (resultado.valor_texto ?? ""),
              );
              setUnidade(resultado.unidade);
              setEditando(true);
            }}
          >
            <Pencil size={15} aria-hidden /> Editar aceito
          </button>
          {aoReabrir && (
            <button type="button" className="botao-secundario" onClick={aoReabrir}>
              <RotateCcw size={15} aria-hidden /> Reabrir
            </button>
          )}
          <button
            type="button"
            className="botao-secundario"
            aria-label={`Remover ${marcador.nome} desta coleta`}
            onClick={aoRemover}
          >
            <Trash2 size={15} aria-hidden /> Remover
          </button>
        </span>
      </li>
    );
  }
  return (
    <li>
      <span>
        <strong>{marcador.nome}</strong> — corrigir lançamento
      </span>
      <span className="lancamento-linha">
        <label className="filtro">
          <span>{quantitativo ? "Valor corrigido" : "Resultado corrigido"}</span>
          <input
            type="text"
            inputMode={quantitativo ? "decimal" : "text"}
            value={valorTexto}
            onChange={(e) => setValorTexto(e.target.value)}
          />
        </label>
        <label className="filtro">
          <span>Unidade</span>
          <input
            type="text"
            value={unidade}
            onChange={(e) => setUnidade(e.target.value)}
          />
        </label>
        <button
          type="button"
          className="botao-primario"
          disabled={invalido}
          title={invalido ? "Confira o valor antes de salvar a correção" : undefined}
          onClick={() => {
            aoCorrigir(
              {
                marcador_id: resultado.marcador_id,
                valor: numero,
                valor_texto: quantitativo ? null : valorTexto.trim(),
                unidade: unidade.trim() || marcador.unidade_padrao,
              },
              valorTexto,
            );
            setEditando(false);
          }}
        >
          <Check size={16} aria-hidden /> Salvar correção
        </button>
        <button
          type="button"
          className="botao-secundario"
          onClick={() => setEditando(false)}
        >
          Cancelar
        </button>
      </span>
    </li>
  );
}

/**
 * Lista nomeada do que falta para avançar — mesma validação
 * (`bloqueiosParaConferir`) no topo da etapa e imediatamente acima
 * do botão, nunca abaixo dele nem só no erro do topo da página.
 */
function PainelBloqueios({
  bloqueios,
  aoIrParaBloqueio,
  titulo,
}: {
  bloqueios: BloqueioFluxo[];
  aoIrParaBloqueio: (bloqueio: BloqueioFluxo) => void;
  titulo: string;
}) {
  if (bloqueios.length === 0) return null;
  return (
    <div className="aviso aviso-atencao" role="alert">
      <p>
        <strong>
          {titulo} ({bloqueios.length}):
        </strong>
      </p>
      <ul className="ficha-lista">
        {bloqueios.map((bloqueio, indice) => (
          <li key={`${indice}-${bloqueio.mensagem}`}>
            {bloqueio.mensagem}{" "}
            {bloqueio.coletaId && (
              <button
                type="button"
                className="botao-secundario"
                onClick={() => aoIrParaBloqueio(bloqueio)}
              >
                Ir direto ao ponto
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function FluxoNovaAnalise({
  servicosIniciais,
  pacienteInicialId,
}: {
  servicosIniciais: string[];
  pacienteInicialId?: string;
}) {
  const router = useRouter();
  // Sempre começa nos Serviços, mesmo vindo da ficha da paciente:
// foi entrando por lá que a proprietária não viu as 4 opções.
  const [etapa, setEtapa] = useState<Etapa>(1);
  const [servicos, setServicos] = useState<string[]>(
    servicosIniciais.filter((id) => SERVICOS_ANALISE.some((s) => s.id === id)),
  );
  const [pacientes, setPacientes] = useState<Paciente[] | null>(null);
  const [pacienteId, setPacienteId] = useState(pacienteInicialId ?? "");
  const [buscaPaciente, setBuscaPaciente] = useState("");
  const [cadastrando, setCadastrando] = useState(false);
  const [coletas, setColetas] = useState<ColetaTrabalho[]>([
    novaColetaManual("manual-1"),
  ]);
  const [coletaAtivaId, setColetaAtivaId] = useState("manual-1");
  const [buscaMarcador, setBuscaMarcador] = useState("");
  const [marcadorEscolhido, setMarcadorEscolhido] = useState<Marcador | null>(null);
  const [valorTexto, setValorTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [gerando, setGerando] = useState(false);
  // Rascunho persistente: o trabalho em andamento salva sozinho e
  // pode continuar depois de recarregar/fechar (correção 23/12/2026).
  const rascunhoIdRef = useRef(novoIdRascunho());
  const [rascunhosDisponiveis, setRascunhosDisponiveis] = useState<
    RascunhoNovaAnalise[]
  >([]);
  const [decisaoRascunhoPendente, setDecisaoRascunhoPendente] = useState(false);
  const [rascunhosVerificados, setRascunhosVerificados] = useState(false);
  const decisaoRascunhoTomadaRef = useRef(false);
  const rascunhosDescartadosRef = useRef<Set<string>>(new Set());
  const rascunhoEncerradoRef = useRef(false);
  const pacienteRascunhoSupabaseRef = useRef<string | null>(null);
  const [rascunhoSalvoEm, setRascunhoSalvoEm] = useState<string | null>(null);
  const [rascunhoNoSupabase, setRascunhoNoSupabase] = useState(false);
  // Confirmações na própria tela, nunca window.confirm: em alguns
  // navegadores/webviews a confirmação nativa é bloqueada em
  // silêncio (retorna "não" sem mostrar nada) e o botão parecia
  // morto — foi o que aconteceu com Excluir coleta em 23/12/2026.
  const [confirmandoExclusaoColetaId, setConfirmandoExclusaoColetaId] =
    useState<string | null>(null);
  const [avisoExclusaoColeta, setAvisoExclusaoColeta] = useState<string | null>(
    null,
  );
  const [confirmandoDescartarRascunhoId, setConfirmandoDescartarRascunhoId] =
    useState<string | null>(null);
  const [confirmandoNovaAnalise, setConfirmandoNovaAnalise] = useState(false);
  // Último exame gerado um a um, quando ainda resta fila para conferir.
  const [ultimoGerado, setUltimoGerado] = useState<{
    id: string;
    titulo: string;
  } | null>(null);

  useEffect(() => {
    // Rascunhos deste navegador aparecem na hora; os do Supabase
    // (outro aparelho) entram quando a lista de pacientes chega.
    const doNavegador = carregarRascunhosDoNavegador(armazenamentoNavegador);
    if (doNavegador.length && !decisaoRascunhoTomadaRef.current) {
      setRascunhosDisponiveis(doNavegador);
      setDecisaoRascunhoPendente(true);
    }
    let ativo = true;
    listarPacientes()
      .then((lista) => {
        if (!ativo) return;
        setPacientes(lista);
        const doSupabase = lista
          .map((pacienteDaLista) =>
            interpretarRascunho(pacienteDaLista.anamnese?.rascunho_nova_analise),
          )
          .filter(
            (rascunho) =>
              rascunho !== null &&
              !rascunhosDescartadosRef.current.has(rascunho.id) &&
              rascunhoTemConteudo(rascunho),
          );
        if (doSupabase.length && !decisaoRascunhoTomadaRef.current) {
          setRascunhosDisponiveis((atual) => mesclarRascunhos(atual, doSupabase));
          setDecisaoRascunhoPendente(true);
        }
        setRascunhosVerificados(true);
      })
      .catch((e) => {
        if (!ativo) return;
        setErro(e instanceof Error ? e.message : "Não foi possível carregar os pacientes.");
        setPacientes([]);
        setRascunhosVerificados(true);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const paciente = useMemo(
    () => (pacientes ?? []).find((p) => p.id === pacienteId) ?? null,
    [pacientes, pacienteId],
  );


  /** Fotografia completa do trabalho em andamento, para o rascunho. */
  function montarRascunhoAtual(
    coletasOverride?: ColetaTrabalho[],
    coletaAtivaOverride?: string,
  ): RascunhoNovaAnalise {
    return {
      versao: 1,
      id: rascunhoIdRef.current,
      pacienteId: pacienteId || null,
      pacienteNome:
        paciente?.nome ??
        rascunhosDisponiveis.find((atual) => atual.id === rascunhoIdRef.current)
          ?.pacienteNome ??
        null,
      etapa,
      servicos,
      coletaAtivaId: coletaAtivaOverride ?? coletaAtivaId,
      coletas: coletasOverride ?? coletas,
      buscaMarcador,
      marcadorEscolhidoId: marcadorEscolhido?.id ?? null,
      valorTexto,
      atualizado_em: new Date().toISOString(),
    };
  }
  const montarRascunhoRef = useRef(montarRascunhoAtual);
  montarRascunhoRef.current = montarRascunhoAtual;

  /**
   * Grava o rascunho AGORA (navegador na hora, Supabase em seguida),
   * sem esperar os timers do salvamento automático. Usado ao
   * excluir coleta: recarregar logo depois não pode ressuscitar a
   * coleta excluída a partir de uma cópia antiga do rascunho.
   */
  function persistirRascunhoAgora(
    coletasNovas: ColetaTrabalho[],
    coletaAtivaNova: string,
  ) {
    const rascunho = montarRascunhoAtual(coletasNovas, coletaAtivaNova);
    if (!rascunhoTemConteudo(rascunho)) return;
    gravarRascunhosNoNavegador(
      armazenamentoNavegador,
      guardarRascunhoNaLista(
        carregarRascunhosDoNavegador(armazenamentoNavegador),
        rascunho,
      ),
    );
    setRascunhoSalvoEm(rascunho.atualizado_em);
    if (rascunho.pacienteId) {
      const pacienteDoRascunho = rascunho.pacienteId;
      void salvarRascunhoNovaAnalise(pacienteDoRascunho, rascunho)
        .then(() => {
          pacienteRascunhoSupabaseRef.current = pacienteDoRascunho;
          setRascunhoNoSupabase(true);
        })
        .catch(() => setRascunhoNoSupabase(false));
    }
  }

  // Salvamento automático contínuo: navegador rápido, Supabase em
  // seguida quando há paciente. Pausa enquanto ela decide sobre um
  // rascunho antigo (para não sobrescrever) e enquanto gera.
  useEffect(() => {
    if (
      !rascunhosVerificados ||
      decisaoRascunhoPendente ||
      gerando ||
      rascunhoEncerradoRef.current
    )
      return;
    const rascunho = montarRascunhoRef.current();
    if (!rascunhoTemConteudo(rascunho)) {
      // Esvaziou tudo: o rascunho deste trabalho sai, sem fantasma.
      const restantes = carregarRascunhosDoNavegador(armazenamentoNavegador).filter(
        (atual) => atual.id !== rascunho.id,
      );
      gravarRascunhosNoNavegador(armazenamentoNavegador, restantes);
      setRascunhoSalvoEm(null);
      setRascunhoNoSupabase(false);
      const pacienteAnterior = pacienteRascunhoSupabaseRef.current;
      if (pacienteAnterior) {
        pacienteRascunhoSupabaseRef.current = null;
        void salvarRascunhoNovaAnalise(pacienteAnterior, null).catch(
          () => undefined,
        );
      }
      return;
    }
    const timerNavegador = window.setTimeout(() => {
      gravarRascunhosNoNavegador(
        armazenamentoNavegador,
        guardarRascunhoNaLista(
          carregarRascunhosDoNavegador(armazenamentoNavegador),
          rascunho,
        ),
      );
      setRascunhoSalvoEm(rascunho.atualizado_em);
    }, 400);
    let timerSupabase: number | undefined;
    if (rascunho.pacienteId) {
      const pacienteDoRascunho = rascunho.pacienteId;
      timerSupabase = window.setTimeout(() => {
        void (async () => {
          try {
            const anterior = pacienteRascunhoSupabaseRef.current;
            if (anterior && anterior !== pacienteDoRascunho) {
              // Trocou de paciente no meio: limpa o rascunho do anterior.
              await salvarRascunhoNovaAnalise(anterior, null).catch(
                () => undefined,
              );
            }
            await salvarRascunhoNovaAnalise(pacienteDoRascunho, rascunho);
            pacienteRascunhoSupabaseRef.current = pacienteDoRascunho;
            setRascunhoNoSupabase(true);
          } catch {
            // Fica salvo neste navegador; a próxima alteração tenta de novo.
            setRascunhoNoSupabase(false);
          }
        })();
      }, 1600);
    } else {
      setRascunhoNoSupabase(false);
    }
    return () => {
      window.clearTimeout(timerNavegador);
      if (timerSupabase) window.clearTimeout(timerSupabase);
    };
  }, [
    rascunhosVerificados,
    decisaoRascunhoPendente,
    gerando,
    etapa,
    servicos,
    pacienteId,
    paciente,
    coletas,
    coletaAtivaId,
    buscaMarcador,
    marcadorEscolhido,
    valorTexto,
  ]);

  // Fechar/recarregar no meio da digitação: grava na hora no navegador.
  useEffect(() => {
    function aoSair() {
      if (rascunhoEncerradoRef.current) return;
      const rascunho = montarRascunhoRef.current();
      if (!rascunhoTemConteudo(rascunho)) return;
      gravarRascunhosNoNavegador(
        armazenamentoNavegador,
        guardarRascunhoNaLista(
          carregarRascunhosDoNavegador(armazenamentoNavegador),
          rascunho,
        ),
      );
    }
    window.addEventListener("beforeunload", aoSair);
    return () => window.removeEventListener("beforeunload", aoSair);
  }, []);

  function continuarRascunho(rascunho: RascunhoNovaAnalise) {
    decisaoRascunhoTomadaRef.current = true;
    rascunhoIdRef.current = rascunho.id;
    setServicos(
      rascunho.servicos.filter((id) => SERVICOS_ANALISE.some((s) => s.id === id)),
    );
    setPacienteId(rascunho.pacienteId ?? "");
    setColetas(rascunho.coletas);
    setColetaAtivaId(
      rascunho.coletas.some((coleta) => coleta.id === rascunho.coletaAtivaId)
        ? rascunho.coletaAtivaId
        : (rascunho.coletas[0]?.id ?? ""),
    );
    setBuscaMarcador(rascunho.buscaMarcador);
    setMarcadorEscolhido(
      rascunho.marcadorEscolhidoId
        ? (buscarMarcador(rascunho.marcadorEscolhidoId) ?? null)
        : null,
    );
    setValorTexto(rascunho.valorTexto);
    const pacienteExiste =
      !rascunho.pacienteId ||
      pacientes === null ||
      pacientes.some((p) => p.id === rascunho.pacienteId);
    setEtapa(
      rascunho.servicos.length === 0 ? 1 : pacienteExiste ? rascunho.etapa : 2,
    );
    if (!pacienteExiste) {
      setErro(
        "O paciente deste rascunho não foi encontrado nos cadastros: escolha o paciente para continuar — as coletas e decisões foram mantidas.",
      );
    } else {
      setErro(null);
    }
    setRascunhoSalvoEm(rascunho.atualizado_em);
    setDecisaoRascunhoPendente(false);
  }

  async function apagarRascunhos(rascunhos: RascunhoNovaAnalise[]) {
    for (const rascunho of rascunhos) {
      rascunhosDescartadosRef.current.add(rascunho.id);
      if (rascunho.pacienteId) {
        await salvarRascunhoNovaAnalise(rascunho.pacienteId, null).catch(
          () => undefined,
        );
      }
    }
    gravarRascunhosNoNavegador(
      armazenamentoNavegador,
      carregarRascunhosDoNavegador(armazenamentoNavegador).filter(
        (atual) => !rascunhos.some((rascunho) => rascunho.id === atual.id),
      ),
    );
  }

  // Confirmação em dois toques na própria tela (sem window.confirm,
  // que pode ser bloqueado em silêncio): o primeiro toque arma a
  // confirmação e muda o botão; o segundo executa.
  function descartarUmRascunho(rascunho: RascunhoNovaAnalise) {
    if (confirmandoDescartarRascunhoId !== rascunho.id) {
      setConfirmandoDescartarRascunhoId(rascunho.id);
      setConfirmandoNovaAnalise(false);
      return;
    }
    setConfirmandoDescartarRascunhoId(null);
    const restantes = descartarRascunho(rascunhosDisponiveis, rascunho.id, true);
    void apagarRascunhos([rascunho]);
    setRascunhosDisponiveis(restantes);
    if (restantes.length === 0) {
      decisaoRascunhoTomadaRef.current = true;
      setDecisaoRascunhoPendente(false);
    }
  }

  function comecarNovaAnalise() {
    if (!confirmandoNovaAnalise) {
      setConfirmandoNovaAnalise(true);
      setConfirmandoDescartarRascunhoId(null);
      return;
    }
    setConfirmandoNovaAnalise(false);
    void apagarRascunhos(rascunhosDisponiveis);
    decisaoRascunhoTomadaRef.current = true;
    rascunhoIdRef.current = novoIdRascunho();
    setRascunhosDisponiveis([]);
    setDecisaoRascunhoPendente(false);
    setServicos([]);
    setEtapa(1);
    setRascunhoSalvoEm(null);
    setRascunhoNoSupabase(false);
  }

  const pacientesFiltrados = useMemo(() => {
    const termo = normalizar(buscaPaciente);
    if (!termo) return pacientes ?? [];
    return (pacientes ?? []).filter((p) => normalizar(p.nome).includes(termo));
  }, [pacientes, buscaPaciente]);

  const sugestoesMarcador = useMemo(() => {
    const termo = normalizar(buscaMarcador);
    if (termo.length < 2 || marcadorEscolhido) return [];
    return MARCADORES_LANCAVEIS.filter((marcador) =>
      normalizar(`${marcador.nome} ${marcador.sinonimos.join(" ")} ${marcador.grupo}`).includes(
        termo,
      ),
    ).slice(0, 8);
  }, [buscaMarcador, marcadorEscolhido]);

  const valorNumero = useMemo(
    () =>
      marcadorEscolhido?.tipo_resultado === "quantitativo"
        ? analisarNumero(valorTexto)
        : null,
    [marcadorEscolhido, valorTexto],
  );
  const avisoAbsurdo =
    marcadorEscolhido && valorNumero !== null
      ? avisoValorAbsurdo(marcadorEscolhido, valorNumero)
      : null;

  function selecionarPaciente(p: Paciente) {
    setPacienteId(p.id);
    // Se a anamnese completa já diz menopausa, a caixinha nasce
    // marcada em cada coleta — ela pode trocar antes de concluir.
    const situacaoAnamnese = p.anamnese?.completa?.respostas?.situacao_ciclo;
    if (situacaoAnamnese === "Menopausa") {
      setColetas((atual) =>
        atual.map((c) =>
          c.situacaoCiclo ? c : { ...c, situacaoCiclo: "menopausa" as SituacaoCiclo },
        ),
      );
    }
  }

  function atualizarColeta(id: string, mudanca: Partial<ColetaTrabalho>) {
    setColetas((atual) =>
      atual.map((c) => (c.id === id ? { ...c, ...mudanca } : c)),
    );
  }

  function adicionarAnexos(anexos: AnexoAnalisado[]) {
    const situacaoPadrao: SituacaoCiclo | "" =
      paciente?.anamnese?.completa?.respostas?.situacao_ciclo === "Menopausa"
        ? "menopausa"
        : "";
    const novas: ColetaTrabalho[] = anexos.map((anexo, indice) => ({
      id: `anexo-${Date.now()}-${indice}`,
      titulo: anexo.arquivoNome,
      origem: "anexo",
      dataColeta:
        anexo.laudo.data_coleta ?? dataDoNomeArquivo(anexo.arquivoNome) ?? "",
      laboratorio: anexo.laudo.laboratorio ?? "",
      situacaoCiclo: situacaoPadrao,
      dum: "",
      resultados: [],
      conferencia: anexo.conferencia,
      auditoriaItens: [],
      laudos: [anexo.meta],
    }));
    setColetas((atual) => {
      const manualVazia = atual.filter(
        (c) =>
          c.origem === "manual" &&
          c.resultados.length === 0 &&
          !c.dataColeta &&
          !c.laboratorio,
      );
      const restantes = atual.filter((c) => !manualVazia.includes(c));
      return [...restantes, ...novas];
    });
    if (novas[0]) setColetaAtivaId(novas[0].id);
    setErro(null);
  }

  function alternarServico(id: string) {
    setServicos((atual) =>
      atual.includes(id) ? atual.filter((s) => s !== id) : [...atual, id],
    );
  }

  function escolherMarcador(marcador: Marcador) {
    setMarcadorEscolhido(marcador);
    setBuscaMarcador(marcador.nome);
    setValorTexto("");
    setErro(null);
  }

  const coletaAtiva =
    coletas.find((c) => c.id === coletaAtivaId) ?? coletas[0] ?? null;
  // Coleta vazia (manual criada por engano) não conta como coleta
  // nem como pendência: aparece só para ser excluída ou usada.
  const coletasComConteudo = coletas.filter((c) => !coletaEstaVazia(c));
  const coletasVazias = coletas.length - coletasComConteudo.length;
  const totalResultados = coletas.reduce((total, c) => total + c.resultados.length, 0);
  const pendentesConferencia = coletas.reduce(
    (total, c) => total + c.conferencia.filter((i) => i.decisao === "pendente").length,
    0,
  );
  const exigeCiclo = Boolean(paciente) && !ehSexoMasculino(paciente?.sexo);

  function erroCicloDaColeta(coleta: ColetaTrabalho): string | null {
    if (!paciente || coleta.resultados.length === 0) return null;
    return validarContextoCiclo({
      sexo: paciente.sexo,
      situacao: coleta.situacaoCiclo,
      dum: coleta.dum,
      dataColeta: coleta.dataColeta,
    });
  }

  function contextoPreviaDaColeta(coleta: ColetaTrabalho) {
    if (!exigeCiclo || !coleta.situacaoCiclo || erroCicloDaColeta(coleta)) return null;
    return montarContextoCiclo({
      analiseId: "previsao",
      situacao: coleta.situacaoCiclo,
      dum: coleta.dum,
      dataColeta: coleta.dataColeta,
    });
  }

  const agrupadas = agruparColetasPorData(coletas);
  const coletasSemData = coletas.filter(
    (c) => c.resultados.length > 0 && !c.dataColeta,
  );
  // Bloqueio nunca silencioso: a lista diz o que falta e em qual
  // coleta; o botão explica e rola até o ponto exato.
  const bloqueios = bloqueiosParaConferir(coletas, paciente?.sexo);

  function irParaBloqueio(bloqueio: BloqueioFluxo) {
    if (bloqueio.coletaId) setColetaAtivaId(bloqueio.coletaId);
    setEtapa(3);
    window.setTimeout(() => {
      const prefixo =
        bloqueio.tipo === "ciclo"
          ? "ciclo"
          : bloqueio.tipo === "pendentes"
            ? "conferencia"
            : bloqueio.tipo === "conflito"
              ? "lancados"
              : "coleta";
      const alvo =
        (bloqueio.coletaId
          ? document.getElementById(`${prefixo}-${bloqueio.coletaId}`)
          : null) ??
        (bloqueio.coletaId
          ? document.getElementById(`coleta-${bloqueio.coletaId}`)
          : null);
      alvo?.scrollIntoView({ behavior: "smooth", block: "start" });
      alvo
        ?.querySelector<HTMLElement>("input, button")
        ?.focus({ preventScroll: true });
    }, 60);
  }

  function tentarConferir() {
    if (bloqueios.length) {
      setErro(
        `Ainda falta: ${bloqueios.map((b) => b.mensagem).join(" ")}`,
      );
      irParaBloqueio(bloqueios[0]);
      return;
    }
    setErro(null);
    setEtapa(4);
  }

  function corrigirResultado(
    coletaIds: string[],
    resultado: ResultadoLancado,
    valorTexto: string,
  ) {
    setColetas((atual) =>
      atual.map((c) =>
        coletaIds.includes(c.id) &&
        c.resultados.some((r) => r.marcador_id === resultado.marcador_id)
          ? editarResultadoColeta(c, resultado, valorTexto)
          : c,
      ),
    );
    setErro(null);
  }

  function removerResultado(coletaIds: string[], marcadorId: string) {
    setColetas((atual) =>
      atual.map((c) =>
        coletaIds.includes(c.id) ? removerResultadoColeta(c, marcadorId) : c,
      ),
    );
  }

  function reabrirResultado(coletaIds: string[], marcadorId: string) {
    setColetas((atual) =>
      atual.map((c) =>
        coletaIds.includes(c.id) ? reabrirItemColeta(c, marcadorId) : c,
      ),
    );
    setErro(null);
  }

  /**
   * Excluir coleta criada por engano (manual ou de anexo): vazia
   * sai direto; com resultados lançados, confirmação NA PRÓPRIA
   * TELA (primeiro toque mostra o que se perde, segundo exclui).
   * Antes era window.confirm: quando o navegador/webview bloqueia
   * a confirmação nativa, ela retorna "não" sem mostrar nada e o
   * botão parecia morto (relato dela em 23/12/2026). Ao excluir,
   * retorno visual imediato e rascunho gravado na hora, para a
   * coleta não ressuscitar ao recarregar.
   */
  function excluirColetaDaTela(coleta: ColetaTrabalho) {
    const avaliacao = avaliarExclusaoColeta(coleta);
    if (
      avaliacao.precisaConfirmacao &&
      confirmandoExclusaoColetaId !== coleta.id
    ) {
      setConfirmandoExclusaoColetaId(coleta.id);
      setAvisoExclusaoColeta(null);
      return;
    }
    setConfirmandoExclusaoColetaId(null);
    const restantes = excluirColeta(
      coletas,
      coleta.id,
      true,
      `manual-${Date.now()}`,
    );
    setColetas(restantes);
    const coletaAtivaNova =
      coletaAtivaId === coleta.id ? (restantes[0]?.id ?? "") : coletaAtivaId;
    if (coletaAtivaId === coleta.id) {
      setColetaAtivaId(coletaAtivaNova);
      // Lançamento manual era na coleta excluída: limpa o rascunho dele.
      setMarcadorEscolhido(null);
      setBuscaMarcador("");
      setValorTexto("");
    }
    persistirRascunhoAgora(restantes, coletaAtivaNova);
    setAvisoExclusaoColeta(
      `Coleta “${coleta.titulo}” excluída. Restam ${restantes.filter((c) => !coletaEstaVazia(c)).length} coleta(s) com conteúdo — o rascunho já foi atualizado, ela não volta ao recarregar.`,
    );
    setErro(null);
  }

  /** Cancelar o lançamento manual em andamento, sem tocar nas coletas. */
  function cancelarLancamentoManual() {
    setMarcadorEscolhido(null);
    setBuscaMarcador("");
    setValorTexto("");
    setErro(null);
  }

  function adicionarResultado() {
    if (!marcadorEscolhido || !coletaAtiva) return;
    if (coletaAtiva.resultados.some((r) => r.marcador_id === marcadorEscolhido.id)) {
      setErro(
        `${marcadorEscolhido.nome} já foi lançado nesta coleta. Remova o lançamento anterior na lista para trocar o valor.`,
      );
      return;
    }
    let resultado: ResultadoLancado;
    if (marcadorEscolhido.tipo_resultado === "quantitativo") {
      if (valorNumero === null) {
        setErro("Digite o valor do resultado, usando vírgula para decimal (ex.: 4,5).");
        return;
      }
      resultado = {
        marcador_id: marcadorEscolhido.id,
        valor: valorNumero,
        valor_texto: null,
        unidade: marcadorEscolhido.unidade_padrao,
      };
    } else {
      if (!valorTexto.trim()) {
        setErro("Digite o resultado qualitativo como está no laudo (ex.: Negativo).");
        return;
      }
      resultado = {
        marcador_id: marcadorEscolhido.id,
        valor: null,
        valor_texto: valorTexto.trim(),
        unidade: marcadorEscolhido.unidade_padrao,
      };
    }
    atualizarColeta(coletaAtiva.id, {
      resultados: [...coletaAtiva.resultados, resultado],
    });
    setMarcadorEscolhido(null);
    setBuscaMarcador("");
    setValorTexto("");
    setErro(null);
  }

  async function gerarRelatorio(grupoUnico?: (typeof agrupadas)[number]) {
    if (!paciente) return;
    if (servicos.length === 0) {
      setErro(
        "Antes de gerar: marque ao menos um serviço — Análise de Exame, Plano Alimentar + Suplementação Oral, Injetável ou Peptídeos. Pode marcar mais de um.",
      );
      setEtapa(1);
      return;
    }
    // Um a um: gerar um exame só é bloqueado pelo que falta NELE;
    // pendência de outro exame da fila não trava este.
    const bloqueiosDoGrupo = grupoUnico
      ? bloqueios.filter(
          (b) => !b.coletaId || grupoUnico.coletaIds.includes(b.coletaId),
        )
      : bloqueios;
    if (bloqueiosDoGrupo.length) {
      setErro(`Ainda falta: ${bloqueiosDoGrupo.map((b) => b.mensagem).join(" ")}`);
      irParaBloqueio(bloqueiosDoGrupo[0]);
      return;
    }
    setGerando(true);
    setErro(null);
    const criadas: string[] = [];
    try {
      let ultimaAnaliseId: string | null = null;
      for (const grupo of grupoUnico ? [grupoUnico] : agrupadas) {
        const contextoPrevia =
          exigeCiclo && grupo.situacaoCiclo
            ? montarContextoCiclo({
                analiseId: "previsao",
                situacao: grupo.situacaoCiclo,
                dum: grupo.dum,
                dataColeta: grupo.dataColeta ?? "",
              })
            : null;
        const itens = grupo.resultados
          .map((resultado) => {
            const marcador = buscarMarcador(resultado.marcador_id);
            return marcador
              ? {
                  marcador,
                  resultado,
                  leitura: lerResultado(marcador, resultado, contextoPrevia, paciente.sexo, idadeEmAnos(paciente.data_nascimento)),
                }
              : null;
          })
          .filter((item) => item !== null);
        const texto = gerarTextoRelatorio({
          paciente,
          servicos,
          dataColeta: grupo.dataColeta,
          laboratorio: grupo.laboratorio,
          itens,
          contextoCiclo: contextoPrevia,
        });
        const analise = await criarAnaliseComResultados({
          pacienteId: paciente.id,
          dataColeta: grupo.dataColeta,
          laboratorio: grupo.laboratorio,
          servicos,
          relatorioTexto: texto,
          resultados: grupo.resultados,
          contextoCiclo:
            exigeCiclo && grupo.situacaoCiclo
              ? { situacao: grupo.situacaoCiclo, dum: grupo.dum }
              : null,
          auditoriasLaudo: grupo.laudos.map((meta) => ({
            arquivo_nome: meta.arquivo_nome,
            arquivo_tamanho_bytes: meta.arquivo_tamanho_bytes,
            origem: meta.origem,
            paginas: meta.paginas,
            confianca_media: meta.confianca_media,
            data_coleta_extraida: meta.data_coleta_extraida,
            laboratorio_extraido: meta.laboratorio_extraido,
            nao_reconhecidos: meta.nao_reconhecidos,
            descartados: meta.descartados,
            itens: grupo.auditoriaItens,
            observacao:
              meta.origem === "foto"
                ? "Foto do laudo lida por OCR neste navegador e conferida item a item; arquivo original não guardado nesta fase."
                : meta.origem === "pdf_escaneado"
                  ? "PDF escaneado lido por OCR neste navegador, página a página, e conferido item a item; arquivo original não guardado nesta fase."
                  : "PDF lido no navegador e conferido item a item; arquivo original não guardado nesta fase.",
          })),
        });
        criadas.push(analise.id);
        ultimaAnaliseId = analise.id;
      }
      if (ultimaAnaliseId && grupoUnico) {
        const restantes = coletas.filter(
          (c) => !grupoUnico.coletaIds.includes(c.id),
        );
        const restantesComConteudo = restantes.filter((c) => !coletaEstaVazia(c));
        if (restantesComConteudo.length > 0) {
          // Um exame fechado e salvo; a fila continua, sem perder
          // nada — o rascunho passa a guardar só o que resta.
          const proxima = restantesComConteudo[0];
          setColetas(restantes);
          setColetaAtivaId(proxima.id);
          setUltimoGerado({ id: ultimaAnaliseId, titulo: grupoUnico.titulos.join(" · ") });
          setEtapa(3);
          persistirRascunhoAgora(restantes, proxima.id);
          setGerando(false);
          return;
        }
      }
      if (ultimaAnaliseId) {
        // Gerou com sucesso: o rascunho deste trabalho é limpo
        // (navegador e Supabase). Se gerar falhar, ele fica
        // preservado para tentar de novo sem refazer a conferência.
        rascunhoEncerradoRef.current = true;
        gravarRascunhosNoNavegador(
          armazenamentoNavegador,
          limparRascunhoAposGeracao(
            carregarRascunhosDoNavegador(armazenamentoNavegador),
            rascunhoIdRef.current,
            true,
          ),
        );
        await salvarRascunhoNovaAnalise(paciente.id, null).catch(() => undefined);
        pacienteRascunhoSupabaseRef.current = null;
        router.push(`/analises/${ultimaAnaliseId}`);
      }
    } catch (e) {
      // Não deixa lote pela metade: apaga as análises já criadas.
      for (const id of criadas) {
        await excluirAnalise(id).catch(() => undefined);
      }
      setErro(
        e instanceof Error
          ? `Não foi possível gerar o relatório: ${e.message}`
          : "Não foi possível gerar o relatório. Tente de novo.",
      );
      setGerando(false);
    }
  }

  const anamnesePaciente = paciente ? resumoAnamnese(paciente.anamnese) : [];

  return (
    <section className="painel" aria-labelledby="nova-analise-fluxo-titulo">
      <div className="painel-cabecalho">
        <div>
          <h1 id="nova-analise-fluxo-titulo">Nova Análise / Protocolo</h1>
          <p>
            Um exame por vez: anexe, confira item a item com a cobertura visível e
            gere o relatório daquele exame. Vários de uma vez entram como fila,
            conferindo um a um — depois, na ficha da paciente, você junta os que
            quiser no relatório completo e temporal.
          </p>
        </div>
        <ol className="passos" aria-label="Etapas">
          {["Serviços", "Paciente", "Exame", "Conferência"].map((rotulo, indice) => (
            <li
              key={rotulo}
              className={`passo${etapa === indice + 1 ? " ativo" : ""}`}
              aria-current={etapa === indice + 1 ? "step" : undefined}
            >
              <span>{indice + 1}</span> {rotulo}
            </li>
          ))}
        </ol>
      </div>

      {erro && (
        <div className="aviso aviso-erro mensagem-erro" role="alert">
          <p>{erro}</p>
        </div>
      )}

      {avisoExclusaoColeta && (
        <div className="aviso aviso-sucesso" role="status">
          <p>{avisoExclusaoColeta}</p>
        </div>
      )}

      {rascunhoSalvoEm && !decisaoRascunhoPendente && (
        <p className="nota-honesta" role="status">
          <strong>Rascunho salvo às {horaDoRascunho(rascunhoSalvoEm)}</strong>
          {rascunhoNoSupabase
            ? " — neste navegador e no seu Supabase."
            : pacienteId
              ? " — neste navegador (o Supabase é tentado de novo na próxima alteração)."
              : " — neste navegador; escolha o paciente para salvar também no seu Supabase."}{" "}
          Pode recarregar ou fechar e continuar depois, de onde parou. O arquivo
          original do laudo não fica guardado; os itens já lidos e as suas
          decisões, sim.
        </p>
      )}

      {decisaoRascunhoPendente && rascunhosDisponiveis.length > 0 && (
        <div className="aviso aviso-atencao" role="alert">
          <p>
            <strong>Você tem trabalho salvo de uma Nova Análise anterior.</strong>{" "}
            Nada foi apagado: continue exatamente de onde parou ou comece uma
            nova — apagar só acontece se você confirmar. O arquivo original do
            laudo não ficou guardado; os itens já lidos e as suas decisões, sim.
          </p>
          <ul className="ficha-lista">
            {rascunhosDisponiveis.map((rascunho) => {
              const resumo = resumoRascunho(rascunho);
              return (
                <li key={rascunho.id}>
                  <strong>
                    {rascunho.pacienteNome ?? "Paciente ainda não escolhido"}
                  </strong>{" "}
                  · rascunho salvo às {horaDoRascunho(rascunho.atualizado_em)} ·
                  serviços:{" "}
                  {rascunho.servicos.map(rotuloServico).join("; ") ||
                    "nenhum marcado ainda"}{" "}
                  ·{" "}
                  {resumo.coletas} coleta(s) · {resumo.resultados} resultado(s)
                  lançado(s)
                  {resumo.pendentes
                    ? ` · ${resumo.pendentes} item(ns) aguardando decisão`
                    : ""}{" "}
                  <span className="card-acoes-botoes">
                    <button
                      type="button"
                      className="botao-primario"
                      onClick={() => continuarRascunho(rascunho)}
                    >
                      Continuar de onde parei
                    </button>
                    <button
                      type="button"
                      className="botao-secundario botao-secundario-perigo"
                      onClick={() => descartarUmRascunho(rascunho)}
                    >
                      {confirmandoDescartarRascunhoId === rascunho.id
                        ? `Sim, descartar o rascunho (${resumo.coletas} coleta(s), ${resumo.resultados} resultado(s)) — não tem volta`
                        : "Descartar rascunho"}
                    </button>
                    {confirmandoDescartarRascunhoId === rascunho.id && (
                      <button
                        type="button"
                        className="botao-secundario"
                        onClick={() => setConfirmandoDescartarRascunhoId(null)}
                      >
                        Cancelar
                      </button>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            className="botao-secundario"
            onClick={comecarNovaAnalise}
          >
            {confirmandoNovaAnalise
              ? "Sim, apagar o(s) rascunho(s) acima e começar do zero"
              : "Começar nova análise"}
          </button>
          {confirmandoNovaAnalise && (
            <button
              type="button"
              className="botao-secundario"
              onClick={() => setConfirmandoNovaAnalise(false)}
            >
              Cancelar
            </button>
          )}
        </div>
      )}

      {etapa > 1 && (
        <div className="aviso" role="note">
          <p>
            <strong>Serviços escolhidos:</strong>{" "}
            {servicos.map(rotuloServico).join("; ") || "nenhum marcado ainda"}.{" "}
            <button
              type="button"
              className="link-acao"
              onClick={() => setEtapa(1)}
            >
              Voltar e trocar os serviços
            </button>
          </p>
        </div>
      )}

      {etapa === 1 && (
        <>
          <p className="descricao">Selecione o que deseja gerar ou analisar — pode marcar mais de um:</p>
          <div className="servicos">
            {SERVICOS_ANALISE.map((servico) => {
              const Icone = ICONES_SERVICO[servico.id] ?? FlaskConical;
              const ativo = servicos.includes(servico.id);
              return (
                <button
                  key={servico.id}
                  type="button"
                  className={`servico${ativo ? " selecionado" : ""}`}
                  aria-pressed={ativo}
                  onClick={() => alternarServico(servico.id)}
                >
                  <Icone size={26} aria-hidden />
                  <strong>{servico.titulo}</strong>
                  <span>{servico.texto}</span>
                  {ativo && (
                    <span className="selo">
                      <Check size={14} aria-hidden /> Selecionado
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="aviso aviso-integrativa" role="note">
            <p>
              <strong>Aviso sobre a análise laboratorial:</strong> a leitura é feita com
              base na Saúde Integrativa, utilizando os quartis como ferramenta de leitura
              posicional — e não só as referências laboratoriais tradicionais. Faixa
              funcional só aparece onde você já definiu com fonte; nos demais marcadores,
              a leitura usa a integrativa provisória rotulada quando houver; sem ela, diz “faixa funcional pendente”, sem inventar ideal.
            </p>
          </div>
          <div className="painel-rodape">
            <span>
              {servicos.length === 0
                ? "Marque ao menos um serviço (pode ser mais de um) para continuar."
                : `${servicos.length} serviço(s) selecionado(s): ${servicos.map(rotuloServico).join("; ")}`}
            </span>
            <button
              type="button"
              className="botao-primario"
              disabled={servicos.length === 0}
              onClick={() => setEtapa(2)}
            >
              Próximo: Paciente <ArrowRight size={17} aria-hidden />
            </button>
          </div>
        </>
      )}

      {etapa === 2 && (
        <>
          <div className="meus-cabecalho">
            <div>
              <h2>Paciente</h2>
              <p>Escolha quem já está cadastrado ou cadastre agora, com a anamnese resumida.</p>
            </div>
            <button type="button" className="botao-secundario" onClick={() => setCadastrando(true)}>
              <Plus size={16} aria-hidden /> Cadastrar paciente
            </button>
          </div>
          <input
            className="busca"
            type="search"
            placeholder="Buscar paciente pelo nome..."
            aria-label="Buscar paciente"
            value={buscaPaciente}
            onChange={(e) => setBuscaPaciente(e.target.value)}
          />
          {pacientes === null ? (
            <p className="descricao">Carregando pacientes...</p>
          ) : pacientesFiltrados.length === 0 ? (
            <p className="descricao">
              Nenhum paciente cadastrado ainda. Use “Cadastrar paciente” para começar —
              sem paciente de demonstração.
            </p>
          ) : (
            <div className="lista-escolha" role="listbox" aria-label="Pacientes cadastrados">
              {pacientesFiltrados.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="option"
                  aria-selected={p.id === pacienteId}
                  className={`escolha-paciente${p.id === pacienteId ? " selecionado" : ""}`}
                  onClick={() => selecionarPaciente(p)}
                >
                  <strong>{p.nome}</strong>
                  <span>
                    {resumoAnamnese(p.anamnese).length
                      ? "Anamnese registrada"
                      : "Sem anamnese ainda"}
                  </span>
                </button>
              ))}
            </div>
          )}

          {paciente && (
            <section className="ficha-secao" aria-labelledby="anamnese-resumo-titulo">
              <h3 id="anamnese-resumo-titulo">Anamnese resumida de {paciente.nome}</h3>
              {anamnesePaciente.length === 0 && secoesAnamnesePreenchidas(paciente.anamnese).length === 0 ? (
                <p>
                  Anamnese ainda não registrada. Você pode seguir e preencher depois na
                  ficha do paciente — o relatório cruza o exame com a história clínica
                  quando ela estiver registrada.
                </p>
              ) : (
                <>
                {secoesAnamnesePreenchidas(paciente.anamnese).length > 0 && (
                  <p className="form-dica">
                    Anamnese completa com respostas em:{" "}
                    {secoesAnamnesePreenchidas(paciente.anamnese)
                      .map((secao) => `${secao.titulo} (${secao.respondidas}/${secao.total})`)
                      .join(" · ")}
                  </p>
                )}
                <dl className="ficha-resumo">
                  {anamnesePaciente.map((linha) => (
                    <div key={linha.rotulo}>
                      <dt>{linha.rotulo}</dt>
                      <dd>{linha.texto}</dd>
                    </div>
                  ))}
                </dl>
                </>
              )}
            </section>
          )}

          <div className="painel-rodape">
            <button type="button" className="botao-secundario" onClick={() => setEtapa(1)}>
              <ArrowLeft size={16} aria-hidden /> Voltar: Serviços
            </button>
            <button
              type="button"
              className="botao-primario"
              disabled={!paciente}
              onClick={() => setEtapa(3)}
            >
              Próximo: Exame <ArrowRight size={17} aria-hidden />
            </button>
          </div>
        </>
      )}

      {etapa === 3 && paciente && (
        <>
          <h2>Exames de {paciente.nome}</h2>
          <p className="descricao">
            Analise <strong>um exame por vez</strong>: a conferência aberta é só do exame
            selecionado, com a cobertura dele na tela — o que leu, o que não reconheceu e
            o que era esperado e não apareceu. Anexar vários continua como atalho: eles
            formam uma fila e você confere um a um, em sequência. Também dá para lançar
            à mão, no exame selecionado.
          </p>
          <p className="form-dica" role="status">{resumoFilaUmAUum(coletas).texto}</p>
          {ultimoGerado && (
            <div className="aviso" role="status">
              <p>
                Exame “{ultimoGerado.titulo}” analisado e salvo.{" "}
                <Link className="link-acao" href={`/analises/${ultimoGerado.id}`}>
                  Abrir o relatório dele
                </Link>{" "}
                — ou continue conferindo o próximo da fila, abaixo. Nada do restante se
                perdeu.
              </p>
            </div>
          )}

          <p className="form-dica" role="status">
            {coletasComConteudo.length} coleta(s) · {totalResultados} resultado(s) lançado(s)
            {pendentesConferencia
              ? ` · ${pendentesConferencia} item(ns) aguardando decisão`
              : ""}
            {coletasVazias > 0
              ? ` · ${coletasVazias} coleta(s) vazia(s), que não conta(m) nem bloqueia(m) — exclua se foi engano`
              : ""}
            {bloqueios.length === 0 && totalResultados > 0
              ? " · tudo pronto para conferir e gerar."
              : ""}
          </p>
          <PainelBloqueios
            bloqueios={bloqueios}
            aoIrParaBloqueio={irParaBloqueio}
            titulo="Para conferir e gerar, ainda falta"
          />

          <UploadLaudo aoAnalisarAnexos={adicionarAnexos} />

          {coletas.map((coleta, indiceColeta) => {
            const erroCiclo = erroCicloDaColeta(coleta);
            const contextoPrevia = contextoPreviaDaColeta(coleta);
            const calculo =
              coleta.situacaoCiclo === "dum" && coleta.dum && coleta.dataColeta
                ? calcularCiclo(coleta.dum, coleta.dataColeta)
                : null;
            const pendentes = coleta.conferencia.filter(
              (i) => i.decisao === "pendente",
            ).length;
            return (
              <section
                key={coleta.id}
                id={`coleta-${coleta.id}`}
                className="ficha-secao coleta-secao"
                aria-labelledby={`coleta-titulo-${coleta.id}`}
              >
                <div className="meus-cabecalho">
                  <div>
                    <h3 id={`coleta-titulo-${coleta.id}`}>
                      Coleta {indiceColeta + 1} — {coleta.titulo}
                    </h3>
                    <p className="form-dica">
                      Cobertura deste exame: {coberturaDaColeta(coleta).texto}
                      {coleta.laudos.some((l) => l.passadas_ocr)
                        ? ` · leitura focada com ${Math.max(...coleta.laudos.map((l) => l.passadas_ocr ?? 0))} passada(s) de OCR`
                        : ""}
                    </p>
                  </div>
                  <span className="card-acoes-botoes">
                    <button
                      type="button"
                      className="botao-secundario"
                      aria-pressed={coletaAtiva?.id === coleta.id}
                      onClick={() => setColetaAtivaId(coleta.id)}
                    >
                      {coletaAtiva?.id === coleta.id
                        ? "Conferindo este exame"
                        : "Conferir este exame"}
                    </button>
                    <button
                      type="button"
                      className="botao-secundario botao-secundario-perigo"
                      aria-label={`Excluir coleta ${coleta.titulo}`}
                      onClick={() => excluirColetaDaTela(coleta)}
                    >
                      <Trash2 size={15} aria-hidden />{" "}
                      {confirmandoExclusaoColetaId === coleta.id
                        ? "Confirmar exclusão abaixo"
                        : "Excluir coleta"}
                    </button>
                  </span>
                </div>

                {coletaAtiva?.id !== coleta.id && !coletaEstaVazia(coleta) ? (
                  <p className="form-dica">
                    Na fila, aguardando a vez: toque em{" "}
                    <strong>Conferir este exame</strong> para abrir a conferência só
                    dele. O que já foi aceito nos outros exames fica guardado no
                    rascunho.
                  </p>
                ) : (
                <>
                {(() => {
                  const cobertura = coberturaDaColeta(coleta);
                  return cobertura.esperadosNaoEncontrados.length > 0 ? (
                    <div className="aviso aviso-atencao" role="alert">
                      <p>
                        <strong>Esperado e não encontrado neste exame:</strong>{" "}
                        {cobertura.esperadosNaoEncontrados
                          .map((e) => `${e.nome} (${e.painel})`)
                          .join(", ")}
                        . Se estão no laudo, lance à mão aqui embaixo — um toque
                        já abre o lançamento:
                      </p>
                      <p className="card-acoes-botoes">
                        {cobertura.esperadosNaoEncontrados.map((esperado) => (
                          <button
                            key={esperado.id}
                            type="button"
                            className="botao-secundario"
                            onClick={() => {
                              const marcador = buscarMarcador(esperado.id);
                              if (marcador) escolherMarcador(marcador);
                              document
                                .getElementById("lancamento-manual")
                                ?.scrollIntoView({ behavior: "smooth" });
                            }}
                          >
                            <Plus size={15} aria-hidden /> Lançar {esperado.nome}
                          </button>
                        ))}
                      </p>
                    </div>
                  ) : null;
                })()}
                {confirmandoExclusaoColetaId === coleta.id && (
                  <div className="aviso aviso-atencao" role="alert">
                    <p>
                      {avaliarExclusaoColeta(coleta).mensagemConfirmacao}
                    </p>
                    <p className="card-acoes-botoes">
                      <button
                        type="button"
                        className="botao-perigo"
                        onClick={() => excluirColetaDaTela(coleta)}
                      >
                        <Trash2 size={15} aria-hidden /> Sim, excluir esta
                        coleta
                      </button>
                      <button
                        type="button"
                        className="botao-secundario"
                        onClick={() => setConfirmandoExclusaoColetaId(null)}
                      >
                        Cancelar, manter a coleta
                      </button>
                    </p>
                  </div>
                )}

                {coletaEstaVazia(coleta) && (
                  <p className="form-dica">
                    Coleta vazia: não bloqueia a análise nem conta como
                    pendência. Se foi criada por engano, toque em{" "}
                    <strong>Excluir coleta</strong> acima — sai direto, sem
                    confirmação. Se quiser usar, lance resultados nela.
                  </p>
                )}
                <div className="form-grade">
                  <label className="filtro">
                    <span>Data da coleta *</span>
                    <input
                      type="date"
                      value={coleta.dataColeta}
                      onChange={(e) =>
                        atualizarColeta(coleta.id, { dataColeta: e.target.value })
                      }
                    />
                  </label>
                  <label className="filtro">
                    <span>Laboratório</span>
                    <input
                      type="text"
                      value={coleta.laboratorio}
                      onChange={(e) =>
                        atualizarColeta(coleta.id, { laboratorio: e.target.value })
                      }
                      placeholder="Nome do laboratório do laudo"
                    />
                  </label>
                </div>
                {!coleta.dataColeta && coleta.resultados.length > 0 && (
                  <div className="aviso aviso-atencao" role="alert">
                    <p>
                      Data da coleta não detectada neste exame: preencha acima para ele
                      entrar na comparação entre datas.
                    </p>
                  </div>
                )}

                {exigeCiclo && (
                  <div className="ciclo-secao" id={`ciclo-${coleta.id}`}>
                    <h4>
                      Ciclo menstrual desta coleta — obrigatório
                      {ehSexoFeminino(paciente.sexo)
                        ? ""
                        : " (sexo não informado no cadastro)"}
                    </h4>
                    <p className="form-dica">
                      DUM cruzada com a data desta coleta diz o dia e a fase (menstrual
                      1–5, folicular 6–13, ovulatória ≈14, lútea 15–28), ou marque
                      menopausa. Anexar não é bloqueado; concluir sem a marcação, sim.
                    </p>
                    <div
                      className="ciclo-opcoes"
                      role="radiogroup"
                      aria-label={`Situação do ciclo da coleta ${indiceColeta + 1}`}
                    >
                      <label className="ciclo-opcao">
                        <input
                          type="radio"
                          name={`situacao-ciclo-${coleta.id}`}
                          checked={coleta.situacaoCiclo === "dum"}
                          onChange={() =>
                            atualizarColeta(coleta.id, { situacaoCiclo: "dum" })
                          }
                        />
                        <span>
                          <strong>Informar a DUM</strong> — data da última menstruação
                        </span>
                      </label>
                      {coleta.situacaoCiclo === "dum" && (
                        <label className="filtro ciclo-dum">
                          <span>Data da última menstruação (DUM) *</span>
                          <input
                            type="date"
                            value={coleta.dum}
                            max={coleta.dataColeta || undefined}
                            onChange={(e) =>
                              atualizarColeta(coleta.id, { dum: e.target.value })
                            }
                            required
                          />
                        </label>
                      )}
                      <label className="ciclo-opcao">
                        <input
                          type="checkbox"
                          checked={coleta.situacaoCiclo === "menopausa"}
                          onChange={(e) =>
                            atualizarColeta(coleta.id, {
                              situacaoCiclo: e.target.checked ? "menopausa" : "",
                            })
                          }
                        />
                        <span>
                          <strong>Já fez menopausa</strong> — hormônios lidos sem fase
                          do ciclo
                        </span>
                      </label>
                      <label className="ciclo-opcao">
                        <input
                          type="radio"
                          name={`situacao-ciclo-${coleta.id}`}
                          checked={coleta.situacaoCiclo === "nao_aplica"}
                          onChange={() =>
                            atualizarColeta(coleta.id, {
                              situacaoCiclo: "nao_aplica",
                            })
                          }
                        />
                        <span>
                          <strong>Não se aplica</strong> — só para casos como
                          histerectomia; fica registrado
                        </span>
                      </label>
                    </div>
                    {calculo && !erroCiclo && (
                      <p className="form-dica">
                        Coleta no <strong>dia {calculo.diaCiclo} do ciclo</strong>
                        {calculo.fase
                          ? `, fase ${calculo.fase.rotulo.toLowerCase()} (${calculo.fase.dias.toLowerCase()}).`
                          : ", acima dos 28 dias do ciclo médio — sem fase atribuída."}
                      </p>
                    )}
                    {contextoPrevia && <LinhaCiclo contexto={contextoPrevia} />}
                    {erroCiclo && coleta.resultados.length > 0 && (
                      <div className="aviso aviso-atencao" role="alert">
                        <p>{erroCiclo}</p>
                      </div>
                    )}
                  </div>
                )}

                <div id={`lancados-${coleta.id}`}>
                <h4>Resultados aceitos e lançados nesta coleta ({coleta.resultados.length})</h4>
                {coleta.resultados.length > 0 && (
                  <p className="form-dica">
                    Para corrigir um item já aceito, toque em <strong>Editar aceito</strong>{" "}
                    na linha dele, ajuste valor/unidade e salve — ou Reabrir/Remover,
                    sem perder os demais.
                  </p>
                )}
                {coleta.resultados.length === 0 ? (
                  <p className="descricao">
                    Nenhum resultado lançado ainda nesta coleta.
                  </p>
                ) : (
                  <ul className="ficha-lista historico-lista">
                    {coleta.resultados.map((resultado) => {
                      const marcador = buscarMarcador(resultado.marcador_id);
                      if (!marcador) return null;
                      const leitura = lerResultado(marcador, resultado, contextoPrevia, paciente?.sexo, idadeEmAnos(paciente?.data_nascimento));
                      return (
                        <LinhaResultadoEditavel
                          key={`${resultado.marcador_id}-${resultado.valor ?? resultado.valor_texto}-${resultado.unidade}`}
                          marcador={marcador}
                          resultado={resultado}
                          leituraTitulo={leitura.titulo}
                          rotuloQuartil={leitura.rotuloQuartil}
                          aoCorrigir={(novo, valorTexto) =>
                            corrigirResultado([coleta.id], novo, valorTexto)
                          }
                          aoRemover={() =>
                            removerResultado([coleta.id], resultado.marcador_id)
                          }
                          aoReabrir={
                            coleta.conferencia.some(
                              (c) =>
                                c.item.marcador_id === resultado.marcador_id &&
                                c.decisao === "aceito",
                            )
                              ? () =>
                                  reabrirResultado([coleta.id], resultado.marcador_id)
                              : undefined
                          }
                        />
                      );
                    })}
                  </ul>
                )}
                </div>
                {coleta.conferencia.length > 0 && (
                  <div id={`conferencia-${coleta.id}`}>
                  <ConferenciaLaudo
                    conferencia={coleta.conferencia}
                    marcadoresJaLancados={coleta.resultados.map((r) => r.marcador_id)}
                    aoAtualizar={(conferencia) =>
                      atualizarColeta(coleta.id, { conferencia })
                    }
                    aoAceitar={(resultado) =>
                      atualizarColeta(coleta.id, {
                        resultados: coleta.resultados.some(
                          (r) => r.marcador_id === resultado.marcador_id,
                        )
                          ? coleta.resultados
                          : [...coleta.resultados, resultado],
                      })
                    }
                    aoRegistrarAuditoria={(item) =>
                      atualizarColeta(coleta.id, {
                        auditoriaItens: [
                          ...coleta.auditoriaItens.filter(
                            (a) => a.marcador_id !== item.marcador_id,
                          ),
                          item,
                        ],
                      })
                    }
                    aoCorrigirAceito={(resultado, valorTexto) =>
                      corrigirResultado([coleta.id], resultado, valorTexto)
                    }
                    aoReabrir={(marcadorId) =>
                      setColetas((atual) =>
                        atual.map((c) =>
                          c.id === coleta.id
                            ? reabrirItemColeta(c, marcadorId)
                            : c,
                        ),
                      )
                    }
                  />
                  </div>
                )}
                {coleta.laudos.map((meta) => (
                  <div key={meta.arquivo_nome}>
                    {meta.descartados.length > 0 && (
                      <div className="laudo-nao-reconhecidos">
                        <h4>
                          Menções descartadas ({meta.descartados.length}) — não são
                          resultado
                        </h4>
                        <p className="form-dica">
                          Notas, faixas de referência e duplicidades não viraram item.
                          Se alguma for resultado de verdade, lance manualmente nesta
                          coleta.
                        </p>
                        <ul className="ficha-lista">
                          {meta.descartados.map((descartado, indice) => (
                            <li key={`${indice}-${descartado.trecho}`}>
                              <code>{descartado.trecho}</code> — {descartado.motivo}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {meta.nao_reconhecidos.length > 0 && (
                      <div className="laudo-nao-reconhecidos">
                        <h4>
                          Não reconhecidos ({meta.nao_reconhecidos.length}) — lance
                          manualmente
                        </h4>
                        <p className="form-dica">
                          Linhas com cara de resultado que não casaram com o banco
                          de marcadores. Nada foi chutado: lance à mão se for resultado.
                        </p>
                        <ul className="ficha-lista">
                          {meta.nao_reconhecidos.map((linha, indice) => (
                            <li key={`${indice}-${linha}`}>
                              <code>{linha}</code>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
                </>
                )}
              </section>
            );
          })}

          <div className="painel-rodape">
            <span>
              {coletasComConteudo.length} coleta(s) · {totalResultados} resultado(s) lançado(s)
              {pendentesConferencia
                ? ` · ${pendentesConferencia} item(ns) aguardando decisão`
                : ""}
              {coletasVazias > 0
                ? ` · ${coletasVazias} vazia(s), sem bloquear`
                : ""}
            </span>
            <button
              type="button"
              className="botao-secundario"
              onClick={() => {
                const id = `manual-${Date.now()}`;
                setColetas((atual) => [
                  ...atual,
                  novaColetaManual(
                    id,
                    paciente.anamnese?.completa?.respostas?.situacao_ciclo ===
                      "Menopausa"
                      ? "menopausa"
                      : "",
                  ),
                ]);
                setColetaAtivaId(id);
              }}
            >
              <Plus size={16} aria-hidden /> Nova coleta manual
            </button>
          </div>

          <h3 className="meus-secao-titulo" id="lancamento-manual">
            Lançamento manual
            {coletaAtiva ? ` — na coleta “${coletaAtiva.titulo}”` : ""}
          </h3>
          {(buscaMarcador || marcadorEscolhido || valorTexto) && (
            <p className="form-dica">
              Lançamento manual em andamento. Se foi engano,{" "}
              <button
                type="button"
                className="botao-secundario"
                onClick={cancelarLancamentoManual}
              >
                <X size={15} aria-hidden /> Cancelar lançamento manual
              </button>{" "}
              — limpa a busca e o valor, sem tocar nas coletas nem no que já
              foi lançado.
            </p>
          )}
          <div className="lancamento">
            <label className="filtro lancamento-busca">
              <span>Buscar marcador (nome ou sinônimo)</span>
              <input
                type="search"
                value={buscaMarcador}
                onChange={(e) => {
                  setBuscaMarcador(e.target.value);
                  setMarcadorEscolhido(null);
                }}
                placeholder="Ex.: Vitamina D, TGO, AST, ferritina..."
              />
            </label>
            {sugestoesMarcador.length > 0 && (
              <div className="sugestoes sugestoes-marcador">
                {sugestoesMarcador.map((marcador) => (
                  <button
                    key={marcador.id}
                    type="button"
                    onClick={() => escolherMarcador(marcador)}
                  >
                    <strong>{marcador.nome}</strong>
                    <span>
                      {marcador.grupo} · {rotuloSituacao(marcador)} · {marcador.unidade_padrao}
                      {marcador.faixa_governante
                        ? ` · ${textoFaixaGovernante(marcador, paciente?.sexo)}`
                        : " · faixa funcional pendente"}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {marcadorEscolhido && (
              <div className="lancamento-valor">
                <p>
                  <strong>{marcadorEscolhido.nome}</strong> · {marcadorEscolhido.grupo} ·
                  unidade {marcadorEscolhido.unidade_padrao}
                  {marcadorEscolhido.faixa_governante ? (
                    <> · {textoFaixaGovernante(marcadorEscolhido, paciente?.sexo)}</>
                  ) : (
                    <> · <span className="selo selo-incompleta">Faixa funcional pendente</span></>
                  )}
                </p>
                <div className="lancamento-linha">
                  <label className="filtro">
                    <span>
                      {marcadorEscolhido.tipo_resultado === "quantitativo"
                        ? `Valor em ${marcadorEscolhido.unidade_padrao}`
                        : "Resultado como está no laudo"}
                    </span>
                    <input
                      type="text"
                      inputMode={
                        marcadorEscolhido.tipo_resultado === "quantitativo" ? "decimal" : "text"
                      }
                      value={valorTexto}
                      onChange={(e) => setValorTexto(e.target.value)}
                      placeholder={
                        marcadorEscolhido.tipo_resultado === "quantitativo"
                          ? "Ex.: 38"
                          : "Ex.: Negativo"
                      }
                    />
                  </label>
                  <button type="button" className="botao-primario" onClick={adicionarResultado}>
                    <Plus size={16} aria-hidden /> Adicionar resultado
                  </button>
                </div>
                {avisoAbsurdo && (
                  <div className="aviso aviso-atencao" role="alert">
                    <p>{avisoAbsurdo}</p>
                  </div>
                )}
                {valorNumero !== null && (
                  <BarraLeitura marcador={marcadorEscolhido} valor={valorNumero} contextoCiclo={coletaAtiva ? contextoPreviaDaColeta(coletaAtiva) : null} />
                )}
              </div>
            )}
          </div>

          <PainelBloqueios
            bloqueios={bloqueios}
            aoIrParaBloqueio={irParaBloqueio}
            titulo="Antes de conferir, ainda falta"
          />
          <div className="painel-rodape">
            <button type="button" className="botao-secundario" onClick={() => setEtapa(2)}>
              <ArrowLeft size={16} aria-hidden /> Voltar: Paciente
            </button>
            <button
              type="button"
              className="botao-primario"
              onClick={tentarConferir}
            >
              {bloqueios.length > 0
                ? `Conferir antes de gerar — falta ${bloqueios.length} item(ns) acima`
                : "Conferir antes de gerar"}{" "}
              <ArrowRight size={17} aria-hidden />
            </button>
          </div>
        </>
      )}

      {etapa === 4 && paciente && (
        <>
          <h2>Conferência item a item</h2>
          <p className="descricao">
            Confira cada exame de <strong>{paciente.nome}</strong> e gere{" "}
            <strong>um por vez</strong>: cada um vira uma análise individual datada, com
            o relatório dele. Depois, na ficha da paciente, você seleciona os que quiser
            juntar no relatório completo e temporal — sem reconferir nada. Nada é salvo
            sem a sua confirmação.
          </p>
          <p className="descricao">
            Serviços: {servicos.map(rotuloServico).join("; ") || "nenhum marcado"}.{" "}
            <button type="button" className="link-acao" onClick={() => setEtapa(1)}>
              Trocar os serviços
            </button>
          </p>
          <PainelBloqueios
            bloqueios={bloqueios}
            aoIrParaBloqueio={irParaBloqueio}
            titulo="Antes de gerar, ainda falta"
          />
          {coletasSemData.length > 0 && (
            <div className="aviso aviso-atencao" role="alert">
              <p>
                Coleta(s) sem data: {coletasSemData.map((c) => c.titulo).join("; ")}.
                Sem data ela não entra na comparação entre datas — volte e preencha se
                souber.
              </p>
            </div>
          )}
          {agrupadas.map((grupo) => {
            const contextoPrevia =
              exigeCiclo && grupo.situacaoCiclo
                ? montarContextoCiclo({
                    analiseId: "previsao",
                    situacao: grupo.situacaoCiclo,
                    dum: grupo.dum,
                    dataColeta: grupo.dataColeta ?? "",
                  })
                : null;
            const razoes = calcularRazoes(
              grupo.resultados,
              (id) => buscarMarcador(id)?.unidade_padrao ?? "",
            );
            return (
              <section
                key={`${grupo.dataColeta ?? "sem-data"}-${grupo.titulos.join("|")}`}
                className="ficha-secao coleta-secao"
              >
                <h3>
                  Coleta{" "}
                  {grupo.dataColeta
                    ? `em ${grupo.dataColeta.split("-").reverse().join("/")}`
                    : "sem data"}
                  {grupo.laboratorio ? ` · ${grupo.laboratorio}` : ""}
                </h3>
                <p className="form-dica">{grupo.titulos.join(" · ")}</p>
                {contextoPrevia && <LinhaCiclo contexto={contextoPrevia} />}
                <ul className="ficha-lista historico-lista">
                  {grupo.resultados.map((resultado) => {
                    const marcador = buscarMarcador(resultado.marcador_id);
                    if (!marcador) return null;
                    const leitura = lerResultado(marcador, resultado, contextoPrevia, paciente?.sexo, idadeEmAnos(paciente?.data_nascimento));
                    return (
                      <LinhaResultadoEditavel
                        key={`${resultado.marcador_id}-${resultado.valor ?? resultado.valor_texto}-${resultado.unidade}`}
                        marcador={marcador}
                        resultado={resultado}
                        leituraTitulo={`${marcador.grupo} · ${leitura.titulo}`}
                        rotuloQuartil={leitura.rotuloQuartil}
                        aoCorrigir={(novo, valorTexto) =>
                          corrigirResultado(grupo.coletaIds, novo, valorTexto)
                        }
                        aoRemover={() =>
                          removerResultado(grupo.coletaIds, resultado.marcador_id)
                        }
                        aoReabrir={() =>
                          reabrirResultado(grupo.coletaIds, resultado.marcador_id)
                        }
                      />
                    );
                  })}
                </ul>
                {razoes.length > 0 && (
                  <>
                    <h4>Razões calculadas desta coleta</h4>
                    <ul className="ficha-lista">
                      {razoes.map((razao) => (
                        <li key={razao.definicao.id}>{razao.texto}</li>
                      ))}
                    </ul>
                  </>
                )}
                <div className="painel-rodape">
                  <span>
                    {grupo.resultados.length} resultado(s) neste exame. Gerar salva só
                    ele; o restante da fila continua guardado.
                  </span>
                  <button
                    type="button"
                    className="botao-primario"
                    disabled={gerando}
                    onClick={() => void gerarRelatorio(grupo)}
                  >
                    {gerando
                      ? "Salvando este exame..."
                      : "Gerar análise deste exame"}
                  </button>
                </div>
              </section>
            );
          })}
          <PainelBloqueios
            bloqueios={bloqueios}
            aoIrParaBloqueio={irParaBloqueio}
            titulo="Antes de gerar, ainda falta"
          />
          <div className="painel-rodape">
            <button type="button" className="botao-secundario" onClick={() => setEtapa(3)}>
              <ArrowLeft size={16} aria-hidden /> Voltar: Exames
            </button>
            <button
              type="button"
              className="botao-primario"
              disabled={gerando}
              onClick={() => void gerarRelatorio()}
            >
              {gerando
                ? "Salvando exames um a um..."
                : bloqueios.length > 0
                  ? `Gerar todos um a um — falta ${bloqueios.length} item(ns) acima`
                  : `Gerar todos um a um (${agrupadas.length} exame(s))`}
            </button>
          </div>
          <p className="nota-honesta">
            Cada relatório nasce como rascunho editável por você, cruzando os resultados
            daquele exame com a anamnese. A comparação entre datas nasce depois, do
            relatório conjunto que você montar na ficha da paciente. Sugestões de ativos
            e protocolos são para a sua avaliação — nunca prescrição automática.
          </p>
        </>
      )}

      {cadastrando && (
        <FormularioPaciente
          aoFechar={() => setCadastrando(false)}
          aoSalvar={(salvo) => {
            setCadastrando(false);
            setPacientes((atual) =>
              [...(atual ?? []), salvo].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
            );
            selecionarPaciente(salvo);
          }}
        />
      )}

      <p className="nota-honesta">
        Prefere ver a biblioteca antes?{" "}
        <Link className="link-acao" href="/bibliotecas/marcadores">
          Abrir Biblioteca de Marcadores
        </Link>
        .
      </p>
    </section>
  );
}
