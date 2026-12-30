"use client";

import { useMemo } from "react";
import { Activity, ClipboardList, Layers } from "lucide-react";
import type { RespostaAnamnese } from "@/lib/anamnese";
import {
  QUESTIONARIOS_DIRIGIDOS,
  SECOES_QRM,
  montarFotoFuncional,
  pontuarDirigidos,
  pontuarQrm,
} from "@/lib/qrm";
import { buscarMarcador } from "@/lib/marcadores";
import { posicaoLimpa } from "@/lib/relatorio-modelo";
import { formatarData, type Analise, type Paciente, type ResultadoAnalise } from "@/lib/fase-b";
import PerguntasAnamnese from "@/components/PerguntasAnamnese";

/**
 * QRM pontuado, questionários dirigidos e foto funcional
 * (lote 2 do curso Gabriel de Carvalho), compartilhados entre a
 * ficha do paciente e a página pública do link. Quantifica
 * queixas e organiza a leitura por sistema — sem diagnóstico
 * automático e sem prescrição.
 */

export function ResumoQrm({
  respostas,
}: {
  respostas: Record<string, RespostaAnamnese>;
}) {
  const qrm = useMemo(() => pontuarQrm(respostas), [respostas]);
  if (!qrm.respondido) {
    return (
      <p className="form-dica">
        QRM ainda não respondido. Cada sintoma recebe de 0 (nunca ou raramente) a 4
        (frequente, forte); a pontuação por seção mostra onde a carga de queixas se
        concentra.
      </p>
    );
  }
  return (
    <div className="qrm-resumo">
      <p>
        <strong>Total: {qrm.total} pontos</strong> — {qrm.leituraTotal}.{" "}
        {qrm.respondidos} de {qrm.totalItens} itens respondidos.
      </p>
      {qrm.maiorCarga.length > 0 && (
        <>
          <p className="form-dica">Seções com maior carga de queixas:</p>
          <ul className="qrm-cargas">
            {qrm.maiorCarga.slice(0, 8).map((secao) => (
              <li key={secao.id} className={secao.destaque ? "qrm-carga-destaque" : undefined}>
                <span>
                  {secao.titulo}
                  {secao.destaque ? " — destaque" : ""}
                </span>
                <span className="qrm-barra" aria-hidden>
                  <span style={{ width: `${Math.min(100, (secao.pontos / secao.maximo) * 100)}%` }} />
                </span>
                <strong>
                  {secao.pontos}/{secao.maximo}
                </strong>
              </li>
            ))}
          </ul>
          <p className="form-dica">
            Destaque segue a referência do curso: 10 ou mais pontos numa seção, ou 4
            itens marcados. É quantificação de queixas para a sua leitura, não
            diagnóstico.
          </p>
        </>
      )}
    </div>
  );
}

export function BlocoQrm({
  respostas,
  aoDefinir,
}: {
  respostas: Record<string, RespostaAnamnese>;
  aoDefinir: (id: string, valor: RespostaAnamnese) => void;
}) {
  const qrm = useMemo(() => pontuarQrm(respostas), [respostas]);
  return (
    <div>
      <p className="form-dica">
        Questionário de Rastreamento Metabólico: para cada sintoma, marque como foi
        nos últimos meses — 0 nunca ou raramente, 1 às vezes leve, 2 às vezes forte,
        3 frequente leve, 4 frequente forte.
      </p>
      <ResumoQrm respostas={respostas} />
      {SECOES_QRM.map((secao) => {
        const pontuacao = qrm.secoes.find((s) => s.id === secao.id);
        return (
          <div key={secao.id} className="qrm-secao">
            <h4 className="anamnese-secao-titulo">
              {secao.titulo}{" "}
              <span className="form-dica">
                ({pontuacao?.pontos ?? 0}/{pontuacao?.maximo ?? 0} pontos
                {pontuacao?.destaque ? " · destaque" : ""})
              </span>
            </h4>
            <PerguntasAnamnese secao={secao} respostas={respostas} aoDefinir={aoDefinir} />
          </div>
        );
      })}
    </div>
  );
}

