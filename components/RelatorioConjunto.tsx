"use client";

import { useEffect, useState } from "react";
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
import { conjuntoDesatualizado } from "@/lib/analise-um-a-um";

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

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const [p, lista, cfg] = await Promise.all([
          buscarPaciente(pacienteId),
          listarAnalises(pacienteId),
          buscarConfigDocumento().catch(() => CONFIG_DOCUMENTO_PADRAO),
        ]);
        if (!ativo) return;
        setPaciente(p);
        setAnalises(lista);
        setConfig(cfg);
        const conjunto = p?.anamnese?.relatorios_conjuntos?.find(
          (c) => c.id === conjuntoId,
        );
        if (conjunto) {
          const todos = await listarResultadosDeAnalises(conjunto.analise_ids);
          if (ativo) setResultados(todos);
        }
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
  const maisRecente = [...selecionadas].sort((a, b) =>
    (a.data_coleta ?? a.created_at).localeCompare(b.data_coleta ?? b.created_at),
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
          {conjunto.anamnese_registrada ? " Anamnese correlacionada só pelas queixas." : ""}
        </p>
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
      <RelatorioModelo
        paciente={paciente}
        analise={{ ...maisRecente, servicos: conjunto.servicos, objetivos: conjunto.objetivos } as Analise}
        analises={selecionadas}
        resultados={resultados}
        config={config}
        aoSalvarConfig={setConfig}
        aoSalvarPaciente={setPaciente}
        abaEdicao="resumo"
        relatorioId={conjunto.id}
      />
    </>
  );
}
