"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck2, Clock3, FileSearch, FileText, Users } from "lucide-react";
import {
  formatarData,
  rotulosServicos,
  type Analise,
  type Paciente,
} from "@/lib/fase-b";
import { carregarResumoDashboard } from "@/lib/fase-b-dados";

/**
 * Contadores reais do Dashboard (pacientes e análises do Supabase
 * da usuária logada), histórico de análises e pacientes recentes.
 * Sem sessão de dados ou com erro, mostra o estado honesto.
 */
export default function DashboardResumo({
  parte = "tudo",
}: {
  parte?: "contadores" | "listas" | "tudo";
}) {
  const [pacientes, setPacientes] = useState<Paciente[] | null>(null);
  const [analises, setAnalises] = useState<Analise[]>([]);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    carregarResumoDashboard()
      .then((resumo) => {
        if (!ativo) return;
        setPacientes(resumo.pacientes);
        setAnalises(resumo.analises);
      })
      .catch((e) => {
        if (!ativo) return;
        setErro(e instanceof Error ? e.message : "Não foi possível carregar o resumo.");
        setPacientes([]);
        setAnalises([]);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const agora = new Date();
  const concluidosMes = analises.filter((analise) => {
    if (analise.status !== "concluido") return false;
    const data = new Date(analise.updated_at);
    return data.getMonth() === agora.getMonth() && data.getFullYear() === agora.getFullYear();
  }).length;
  const pendentes = analises.filter((analise) => analise.status !== "concluido").length;
  const nomePaciente = (id: string) =>
    pacientes?.find((p) => p.id === id)?.nome ?? "Paciente";

  const cartoes = [
    { rotulo: "Total de Pacientes", valor: pacientes?.length, Icone: Users },
    { rotulo: "Total de Exames", valor: pacientes === null ? undefined : analises.length, Icone: FileSearch },
    { rotulo: "Exames Pendentes", valor: pacientes === null ? undefined : pendentes, Icone: Clock3 },
    { rotulo: "Concluídos este Mês", valor: pacientes === null ? undefined : concluidosMes, Icone: CalendarCheck2 },
  ];

  return (
    <>
      {parte !== "listas" && (
      <div className="cartoes">
        {cartoes.map(({ rotulo, valor, Icone }) => (
          <div className="cartao" key={rotulo}>
            <div className="cartao-topo">
              <span className="rotulo">{rotulo}</span>
              <Icone size={20} aria-hidden />
            </div>
            <div className="numero">{valor === undefined ? "…" : valor}</div>
          </div>
        ))}
      </div>
      )}

      {parte !== "contadores" && (
      <>
      {erro && (
        <div className="aviso aviso-erro mensagem-erro" role="alert">
          <p>Não foi possível carregar pacientes e análises: {erro}</p>
        </div>
      )}

      <div className="grade-dois">
        <section className="painel">
          <h2>Seus pacientes</h2>
          {pacientes === null ? (
            <p>Carregando pacientes...</p>
          ) : pacientes.length === 0 ? (
            <p>
              Nenhum paciente cadastrado ainda. Cadastre a primeira pessoa, com a anamnese
              resumida, para começar a Nova Análise.
            </p>
          ) : (
            <ul className="ficha-lista historico-lista">
              {pacientes.slice(0, 5).map((paciente) => (
                <li key={paciente.id}>
                  <Link className="link-acao" href={`/pacientes/${paciente.id}`}>
                    {paciente.nome}
                  </Link>
                  <Link
                    className="link-acao"
                    href={`/nova-analise?paciente=${paciente.id}`}
                  >
                    Nova Análise
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <Link className="link-acao" href="/pacientes">
            Abrir Pacientes
          </Link>
        </section>

        <section className="painel">
          <h2>Relatórios recentes</h2>
          {pacientes === null ? (
            <p>Carregando histórico...</p>
          ) : analises.length === 0 ? (
            <p>
              Nenhuma análise ainda. Na Nova Análise você lança os resultados, confere item
              a item e gera o relatório correlacionando as queixas com os marcadores alterados.
            </p>
          ) : (
            <ul className="ficha-lista historico-lista">
              {analises.slice(0, 5).map((analise) => (
                <li key={analise.id}>
                  <span>
                    <Link className="link-acao" href={`/analises/${analise.id}`}>
                      {nomePaciente(analise.paciente_id)} —{" "}
                      {formatarData(analise.data_coleta ?? analise.created_at)}
                    </Link>
                    <span className="composicao-nota">
                      {" "}
                      · {rotulosServicos(analise.servicos).join("; ") || "Análise"} ·{" "}
                      {analise.status === "concluido" ? "Concluído" : "Rascunho"}
                    </span>
                  </span>
                  <span className="card-acoes-botoes">
                    <Link className="botao-primario" href={`/analises/${analise.id}`}>
                      <FileText size={15} aria-hidden /> Abrir relatório
                    </Link>
                    <Link className="link-acao" href={`/analises/${analise.id}?editar=1`}>
                      Editar
                    </Link>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link className="link-acao" href="/nova-analise">
            Começar Nova Análise
          </Link>
        </section>
      </div>
      </>
      )}
    </>
  );
}