export function BlocoDirigidos({
  respostas,
  aoDefinir,
}: {
  respostas: Record<string, RespostaAnamnese>;
  aoDefinir: (id: string, valor: RespostaAnamnese) => void;
}) {
  const pontuacoes = useMemo(() => pontuarDirigidos(respostas), [respostas]);
  return (
    <div>
      <p className="form-dica">
        Questionários dirigidos opcionais, aplicados conforme a queixa — não é
        preciso responder todos. A pontuação organiza os sinais relatados; não fecha
        diagnóstico.
      </p>
      {QUESTIONARIOS_DIRIGIDOS.map((questionario) => {
        const pontuacao = pontuacoes.find((p) => p.id === questionario.id);
        return (
          <details key={questionario.id} className="qrm-dirigido" open={pontuacao?.respondido}>
            <summary>
              {questionario.titulo}
              {pontuacao?.respondido ? (
                <span className="form-dica">
                  {" "}
                  — {pontuacao.bristol
                    ? `Bristol tipo ${pontuacao.bristol.tipo} (${pontuacao.bristol.leitura})`
                    : pontuacao.toxinas
                      ? `${pontuacao.toxinas.sinais}/${pontuacao.toxinas.sinaisTotal} sinais · ${pontuacao.toxinas.exposicoes}/${pontuacao.toxinas.exposicoesTotal} exposições`
                      : `${pontuacao.pontos}/${pontuacao.maximo} pontos`}
                </span>
              ) : (
                <span className="form-dica"> — opcional, não respondido</span>
              )}
            </summary>
            <p className="form-dica">{questionario.descricao}</p>
            <p className="form-dica">{questionario.leitura}</p>
            <PerguntasAnamnese
              secao={questionario}
              respostas={respostas}
              aoDefinir={aoDefinir}
            />
            {pontuacao?.respondido && pontuacao.destaques.length > 0 && (
              <p className="form-dica">
                Em destaque: {pontuacao.destaques.join("; ")}.
              </p>
            )}
          </details>
        );
      })}
    </div>
  );
}

/**
 * Foto funcional na ficha: por sistema da matriz, a carga de
 * queixas do QRM, os dirigidos respondidos e os marcadores
 * alterados da coleta mais recente — numa tela só.
 */
export function FotoFuncionalPaciente({
  paciente,
  analises,
  resultados,
}: {
  paciente: Paciente;
  analises: Analise[];
  resultados: ResultadoAnalise[];
}) {
  const foto = useMemo(() => {
    const ordenadas = [...analises].sort((a, b) =>
      (b.data_coleta ?? b.created_at).localeCompare(a.data_coleta ?? a.created_at),
    );
    const recente = ordenadas[0];
    const alterados = recente
      ? resultados
          .filter((r) => r.analise_id === recente.id && r.valor !== null)
          .map((resultado) => {
            const marcador = buscarMarcador(resultado.marcador_id);
            return marcador ? { marcador, resultado } : null;
          })
          .filter((item) => item !== null)
          .filter(
            (item) =>
              posicaoLimpa(item.marcador, item.resultado.valor as number, paciente.sexo)
                .classe === "fora",
          )
      : [];
    return {
      coleta: recente?.data_coleta ?? null,
      linhas: montarFotoFuncional(paciente.anamnese?.completa?.respostas, alterados),
    };
  }, [paciente, analises, resultados]);

  const temAlgo = foto.linhas.some(
    (linha) => linha.qrmSecoes.length || linha.dirigidos.length || linha.alterados.length,
  );
  return (
    <section className="ficha-secao" aria-labelledby="foto-funcional-titulo">
      <h3 id="foto-funcional-titulo">
        <Layers size={19} aria-hidden /> Foto funcional por sistemas
      </h3>
      <p className="descricao">
        Queixas pontuadas no QRM, questionários dirigidos e marcadores alterados
        {foto.coleta ? ` da coleta de ${formatarData(foto.coleta)}` : ""}, agrupados
        pelos sistemas da matriz funcional. Organiza a leitura; não é diagnóstico.
      </p>
      {!temAlgo ? (
        <p className="form-dica">
          Ainda sem QRM, questionários dirigidos ou marcadores alterados para montar a
          foto. Responda o QRM na anamnese completa ou pelo link público.
        </p>
      ) : (
        <div className="foto-funcional-grade">
          {foto.linhas.map((linha) => (
            <article key={linha.sistemaId} className="foto-funcional-cartao">
              <h4>
                <Activity size={16} aria-hidden /> {linha.titulo}
              </h4>
              <p className="form-dica">{linha.descricao}</p>
              {linha.qrmSecoes.length > 0 ? (
                <p>
                  <ClipboardList size={14} aria-hidden /> QRM: {linha.qrmPontos} pontos (
                  {linha.qrmSecoes
                    .map((s) => `${s.titulo} ${s.pontos}${s.destaque ? " · destaque" : ""}`)
                    .join(", ")}
                  )
                </p>
              ) : (
                <p className="form-dica">QRM: sem queixas pontuadas neste sistema.</p>
              )}
              {linha.dirigidos.map((dirigido) => (
                <p key={dirigido.titulo}>
                  {dirigido.titulo}: {dirigido.resumo}
                </p>
              ))}
              {linha.alterados.length > 0 ? (
                <p>
                  <strong>Alterados:</strong> {linha.alterados.join(", ")}.
                </p>
              ) : (
                <p className="form-dica">Sem marcadores alterados neste sistema.</p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
