"use client";

import { useMemo, useState } from "react";
import { ClipboardList, Save } from "lucide-react";
import {
  SECOES_ANAMNESE,
  limparRespostasAnamnese,
  progressoAnamnese,
  textoResposta,
  type PerguntaAnamnese,
  type RespostaAnamnese,
} from "@/lib/anamnese";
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

  function definir(id: string, valor: RespostaAnamnese) {
    setSalvo(false);
    setRespostas((atual) => ({ ...atual, [id]: valor }));
  }

  function alternarMultipla(pergunta: PerguntaAnamnese, opcao: string) {
    const atual = Array.isArray(respostas[pergunta.id])
      ? (respostas[pergunta.id] as string[])
      : [];
    definir(
      pergunta.id,
      atual.includes(opcao) ? atual.filter((item) => item !== opcao) : [...atual, opcao],
    );
  }

  async function salvar() {
    setSalvando(true);
    setErro(null);
    try {
      const limpas = limparRespostasAnamnese(respostas);
      const resumoAtual = anamneseCompleta(paciente.anamnese);
      const texto = (id: string) => textoResposta(limpas[id]);
      const anamnese = {
        ...resumoAtual,
        queixas_principais: texto("queixa_principal") || resumoAtual.queixas_principais,
        objetivo: texto("prioridade_expectativa") || resumoAtual.objetivo,
        historia_clinica:
          [texto("diagnosticos"), texto("cirurgias_internacoes"), texto("saude_mental")]
            .filter(Boolean)
            .join("\n") || resumoAtual.historia_clinica,
        medicamentos_em_uso: texto("medicamentos_em_uso") || resumoAtual.medicamentos_em_uso,
        suplementos_em_uso: texto("suplementos_em_uso") || resumoAtual.suplementos_em_uso,
        alergias: texto("alergias") || resumoAtual.alergias,
        habitos_sono_intestino:
          [
            texto("funcionamento_intestinal"),
            texto("detalhe_intestino"),
            texto("qualidade_sono"),
            texto("atividade_fisica"),
          ]
            .filter(Boolean)
            .join("\n") || resumoAtual.habitos_sono_intestino,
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

  function renderPergunta(pergunta: PerguntaAnamnese) {
    const resposta = respostas[pergunta.id];
    if (pergunta.tipo === "texto_longo") {
      return (
        <textarea
          rows={3}
          value={typeof resposta === "string" ? resposta : ""}
          onChange={(e) => definir(pergunta.id, e.target.value)}
          placeholder={pergunta.dica}
        />
      );
    }
    if (pergunta.tipo === "texto") {
      return (
        <input
          type="text"
          value={typeof resposta === "string" ? resposta : ""}
          onChange={(e) => definir(pergunta.id, e.target.value)}
          placeholder={pergunta.dica}
        />
      );
    }
    if (pergunta.tipo === "escala") {
      const valor = typeof resposta === "string" ? resposta : "";
      return (
        <span className="anamnese-escala">
          <input
            type="range"
            min="0"
            max="10"
            step="1"
            value={valor || "0"}
            onChange={(e) => definir(pergunta.id, e.target.value)}
            aria-label={pergunta.rotulo}
          />
          <strong>{valor === "" ? "—" : valor}</strong>
        </span>
      );
    }
    const opcoes = pergunta.tipo === "sim_nao" ? ["Sim", "Não"] : pergunta.opcoes ?? [];
    const selecionadas = Array.isArray(resposta) ? resposta : resposta ? [resposta] : [];
    return (
      <span className="anamnese-opcoes">
        {opcoes.map((opcao) => {
          const ativa = selecionadas.includes(opcao);
          return (
            <button
              key={opcao}
              type="button"
              className={ativa ? "anamnese-chip anamnese-chip-ativo" : "anamnese-chip"}
              aria-pressed={ativa}
              onClick={() =>
                pergunta.tipo === "multipla_escolha"
                  ? alternarMultipla(pergunta, opcao)
                  : definir(pergunta.id, ativa ? "" : opcao)
              }
            >
              {opcao}
            </button>
          );
        })}
      </span>
    );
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

      <h4 className="anamnese-secao-titulo">{secao.titulo}</h4>
      <p className="form-dica">{secao.descricao}</p>
      <div className="form-grade">
        {secao.perguntas.map((pergunta) => (
          <label key={pergunta.id} className="filtro form-largo">
            <span>{pergunta.rotulo}</span>
            {renderPergunta(pergunta)}
          </label>
        ))}
      </div>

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
