"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import RelatorioModelo from "@/components/RelatorioModelo";
import { rotulosObjetivos, rotulosServicos, type Analise, type Paciente, type ResultadoAnalise } from "@/lib/fase-b";
import {
  buscarConfigDocumento,
  buscarPaciente,
  listarAnalises,
  listarResultadosDeAnalises,
} from "@/lib/fase-b-dados";
import {
  CONFIG_DOCUMENTO_PADRAO,
  type ConfigDocumento,
} from "@/lib/relatorio-modelo";
import { conjuntoDesatualizado, examesSemResultados } from "@/lib/analise-um-a-um";

/**
 * Relatório completo e temporal: nasce da seleção de análises
 * individuais já conferidas uma a uma. É um documento à parte —
 * desfazer a seleção na ficha não apaga nenhuma individual, e as
 * edições de texto dele ficam separadas das dos individuais.
 */
export default function RelatorioConjunto({
  pacienteId,
  conjuntoId,
}: {
  pacienteId: string;
  conjuntoId: string;
}) {
  const [paciente, setPaciente] = useState<Paciente | null | undefined>(undefined);
  const [analises, setAnalises] = useState<Analise[]>([]);
  const [resultados, setResultados] = useState<ResultadoAnalise[]>([]);
  const [config, setConfig] = useState<ConfigDocumento>(CONFIG_DOCUMENTO_PADRAO);
  const [erro, setErro] = useState<string | null>(null);
  const parametros = useSearchParams();
  const autoBaixar = parametros.get("baixar") === "1";
  const abrirEditando = parametros.get("editar") === "1";
  useEffect(() => {
    if (!abrirEditando || !paciente) return;
    document.getElementById("relatorio-modelo-titulo")?.scrollIntoView({ behavior: "smooth" });
  }, [abrirEditando, paciente]);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const [p, lista, cfg] = await Promise.all([
          buscarPaciente(pacienteId),
          listarAnalises(pacienteId),
          buscarConfigDocumento().catch(() => CONFIG_DOCUMENTO_PADRAO),
        ]);
        const conjunto = p?.anamnese?.relatorios_conjuntos?.find(
          (c) => c.id === conjuntoId,
        );
        // Resultados ANTES de montar a tela (correção 30/12/2026):
        // montar o relatório com a lista ainda vazia congelava o
        // texto em "0 marcadores", mesmo com os exames salvos.
        const todos = conjunto
          ? await listarResultadosDeAnalises(conjunto.analise_ids)
          : [];
        if (!ativo) return;
        setPaciente(p);
        setAnalises(lista);
        setConfig(cfg);
        setResultados(todos);
      } catch (e) {
        if (!ativo) return;
        setErro(e instanceof Error ? e.message : "Não foi possível carregar o relatório conjunto.");
        setPaciente(null);
      }
    })();
    return () => {
      ativo = false;
    };
  }, [pacienteId, conjuntoId]);

  if (paciente === undefined) return <p className="descricao">Carregando relatório conjunto...</p>;

  const conjunto = paciente?.anamnese?.relatorios_conjuntos?.find(
    (c) => c.id === conjuntoId,
  );
  const selecionadas = conjunto
    ? analises.filter((a) => conjunto.analise_ids.includes(a.id))
    : [];
  const chaveData = (valor: string) => {
    const br = valor.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    return br ? `${br[3]}-${br[2]}-${br[1]}` : valor.slice(0, 10);
  };
  const maisRecente = [...selecionadas].sort(
    (a, b) =>
      chaveData(a.data_coleta ?? a.created_at).localeCompare(
        chaveData(b.data_coleta ?? b.created_at),
      ) || a.created_at.localeCompare(b.created_at),
  )[selecionadas.length - 1];

  if (!paciente || !conjunto || !maisRecente) {
    return (
      <>
        <Link className="voltar" href={`/pacientes/${pacienteId}`}>
          <ArrowLeft size={17} aria-hidden /> Voltar para a ficha da paciente
        </Link>
        <section className="painel">
          <h1>Relatório conjunto não encontrado</h1>
          <p>
            {erro ??
              "Esta seleção pode ter sido desfeita. As análises individuais continuam na ficha, em Exames e Relatórios — marque os exames e gere um novo conjunto, sem reconferir."}
          </p>
        </section>
      </>
    );
  }

  const desatualizado = conjuntoDesatualizado(conjunto, analises);
  const semResultados = examesSemResultados(selecionadas, resultados);
  const todosSemResultados =
    selecionadas.length > 0 && semResultados.length === selecionadas.length;

  return (
    <>
      <Link className="voltar" href={`/pacientes/${pacienteId}`}>
        <ArrowLeft size={17} aria-hidden /> Voltar para a ficha da paciente
      </Link>
      <section className="painel nao-imprimir fluxo-simples">
        <h1>{selecionadas.length > 1 ? "Relatório descritivo temporal" : "Relatório"}</h1>
        <p className="descricao">
          {selecionadas.length} exame(s) do histórico, juntados pela sua seleção.
          Itens: {rotulosServicos(conjunto.servicos).join("; ") || "todos"}.
          {conjunto.objetivos?.length ? <> Objetivos: {rotulosObjetivos(conjunto.objetivos).join("; ")}.</> : null}
        </p>
        {semResultados.length > 0 && (
          <div className="aviso aviso-atencao" role="alert">
            {semResultados.map((bloqueio) => (
              <p key={bloqueio.analise.id}>{bloqueio.mensagem}</p>
            ))}
          </div>
        )}
        {desatualizado && (
          <div className="aviso aviso-atencao" role="alert">
            <p>
              Uma análise individual foi corrigida depois deste conjunto. A tabela já
              usa os valores novos; regenere o conjunto na ficha da paciente para
              atualizar o registro, sem perder suas edições de texto.
            </p>
          </div>
        )}
      </section>
      {!todosSemResultados && (
      <RelatorioModelo
        paciente={paciente}
        analise={{ ...maisRecente, servicos: conjunto.servicos, objetivos: conjunto.objetivos } as Analise}
        analises={selecionadas}
        resultados={resultados}
        incluirTodasAnalises
        config={config}
        aoSalvarConfig={setConfig}
        aoSalvarPaciente={setPaciente}
        abaEdicao="resumo"
        relatorioId={conjunto.id}
        autoBaixar={autoBaixar}
      />
      )}
    </>
  );
}
