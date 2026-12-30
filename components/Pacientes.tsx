"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FileText, Pencil, Plus, Trash2, UserRound } from "lucide-react";
import FormularioPaciente from "@/components/FormularioPaciente";
import {
  formatarData,
  idadeEmAnos,
  resumoAnamnese,
  type Paciente,
} from "@/lib/fase-b";
import { excluirPaciente, listarAnalises, listarPacientes } from "@/lib/fase-b-dados";
import { relatorioRecentePorPaciente } from "@/lib/relatorio-simples";
import type { Analise } from "@/lib/fase-b";
import { normalizar } from "@/lib/texto";

/**
 * Lista de pacientes da usuária logada (Supabase + RLS), com busca,
 * cadastro/edição/exclusão e resumo da anamnese em cada card.
 * Estado vazio honesto: nenhum paciente de demonstração.
 */
export default function Pacientes() {
  const [pacientes, setPacientes] = useState<Paciente[] | null>(null);
  const [analises, setAnalises] = useState<Analise[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");
  const [filtroSexo, setFiltroSexo] = useState("");
  const [filtroAnamnese, setFiltroAnamnese] = useState("");
  const [formulario, setFormulario] = useState<{ paciente: Paciente | null } | null>(null);
  const [excluindo, setExcluindo] = useState<Paciente | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function carregar() {
    setErro(null);
    try {
      const [lista, listaAnalises] = await Promise.all([
        listarPacientes(),
        listarAnalises().catch(() => [] as Analise[]),
      ]);
      setPacientes(lista);
      setAnalises(listaAnalises);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar os pacientes.");
      setPacientes([]);
    }
  }

  useEffect(() => {
    void carregar();
  }, []);

  const filtrados = useMemo(() => {
    const termo = normalizar(busca);
    return (pacientes ?? []).filter((paciente) => {
      if (
        termo &&
        !normalizar(
          `${paciente.nome} ${paciente.email ?? ""} ${paciente.telefone ?? ""} ${paciente.anamnese?.cadastro?.cidade ?? ""}`,
        ).includes(termo)
      ) {
        return false;
      }
      if (filtroSexo && paciente.sexo !== filtroSexo) return false;
      const temAnamnese = resumoAnamnese(paciente.anamnese).length > 0;
      if (filtroAnamnese === "com" && !temAnamnese) return false;
      if (filtroAnamnese === "sem" && temAnamnese) return false;
      return true;
    });
  }, [pacientes, busca, filtroSexo, filtroAnamnese]);
  const recentes = relatorioRecentePorPaciente(analises);
  const comAnamnese = (pacientes ?? []).filter(
    (paciente) => resumoAnamnese(paciente.anamnese).length > 0,
  ).length;

  async function confirmarExclusao() {
    if (!excluindo) return;
    setOcupado(true);
    try {
      await excluirPaciente(excluindo.id);
      setPacientes((atual) => (atual ?? []).filter((p) => p.id !== excluindo.id));
      setExcluindo(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível excluir.");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <div className="meus-cabecalho">
        <div>
          <h1>Pacientes</h1>
          <p className="descricao">
            Cadastro com anamnese resumida, salvo no seu Supabase. Cada usuária vê só os
            próprios pacientes.
          </p>
        </div>
        <button
          type="button"
          className="botao-primario"
          onClick={() => setFormulario({ paciente: null })}
        >
          <Plus size={17} aria-hidden /> Novo paciente
        </button>
      </div>

      <div className="aviso guia-relatorio" role="note">
        <p>
          <strong>Procurando um relatório?</strong> Busque a paciente abaixo e toque em{" "}
          <strong>Abrir relatório</strong> no cartão dela. Caminho completo: Pacientes →
          nome da paciente → aba Exames e Relatórios → Abrir relatório.
        </p>
      </div>

      <div className="filtros">
        <label className="filtro">
          <span>Buscar</span>
          <input
            type="search"
            placeholder="Nome, e-mail, telefone ou cidade..."
            aria-label="Buscar paciente"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </label>
        <label className="filtro">
          <span>Sexo</span>
          <select value={filtroSexo} onChange={(e) => setFiltroSexo(e.target.value)}>
            <option value="">Todos</option>
            <option value="feminino">Feminino</option>
            <option value="masculino">Masculino</option>
            <option value="outro">Outro</option>
          </select>
        </label>
        <label className="filtro">
          <span>Anamnese</span>
          <select value={filtroAnamnese} onChange={(e) => setFiltroAnamnese(e.target.value)}>
            <option value="">Todas</option>
            <option value="com">Com anamnese</option>
            <option value="sem">Sem anamnese ainda</option>
          </select>
        </label>
      </div>
      {pacientes !== null && (
        <p className="contador-resultados">
          {pacientes.length} paciente(s) cadastrado(s) · {comAnamnese} com anamnese ·{" "}
          {filtrados.length} na lista atual
        </p>
      )}

      {erro && (
        <div className="aviso aviso-erro mensagem-erro" role="alert">
          <p>Não foi possível carregar seus pacientes: {erro}</p>
          <button type="button" className="botao-secundario" onClick={() => void carregar()}>
            Tentar de novo
          </button>
        </div>
      )}

      {pacientes === null ? (
        <p className="descricao">Carregando pacientes...</p>
      ) : filtrados.length === 0 ? (
        <section className="painel">
          <h2>Nenhum paciente {busca ? "encontrado" : "cadastrado ainda"}</h2>
          <p>
            {busca
              ? "Nenhum paciente bate com a busca. Confira o nome digitado."
              : "Cadastre a primeira pessoa para começar a Nova Análise. Sem paciente de demonstração: só entra quem você cadastrar."}
          </p>
        </section>
      ) : (
        <>
          <p className="descricao">
            {filtrados.length} paciente(s) {busca ? "na busca" : "cadastrado(s)"}.
          </p>
          <div className="grade-ativos">
            {filtrados.map((paciente) => {
              const idade = idadeEmAnos(paciente.data_nascimento);
              const anamnese = resumoAnamnese(paciente.anamnese);
              return (
                <article className="cartao card-ativo" key={paciente.id}>
                  <div className="cartao-topo">
                    <span className="rotulo">
                      <UserRound size={16} aria-hidden /> Paciente
                    </span>
                    <span className="selo selo-categoria">
                      {anamnese.length ? "Anamnese registrada" : "Sem anamnese ainda"}
                    </span>
                  </div>
                  <h3 className="card-titulo">
                    <Link href={`/pacientes/${paciente.id}`}>{paciente.nome}</Link>
                  </h3>
                  <p className="card-texto">
                    {paciente.data_nascimento
                      ? `Nascimento ${formatarData(paciente.data_nascimento)}${idade !== null ? ` · ${idade} anos` : ""}`
                      : "Nascimento não informado"}
                    {paciente.sexo ? ` · ${paciente.sexo}` : ""}
                  </p>
                  {anamnese[0] && (
                    <p className="card-texto">
                      <strong>{anamnese[0].rotulo}:</strong> {anamnese[0].texto}
                    </p>
                  )}
                  {recentes.get(paciente.id) && (
                    <p className="card-texto">
                      <strong>Relatório mais recente:</strong>{" "}
                      {formatarData(
                        recentes.get(paciente.id)!.data_coleta ??
                          recentes.get(paciente.id)!.created_at,
                      )}{" "}
                      ·{" "}
                      {recentes.get(paciente.id)!.status === "concluido"
                        ? "Concluído"
                        : "Rascunho"}
                    </p>
                  )}
                  <div className="card-acoes">
                    <span className="card-acoes-botoes">
                      {recentes.get(paciente.id) ? (
                        <>
                          <Link
                            className="botao-primario"
                            href={`/analises/${recentes.get(paciente.id)!.id}`}
                          >
                            <FileText size={16} aria-hidden /> Abrir relatório
                          </Link>
                          <Link
                            className="link-acao"
                            href={`/analises/${recentes.get(paciente.id)!.id}?editar=1`}
                          >
                            Editar
                          </Link>
                        </>
                      ) : (
                        <span className="composicao-nota">Sem relatório ainda</span>
                      )}
                      <Link className="link-acao" href={`/pacientes/${paciente.id}`}>
                        Abrir ficha
                      </Link>
                      <Link className="link-acao" href={`/nova-analise?paciente=${paciente.id}`}>
                        Nova Análise
                      </Link>
                    </span>
                    <span className="card-acoes-botoes">
                      <button
                        type="button"
                        className="botao-icone"
                        aria-label={`Editar ${paciente.nome}`}
                        onClick={() => setFormulario({ paciente })}
                      >
                        <Pencil size={16} aria-hidden />
                      </button>
                      <button
                        type="button"
                        className="botao-icone botao-icone-perigo"
                        aria-label={`Excluir ${paciente.nome}`}
                        onClick={() => setExcluindo(paciente)}
                      >
                        <Trash2 size={16} aria-hidden />
                      </button>
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {formulario && (
        <FormularioPaciente
          paciente={formulario.paciente}
          aoFechar={() => setFormulario(null)}
          aoSalvar={(salvo) => {
            setFormulario(null);
            setPacientes((atual) => {
              const lista = atual ?? [];
              const existe = lista.some((p) => p.id === salvo.id);
              const nova = existe
                ? lista.map((p) => (p.id === salvo.id ? salvo : p))
                : [...lista, salvo];
              return nova.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
            });
          }}
        />
      )}

      {excluindo && (
        <div className="modal-fundo" role="dialog" aria-modal="true" aria-labelledby="excluir-paciente-titulo">
          <div className="modal-cartao modal-cartao-pequeno">
            <h2 id="excluir-paciente-titulo">Excluir paciente?</h2>
            <p>
              <strong>{excluindo.nome}</strong> e o histórico de análises dela serão
              apagados do seu Supabase. Essa ação não tem desfazer.
            </p>
            <div className="modal-rodape">
              <button
                type="button"
                className="botao-secundario"
                onClick={() => setExcluindo(null)}
                disabled={ocupado}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="botao-perigo"
                onClick={() => void confirmarExclusao()}
                disabled={ocupado}
              >
                {ocupado ? "Excluindo..." : "Excluir paciente"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
