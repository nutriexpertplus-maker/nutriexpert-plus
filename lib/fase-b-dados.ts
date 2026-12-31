import { createClient } from "@/lib/supabase/client";
import type {
  Analise,
  DadosPaciente,
  Paciente,
  ResultadoAnalise,
  ResultadoLancado,
} from "@/lib/fase-b";
import { montarContextoCiclo, type SituacaoCiclo } from "@/lib/ciclo";
import type { AuditoriaLaudoAnalise } from "@/lib/laudo-pdf";
import {
  atualizarPerfisLaboratorio,
  type RelatorioConjuntoSalvo,
} from "@/lib/analise-um-a-um";

/**
 * Acesso às tabelas pacientes, analises e analise_resultados no
 * Supabase da proprietária, pelo cliente autenticado do navegador.
 * A RLS garante que cada usuária só lê e altera os próprios
 * registros; nenhum segredo vai no código (só as variáveis públicas
 * NEXT_PUBLIC_* já existentes). Erros sobem como Error com a
 * mensagem do Supabase, para a tela mostrar sem travar.
 */

const COLUNAS_PACIENTE =
  "id, user_id, nome, data_nascimento, sexo, telefone, email, observacoes, anamnese, created_at, updated_at";
const COLUNAS_ANALISE =
  "id, user_id, paciente_id, data_coleta, laboratorio, servicos, status, relatorio_texto, created_at, updated_at";
const COLUNAS_RESULTADO =
  "id, user_id, analise_id, marcador_id, valor, valor_texto, unidade, created_at";

async function usuarioAtual() {
  const supabase = createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    throw new Error("Sua sessão não foi reconhecida. Saia e entre de novo para continuar.");
  }
  return { supabase, user };
}

export async function listarPacientes(): Promise<Paciente[]> {
  const { supabase } = await usuarioAtual();
  const { data, error } = await supabase
    .from("pacientes")
    .select(COLUNAS_PACIENTE)
    .order("nome", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as Paciente[];
}

export async function buscarPaciente(id: string): Promise<Paciente | null> {
  const { supabase } = await usuarioAtual();
  const { data, error } = await supabase
    .from("pacientes")
    .select(COLUNAS_PACIENTE)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Paciente | null) ?? null;
}

export async function criarPaciente(dados: DadosPaciente): Promise<Paciente> {
  const { supabase, user } = await usuarioAtual();
  const { data, error } = await supabase
    .from("pacientes")
    .insert({ ...dados, user_id: user.id })
    .select(COLUNAS_PACIENTE)
    .single();
  if (error) throw new Error(error.message);
  return data as Paciente;
}

