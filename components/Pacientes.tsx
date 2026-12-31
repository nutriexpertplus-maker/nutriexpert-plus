"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FlaskConical, FolderOpen, Pencil, Plus, Trash2 } from "lucide-react";
import FormularioPaciente from "@/components/FormularioPaciente";
import {
  formatarData,
  idadeEmAnos,
  resumoAnamnese,
  type Paciente,
} from "@/lib/fase-b";
import { excluirPaciente, listarAnalises, listarPacientes } from "@/lib/fase-b-dados";
import type { Analise } from "@/lib/fase-b";
import { normalizar } from "@/lib/texto";

/**
 * Lista de pacientes da usuária logada (Supabase + RLS), com busca e
 * cadastro/edição/exclusão. Cartão limpo: nome, dados básicos e
 * contadores — queixas/anamnese ficam dentro da ficha, sem despejo.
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
  const examesPorPaciente = new Map<string, number>();
  for (const analise of analises) {
    examesPorPaciente.set(analise.paciente_id, (examesPorPaciente.get(analise.paciente_id) ?? 0) + 1);
  }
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
            Abra a paciente para ver o histórico de exames e o histórico de relatórios.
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
          <div className="grade-ativos">
            {filtrados.map((paciente) => {
              const idade = idadeEmAnos(paciente.data_nascimento);
              const anamnese = resumoAnamnese(paciente.anamnese);
              const totalExames = examesPorPaciente.get(paciente.id) ?? 0;
              const totalRelatorios = paciente.anamnese?.relatorios_conjuntos?.length ?? 0;
              return (
                <article className="cartao paciente-card" key={paciente.id}>
                  <div className="paciente-card-topo">
                    <h3 className="paciente-card-nome">
                      <Link href={`/pacientes/${paciente.id}`}>{paciente.nome}</Link>
                    </h3>
                    <span className="selo selo-categoria">
                      {anamnese.length ? "Anamnese registrada" : "Sem anamnese"}
                    </span>
                  </div>
                  <p className="paciente-card-meta">
                    {idade !== null ? `${idade} anos` : "Idade não informada"}
                    {paciente.sexo ? ` · ${paciente.sexo}` : ""}
                    {paciente.data_nascimento
                      ? ` · Nascimento ${formatarData(paciente.data_nascimento)}`
                      : ""}
                  </p>
                  <p className="paciente-card-contadores">
                    {totalExames} exame(s) no histórico · {totalRelatorios} relatório(s) gerado(s)
                  </p>
                  <div className="paciente-card-acoes">
                    <Link className="botao-primario" href={`/pacientes/${paciente.id}`}>
                      <FolderOpen size={15} aria-hidden /> Abrir paciente
                    </Link>
                    <Link
                      className="botao-secundario"
                      href={`/nova-analise?paciente=${paciente.id}`}
                    >
                      <FlaskConical size={15} aria-hidden /> Analisar exame
                    </Link>
                    <span className="paciente-card-icones">
                      <button
                        type="button"
                        className="botao-icone"
                        aria-label={`Editar ${paciente.nome}`}
                        onClick={() => setFormulario({ paciente })}
                      >
                        <Pencil size={15} aria-hidden />
                      </button>
                      <button
                        type="button"
                        className="botao-icone botao-icone-perigo"
                        aria-label={`Excluir ${paciente.nome}`}
                        onClick={() => setExcluindo(paciente)}
                      >
                        <Trash2 size={15} aria-hidden />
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
