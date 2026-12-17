"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileSearch, Pencil, Plus, Trash2 } from "lucide-react";
import FormularioPaciente from "@/components/FormularioPaciente";
import AnamneseCompletaPaciente from "@/components/AnamneseCompletaPaciente";
import AnamneseLinkPaciente from "@/components/AnamneseLinkPaciente";
import {
  formatarData,
  idadeEmAnos,
  resumoAnamnese,
  rotuloServico,
  type Analise,
  type Paciente,
} from "@/lib/fase-b";
import {
  buscarPaciente,
  excluirAnalise,
  listarAnalises,
} from "@/lib/fase-b-dados";

/**
 * Ficha do paciente: dados, anamnese resumida e histórico de
 * análises, com atalho para Nova Análise já com a pessoa escolhida.
 */
export default function DetalhePaciente({ pacienteId }: { pacienteId: string }) {
  const [paciente, setPaciente] = useState<Paciente | null | undefined>(undefined);
  const [analises, setAnalises] = useState<Analise[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [excluindoAnalise, setExcluindoAnalise] = useState<Analise | null>(null);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const [p, lista] = await Promise.all([
          buscarPaciente(pacienteId),
          listarAnalises(pacienteId),
        ]);
        if (!ativo) return;
        setPaciente(p);
        setAnalises(lista);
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

  async function confirmarExclusaoAnalise() {
    if (!excluindoAnalise) return;
    setOcupado(true);
    try {
      await excluirAnalise(excluindoAnalise.id);
      setAnalises((atual) => atual.filter((a) => a.id !== excluindoAnalise.id));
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
          <p className="descricao">
            {paciente.data_nascimento
              ? `Nascimento ${formatarData(paciente.data_nascimento)}${idade !== null ? ` · ${idade} anos` : ""}`
              : "Nascimento não informado"}
            {paciente.sexo ? ` · ${paciente.sexo}` : ""}
            {paciente.telefone ? ` · ${paciente.telefone}` : ""}
            {paciente.email ? ` · ${paciente.email}` : ""}
          </p>
        </div>
        <span className="card-acoes-botoes">
          <button type="button" className="botao-secundario" onClick={() => setEditando(true)}>
            <Pencil size={16} aria-hidden /> Editar cadastro e anamnese
          </button>
          <Link className="botao-primario" href={`/nova-analise?paciente=${paciente.id}`}>
            <Plus size={17} aria-hidden /> Nova Análise
          </Link>
        </span>
      </div>

      {erro && (
        <div className="aviso aviso-erro mensagem-erro" role="alert">
          <p>{erro}</p>
        </div>
      )}

      {paciente.observacoes && (
        <section className="ficha-secao">
          <h3>Observações</h3>
          <p>{paciente.observacoes}</p>
        </section>
      )}

      <section className="ficha-secao" aria-labelledby="anamnese-titulo">
        <h3 id="anamnese-titulo">Anamnese resumida</h3>
        {anamnese.length === 0 ? (
          <p>
            Anamnese ainda não registrada. Edite o cadastro para preencher queixas,
            história clínica, medicamentos, suplementos, alergias, hábitos e objetivo —
            a análise cruza o exame com essa história.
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

      <AnamneseLinkPaciente paciente={paciente} aoSalvar={setPaciente} />

      <section className="ficha-secao" aria-labelledby="historico-titulo">
        <h3 id="historico-titulo">
          <FileSearch size={19} aria-hidden /> Histórico de análises ({analises.length})
        </h3>
        {analises.length === 0 ? (
          <p>
            Nenhuma análise ainda para esta pessoa. Comece pela Nova Análise: lançar os
            resultados, conferir item a item e gerar o relatório.
          </p>
        ) : (
          <ul className="ficha-lista historico-lista">
            {analises.map((analise) => (
              <li key={analise.id}>
                <span>
                  <Link className="link-acao" href={`/analises/${analise.id}`}>
                    Análise de {formatarData(analise.data_coleta ?? analise.created_at)}
                  </Link>
                  <span className="composicao-nota">
                    {" "}
                    · {analise.servicos.map(rotuloServico).join("; ") || "Sem serviço marcado"}
                    {analise.laboratorio ? ` · ${analise.laboratorio}` : ""} ·{" "}
                    {analise.status === "concluido" ? "Concluída" : "Rascunho"}
                  </span>
                </span>
                <button
                  type="button"
                  className="botao-icone botao-icone-perigo"
                  aria-label="Excluir esta análise"
                  onClick={() => setExcluindoAnalise(analise)}
                >
                  <Trash2 size={16} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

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