export async function atualizarPaciente(id: string, dados: DadosPaciente): Promise<Paciente> {
  const { supabase } = await usuarioAtual();
  const { data, error } = await supabase
    .from("pacientes")
    .update({ ...dados, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select(COLUNAS_PACIENTE)
    .single();
  if (error) throw new Error(error.message);
  return data as Paciente;
}

export async function excluirPaciente(id: string): Promise<void> {
  const { supabase } = await usuarioAtual();
  const { error } = await supabase.from("pacientes").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function listarAnalises(pacienteId?: string): Promise<Analise[]> {
  const { supabase } = await usuarioAtual();
  let consulta = supabase
    .from("analises")
    .select(COLUNAS_ANALISE)
    .order("created_at", { ascending: false });
  if (pacienteId) consulta = consulta.eq("paciente_id", pacienteId);
  const { data, error } = await consulta;
  if (error) throw new Error(error.message);
  return (data ?? []) as Analise[];
}

export async function buscarAnalise(id: string): Promise<Analise | null> {
  const { supabase } = await usuarioAtual();
  const { data, error } = await supabase
    .from("analises")
    .select(COLUNAS_ANALISE)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Analise | null) ?? null;
}

export async function listarResultados(analiseId: string): Promise<ResultadoAnalise[]> {
  const { supabase } = await usuarioAtual();
  const { data, error } = await supabase
    .from("analise_resultados")
    .select(COLUNAS_RESULTADO)
    .eq("analise_id", analiseId)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as ResultadoAnalise[];
}

/**
 * Cria a análise e grava os resultados conferidos. Se a gravação
 * dos resultados falhar, tenta apagar a análise recém-criada para
 * não deixar registro pela metade, e sobe o erro para a tela.
 */
export async function criarAnaliseComResultados(params: {
  pacienteId: string;
  dataColeta: string | null;
  laboratorio: string | null;
  servicos: string[];
  objetivos?: string[];
  relatorioTexto: string;
  resultados: ResultadoLancado[];
  /** DUM/menopausa/não se aplica da análise (obrigatório p/ mulher). */
  contextoCiclo?: { situacao: SituacaoCiclo; dum: string } | null;
  /** Auditorias dos anexos desta coleta (extraído × confirmado). */
  auditoriasLaudo?: Omit<AuditoriaLaudoAnalise, "analise_id" | "confirmado_em">[];
}): Promise<Analise> {
  const { supabase, user } = await usuarioAtual();
  const { data: analise, error: erroAnalise } = await supabase
    .from("analises")
    .insert({
      user_id: user.id,
      paciente_id: params.pacienteId,
      data_coleta: params.dataColeta,
      laboratorio: params.laboratorio,
      servicos: params.servicos,
      status: "rascunho",
      relatorio_texto: params.relatorioTexto,
    })
    .select(COLUNAS_ANALISE)
    .single();
  if (erroAnalise) throw new Error(erroAnalise.message);

  if (params.resultados.length) {
    const { error: erroResultados } = await supabase.from("analise_resultados").insert(
      params.resultados.map((resultado) => ({
        user_id: user.id,
        analise_id: (analise as Analise).id,
        marcador_id: resultado.marcador_id,
        valor: resultado.valor,
        valor_texto: resultado.valor_texto,
        unidade: resultado.unidade,
      })),
    );
    if (erroResultados) {
      await supabase.from("analises").delete().eq("id", (analise as Analise).id);
      throw new Error(erroResultados.message);
    }
  }

  if (params.contextoCiclo || params.auditoriasLaudo?.length || params.objetivos?.length) {
    // A tabela analises não tem coluna jsonb: o contexto do ciclo
    // (DUM, dia, fase ou menopausa) e a auditoria do laudo
    // (extraído × confirmado) ficam no jsonb já existente
    // pacientes.anamnese, ligados pelo id da análise. Relê a
    // paciente antes para não apagar anamnese nem extensões.
    try {
      const atual = await buscarPaciente(params.pacienteId);
      if (!atual) throw new Error("Paciente não encontrado nos seus cadastros.");
      const analiseId = (analise as Analise).id;
      const anamnese: Record<string, unknown> = { ...(atual.anamnese ?? {}) };
      if (params.objetivos?.length) {
        anamnese.objetivos_paciente = params.objetivos;
        anamnese.objetivos_analises = {
          ...(atual.anamnese?.objetivos_analises ?? {}),
          [analiseId]: params.objetivos,
        };
      }
      if (params.contextoCiclo) {
        const contexto = montarContextoCiclo({
          analiseId,
          situacao: params.contextoCiclo.situacao,
          dum: params.contextoCiclo.dum,
          dataColeta: params.dataColeta ?? "",
        });
        const anteriores = (atual.anamnese?.ciclos_analises ?? []).filter(
          (ciclo) => ciclo.analise_id !== contexto.analise_id,
        );
        anamnese.ciclos_analises = [...anteriores, contexto];
      }
      if (params.auditoriasLaudo?.length) {
        const agora = new Date().toISOString();
        const novas: AuditoriaLaudoAnalise[] = params.auditoriasLaudo.map(
          (auditoria) => ({
            ...auditoria,
            analise_id: analiseId,
            confirmado_em: agora,
          }),
        );
        const anteriores = (atual.anamnese?.auditorias_laudo ?? []).filter(
          (a) => a.analise_id !== analiseId,
        );
        anamnese.auditorias_laudo = [...anteriores, ...novas];
        // Aprendizado por laboratório: só padrão de leitura
        // (unidade deformada, correções), nunca valores.
        anamnese.perfis_leitura_laboratorios = atualizarPerfisLaboratorio(
          atual.anamnese?.perfis_leitura_laboratorios,
          params.laboratorio,
          novas.flatMap((a) => a.itens),
        );
      }
      const { error: erroExtras } = await supabase
        .from("pacientes")
        .update({ anamnese, updated_at: new Date().toISOString() })
        .eq("id", params.pacienteId);
      if (erroExtras) throw new Error(erroExtras.message);
    } catch (e) {
      await supabase.from("analises").delete().eq("id", (analise as Analise).id);
      throw e instanceof Error
        ? new Error(`Não foi possível gravar o contexto da análise: ${e.message}`)
        : e;
    }
  }
  return analise as Analise;
}

export async function atualizarAnalise(
  id: string,
  dados: { relatorio_texto?: string; status?: string },
): Promise<Analise> {
  const { supabase } = await usuarioAtual();
  const { data, error } = await supabase
    .from("analises")
    .update({ ...dados, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select(COLUNAS_ANALISE)
    .single();
  if (error) throw new Error(error.message);
  return data as Analise;
}

export async function excluirAnalise(id: string): Promise<void> {
  const { supabase } = await usuarioAtual();
  const { error } = await supabase.from("analises").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export type ResumoDashboard = {
  pacientes: Paciente[];
  analises: Analise[];
};

export async function carregarResumoDashboard(): Promise<ResumoDashboard> {
  const [pacientes, analises] = await Promise.all([listarPacientes(), listarAnalises()]);
  return { pacientes, analises };
}

/** Resultados de várias análises, para o comparativo do paciente. */
export async function listarResultadosDeAnalises(
  analiseIds: string[],
): Promise<ResultadoAnalise[]> {
  if (analiseIds.length === 0) return [];
  const { supabase } = await usuarioAtual();
  const { data, error } = await supabase
    .from("analise_resultados")
    .select(COLUNAS_RESULTADO)
    .in("analise_id", analiseIds)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as ResultadoAnalise[];
}

/**
 * Salva extensões da área do paciente (cadastro complementar,
 * prontuário, prescrições manuais, solicitações) dentro de
 * pacientes.anamnese, relendo o registro antes para não apagar
 * anamnese resumida/completa nem outra extensão salva no meio.
 */
export async function salvarExtensoesPaciente(
  pacienteId: string,
  extensoes: Partial<import("@/lib/paciente-area").ExtensoesPaciente>,
): Promise<Paciente> {
  const atual = await buscarPaciente(pacienteId);
  if (!atual) throw new Error("Paciente não encontrado nos seus cadastros.");
  const { supabase } = await usuarioAtual();
  const anamnese = { ...(atual.anamnese ?? {}), ...extensoes };
  const { data, error } = await supabase
    .from("pacientes")
    .update({ anamnese, updated_at: new Date().toISOString() })
    .eq("id", pacienteId)
    .select(COLUNAS_PACIENTE)
    .single();
  if (error) throw new Error(error.message);
  return data as Paciente;
}

/**
 * Configurações do documento (cabeçalho/assinatura do relatório),
 * guardadas por usuária nos metadados da própria conta Supabase —
 * sem tabela nova. Cada login tem as suas.
 */
export async function buscarConfigDocumento(): Promise<
  import("@/lib/relatorio-modelo").ConfigDocumento
> {
  const { normalizarConfigDocumento } = await import("@/lib/relatorio-modelo");
  const { user } = await usuarioAtual();
  const salvo = (user.user_metadata as Record<string, unknown> | undefined)
    ?.nutriexpert_documento as
    | Partial<import("@/lib/relatorio-modelo").ConfigDocumento>
    | undefined;
  return normalizarConfigDocumento(salvo);
}

export async function salvarConfigDocumento(
  config: import("@/lib/relatorio-modelo").ConfigDocumento,
): Promise<import("@/lib/relatorio-modelo").ConfigDocumento> {
  const { normalizarConfigDocumento } = await import("@/lib/relatorio-modelo");
  const { supabase } = await usuarioAtual();
  const limpa = normalizarConfigDocumento(config);
  const { error } = await supabase.auth.updateUser({
    data: { nutriexpert_documento: limpa },
  });
  if (error) throw new Error(error.message);
  return limpa;
}

/**
 * Salva o relatório modelo editável (Fase 3) em
 * pacientes.anamnese.relatorios_modelo, ligado pelo analise_id —
 * jsonb já existente, sem SQL novo, relendo antes para não apagar
 * anamnese, ciclo, auditoria nem outro relatório salvo no meio.
 */
export async function salvarRelatorioModelo(
  pacienteId: string,
  modelo: import("@/lib/relatorio-modelo").RelatorioModeloSalvo,
): Promise<Paciente> {
  const atual = await buscarPaciente(pacienteId);
  if (!atual) throw new Error("Paciente não encontrado nos seus cadastros.");
  const { supabase } = await usuarioAtual();
  const anteriores = (atual.anamnese?.relatorios_modelo ?? []).filter(
    (r) => r.analise_id !== modelo.analise_id,
  );
  const anamnese = {
    ...(atual.anamnese ?? {}),
    relatorios_modelo: [...anteriores, modelo],
  };
  const { data, error } = await supabase
    .from("pacientes")
    .update({ anamnese, updated_at: new Date().toISOString() })
    .eq("id", pacienteId)
    .select(COLUNAS_PACIENTE)
    .single();
  if (error) throw new Error(error.message);
  return data as Paciente;
}

/**
 * Salva anamnese alimentar + plano montado em
 * pacientes.anamnese.plano_alimentar — jsonb já existente, sem SQL
 * novo, relendo antes para não apagar anamnese, ciclo, auditoria
 * nem relatório modelo salvo no meio.
 */
export async function salvarPlanoAlimentar(
  pacienteId: string,
  plano: import("@/lib/plano-alimentar").PlanoAlimentarSalvo,
): Promise<Paciente> {
  const atual = await buscarPaciente(pacienteId);
  if (!atual) throw new Error("Paciente não encontrado nos seus cadastros.");
  const { supabase } = await usuarioAtual();
  const anamnese = { ...(atual.anamnese ?? {}), plano_alimentar: plano };
  const { data, error } = await supabase
    .from("pacientes")
    .update({ anamnese, updated_at: new Date().toISOString() })
    .eq("id", pacienteId)
    .select(COLUNAS_PACIENTE)
    .single();
  if (error) throw new Error(error.message);
  return data as Paciente;
}

/**
 * Salva (ou limpa, com null) o rascunho da Nova Análise em
 * pacientes.anamnese.rascunho_nova_analise — jsonb já existente,
 * sem SQL novo. Relê antes para não apagar anamnese, ciclo,
 * auditoria, relatório modelo nem plano alimentar. É o que permite
 * continuar a conferência em outro aparelho, logada na mesma conta.
 */
export async function salvarRascunhoNovaAnalise(
  pacienteId: string,
  rascunho: import("@/lib/rascunho-analise").RascunhoNovaAnalise | null,
): Promise<void> {
  const atual = await buscarPaciente(pacienteId);
  if (!atual) throw new Error("Paciente não encontrado nos seus cadastros.");
  const { supabase } = await usuarioAtual();
  const anamnese: Record<string, unknown> = { ...(atual.anamnese ?? {}) };
  if (rascunho) {
    anamnese.rascunho_nova_analise = rascunho;
  } else {
    delete anamnese.rascunho_nova_analise;
  }
  const { error } = await supabase
    .from("pacientes")
    .update({ anamnese, updated_at: new Date().toISOString() })
    .eq("id", pacienteId);
  if (error) throw new Error(error.message);
}

/** Edita valor/unidade de um marcador já lançado no relatório. */
export async function atualizarResultadoAnalise(
  resultadoId: string,
  dados: { valor: number | null; valor_texto: string | null; unidade: string | null },
): Promise<ResultadoAnalise> {
  const { supabase } = await usuarioAtual();
  const { data, error } = await supabase
    .from("analise_resultados")
    .update(dados)
    .eq("id", resultadoId)
    .select(COLUNAS_RESULTADO)
    .single();
  if (error) throw new Error(error.message);
  return data as ResultadoAnalise;
}

export async function excluirResultadoAnalise(resultadoId: string): Promise<void> {
  const { supabase } = await usuarioAtual();
  const { error } = await supabase
    .from("analise_resultados")
    .delete()
    .eq("id", resultadoId);
  if (error) throw new Error(error.message);
}

/**
 * Referência/classificação editadas à mão ficam em
 * pacientes.anamnese.edicoes_resultados (jsonb existente, sem SQL
 * novo), relendo antes para não apagar anamnese nem relatório salvo.
 */
export async function salvarEdicaoResultado(
  pacienteId: string,
  resultadoId: string,
  edicao: { referencia_texto?: string; classificacao?: string },
): Promise<Paciente> {
  const atual = await buscarPaciente(pacienteId);
  if (!atual) throw new Error("Paciente não encontrado nos seus cadastros.");
  const { supabase } = await usuarioAtual();
  const anamnese = {
    ...(atual.anamnese ?? {}),
    edicoes_resultados: {
      ...(atual.anamnese?.edicoes_resultados ?? {}),
      [resultadoId]: edicao,
    },
  };
  const { data, error } = await supabase
    .from("pacientes")
    .update({ anamnese, updated_at: new Date().toISOString() })
    .eq("id", pacienteId)
    .select(COLUNAS_PACIENTE)
    .single();
  if (error) throw new Error(error.message);
  return data as Paciente;
}

/**
 * Salva a lista de relatórios completos/temporais (juntar depois)
 * em pacientes.anamnese.relatorios_conjuntos — jsonb existente,
 * sem SQL novo. Desfazer um conjunto é salvar a lista sem ele:
 * as análises individuais não são tocadas.
 */
export async function salvarRelatoriosConjuntos(
  pacienteId: string,
  conjuntos: RelatorioConjuntoSalvo[],
): Promise<Paciente> {
  const atual = await buscarPaciente(pacienteId);
  if (!atual) throw new Error("Paciente não encontrado nos seus cadastros.");
  const { supabase } = await usuarioAtual();
  const anamnese = {
    ...(atual.anamnese ?? {}),
    relatorios_conjuntos: conjuntos,
  };
  const { data, error } = await supabase
    .from("pacientes")
    .update({ anamnese, updated_at: new Date().toISOString() })
    .eq("id", pacienteId)
    .select(COLUNAS_PACIENTE)
    .single();
  if (error) throw new Error(error.message);
  return data as Paciente;
}

/**
 * Deleta UM relatório gerado do histórico da paciente: sai a seleção
 * (relatorios_conjuntos) e o texto salvo dele (relatorios_modelo).
 * Exames, resultados e os outros relatórios não são tocados.
 */
export async function excluirRelatorioGerado(
  pacienteId: string,
  conjuntoId: string,
): Promise<Paciente> {
  const atual = await buscarPaciente(pacienteId);
  if (!atual) throw new Error("Paciente não encontrado nos seus cadastros.");
  const { supabase } = await usuarioAtual();
  const anamnese = {
    ...(atual.anamnese ?? {}),
    relatorios_conjuntos: (atual.anamnese?.relatorios_conjuntos ?? []).filter(
      (c) => c.id !== conjuntoId,
    ),
    relatorios_modelo: (atual.anamnese?.relatorios_modelo ?? []).filter(
      (r) => r.analise_id !== conjuntoId,
    ),
  };
  const { data, error } = await supabase
    .from("pacientes")
    .update({ anamnese, updated_at: new Date().toISOString() })
    .eq("id", pacienteId)
    .select(COLUNAS_PACIENTE)
    .single();
  if (error) throw new Error(error.message);
  return data as Paciente;
}
