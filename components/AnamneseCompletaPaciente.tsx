"use client";

import { useMemo, useState } from "react";
import { ClipboardList, Save } from "lucide-react";
import {
  SECOES_ANAMNESE,
  progressoAnamnese,
  type RespostaAnamnese,
} from "@/lib/anamnese";
import { limparRespostasQuestionario, pontuarDirigidos, pontuarQrm } from "@/lib/qrm";
import { BlocoDirigidos, BlocoQrm } from "@/components/QuestionariosQrm";
import { resumoDerivadoDasRespostas } from "@/lib/anamnese-link";
import PerguntasAnamnese from "@/components/PerguntasAnamnese";
import {
  anamneseCompleta,
  prepararPaciente,
  type Paciente,
} from "@/lib/fase-b";
import { atualizarPaciente } from "@/lib/fase-b-dados";

/**
 * Anamnese completa por seções, editável na ficha do paciente.
 * Salva em pacientes.anamnese.completa sem apagar os campos
 * resumidos; respostas-chave também atualizam o resumo que alimenta
 * a Nova Análise e o relatório.
 */
export default function AnamneseCompletaPaciente({
  paciente,
  aoSalvar,
}: {
  paciente: Paciente;
  aoSalvar: (paciente: Paciente) => void;
}) {
  const [secaoAtiva, setSecaoAtiva] = useState(SECOES_ANAMNESE[1].id);
  const [respostas, setRespostas] = useState<Record<string, RespostaAnamnese>>(
    () => ({ ...(paciente.anamnese?.completa?.respostas ?? {}) }),
  );
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);

  const progresso = useMemo(
    () => progressoAnamnese({ versao: 1, respostas }),
    [respostas],
  );
  const secao = SECOES_ANAMNESE.find((item) => item.id === secaoAtiva) ?? SECOES_ANAMNESE[0];
  const qrm = useMemo(() => pontuarQrm(respostas), [respostas]);
  const dirigidosRespondidos = useMemo(
    () => pontuarDirigidos(respostas).filter((d) => d.respondido).length,
    [respostas],
  );

  function definir(id: string, valor: RespostaAnamnese) {
    setSalvo(false);
    setRespostas((atual) => ({ ...atual, [id]: valor }));
  }


  async function salvar() {
    setSalvando(true);
    setErro(null);
    try {
      const limpas = limparRespostasQuestionario(respostas);
      const resumoAtual = anamneseCompleta(paciente.anamnese);
      const derivado = resumoDerivadoDasRespostas(limpas);
      const anamnese = {
        ...resumoAtual,
        queixas_principais: derivado.queixas_principais || resumoAtual.queixas_principais,
        objetivo: derivado.objetivo || resumoAtual.objetivo,
        historia_clinica: derivado.historia_clinica || resumoAtual.historia_clinica,
        medicamentos_em_uso: derivado.medicamentos_em_uso || resumoAtual.medicamentos_em_uso,
        suplementos_em_uso: derivado.suplementos_em_uso || resumoAtual.suplementos_em_uso,
        alergias: derivado.alergias || resumoAtual.alergias,
        habitos_sono_intestino:
          derivado.habitos_sono_intestino || resumoAtual.habitos_sono_intestino,
        completa: {
          versao: 1,
          respostas: limpas,
          atualizado_em: new Date().toISOString(),
        },
      };
      const dados = prepararPaciente({
        nome: paciente.nome,
        data_nascimento: paciente.data_nascimento,
        sexo: paciente.sexo,
        telefone: paciente.telefone,
        email: paciente.email,
        observacoes: paciente.observacoes,
        anamnese,
      });
      const atualizado = await atualizarPaciente(paciente.id, dados);
      setRespostas(limpas);
      setSalvo(true);
      aoSalvar(atualizado);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar a anamnese.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="ficha-secao" aria-labelledby="anamnese-completa-titulo">
      <h3 id="anamnese-completa-titulo">
        <ClipboardList size={19} aria-hidden /> Anamnese completa
      </h3>
      <p className="descricao">
        Questionário por seções, salvo no cadastro desta pessoa. Pode preencher aos
        poucos: {progresso.respondidas} de {progresso.total} perguntas respondidas
        ({progresso.percentual}%).
      </p>
      <div
        className="anamnese-progresso"
        role="progressbar"
        aria-valuenow={progresso.percentual}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Progresso da anamnese completa"
      >
        <span style={{ width: `${progresso.percentual}%` }} />
      </div>

      <div className="abas anamnese-abas" role="tablist" aria-label="Seções da anamnese">
        <button
          type="button"
          role="tab"
          aria-selected={secaoAtiva === "qrm"}
          className={secaoAtiva === "qrm" ? "aba ativa" : "aba"}
          onClick={() => setSecaoAtiva("qrm")}
        >
          QRM pontuado ({qrm.respondidos}/{qrm.totalItens}
          {qrm.respondido ? ` · ${qrm.total} pts` : ""})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={secaoAtiva === "dirigidos"}
          className={secaoAtiva === "dirigidos" ? "aba ativa" : "aba"}
          onClick={() => setSecaoAtiva("dirigidos")}
        >
          Questionários dirigidos ({dirigidosRespondidos}/5)
        </button>
        {SECOES_ANAMNESE.map((item) => {
          const dadosSecao = progresso.secoes.find((s) => s.id === item.id);
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={secaoAtiva === item.id}
              className={secaoAtiva === item.id ? "aba ativa" : "aba"}
              onClick={() => setSecaoAtiva(item.id)}
            >
              {item.titulo} ({dadosSecao?.respondidas ?? 0}/{item.perguntas.length})
            </button>
          );
        })}
      </div>

      {secaoAtiva === "qrm" ? (
        <>
          <h4 className="anamnese-secao-titulo">QRM — rastreamento metabólico pontuado</h4>
          <BlocoQrm respostas={respostas} aoDefinir={definir} />
        </>
      ) : secaoAtiva === "dirigidos" ? (
        <>
          <h4 className="anamnese-secao-titulo">Questionários dirigidos (opcionais)</h4>
          <BlocoDirigidos respostas={respostas} aoDefinir={definir} />
        </>
      ) : (
        <>
          <h4 className="anamnese-secao-titulo">{secao.titulo}</h4>
          <p className="form-dica">{secao.descricao}</p>
          <PerguntasAnamnese secao={secao} respostas={respostas} aoDefinir={definir} />
        </>
      )}

      {erro && (
        <div className="aviso aviso-erro mensagem-erro" role="alert">
          <p>Não foi possível salvar: {erro}</p>
        </div>
      )}
      {salvo && <p className="form-dica">Anamnese completa salva.</p>}

      <div className="modal-rodape">
        <button type="button" className="botao-primario" onClick={() => void salvar()} disabled={salvando}>
          <Save size={16} aria-hidden /> {salvando ? "Salvando..." : "Salvar anamnese completa"}
        </button>
      </div>
    </section>
  );
}
