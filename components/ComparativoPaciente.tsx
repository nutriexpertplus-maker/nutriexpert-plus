"use client";

import { useMemo } from "react";
import { AlertTriangle } from "lucide-react";
import {
  formatarData,
  formatarNumero,
  type Analise,
  type Paciente,
  type ResultadoAnalise,
} from "@/lib/fase-b";
import {
  montarComparativoCompleto,
  ROTULO_LEITURA,
  type LinhaComparativoCompleta,
  type PontoComparativo,
} from "@/lib/comparativo";
import { ROTULO_DIRECAO } from "@/lib/quartis";

type Props = {
  paciente: Paciente;
  analises: Analise[];
  resultados: ResultadoAnalise[];
};

/** Mini-gráfico evolutivo próprio (SVG), verde NutriExpert. */
function MiniGrafico({ pontos, nome }: { pontos: PontoComparativo[]; nome: string }) {
  const numericos = pontos.filter((p) => p.valor !== null);
  if (numericos.length < 2) return null;
  const valores = numericos.map((p) => p.valor as number);
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const amplitude = max - min || Math.abs(max) * 0.1 || 1;
  const largura = 120;
  const altura = 36;
  const margem = 5;
  const coords = numericos.map((p, i) => {
    const x =
      numericos.length === 1
        ? largura / 2
        : margem + (i / (numericos.length - 1)) * (largura - margem * 2);
    const y =
      altura - margem - (((p.valor as number) - min) / amplitude) * (altura - margem * 2);
    return { x, y, ponto: p };
  });
  const linha = coords.map((c) => `${c.x},${c.y}`).join(" ");
  return (
    <svg
      className="comparativo-grafico"
      viewBox={`0 0 ${largura} ${altura}`}
      role="img"
      aria-label={`Evolução de ${nome}: ${numericos
        .map((p) => `${formatarData(p.data)} ${formatarNumero(p.valor as number)}`)
        .join("; ")}`}
    >
      <polyline points={linha} fill="none" stroke="var(--verde)" strokeWidth="2" />
      {coords.map((c) => (
        <circle key={c.ponto.analiseId} cx={c.x} cy={c.y} r="3" fill="var(--verde-escuro)" />
      ))}
    </svg>
  );
}

function seloLeitura(linha: LinhaComparativoCompleta) {
  const variacao = linha.variacaoTotal;
  if (!variacao) return null;
  const classe =
    variacao.leitura === "melhorou"
      ? "selo"
      : variacao.leitura === "piorou"
        ? "selo selo-incompleta"
        : "selo selo-neutro";
  return <span className={classe}>{ROTULO_LEITURA[variacao.leitura]}</span>;
}

/**
 * Comparativo de verdade entre coletas (Fase 1 aprovada em
 * 23/12/2026): tabela por sistema, variação traduzida pela direção
 * desejável, quartil em cada data, mini-gráfico, razões evoluindo,
 * fase do ciclo nos hormônios e alertas de comparabilidade.
 * Leitura de tendência para avaliação dela — nunca diagnóstico.
 */
export default function ComparativoPaciente(props: Props) {
  const comparativo = useMemo(
    () =>
      montarComparativoCompleto({
        paciente: props.paciente,
        analises: props.analises,
        resultados: props.resultados,
      }),
    [props.paciente, props.analises, props.resultados],
  );
  const totalLinhas = comparativo.grupos.reduce((soma, g) => soma + g.linhas.length, 0);
  // Só coletas que têm algum marcador comparável viram coluna.
  const coletasVisiveis = comparativo.coletas.filter((coleta) =>
    comparativo.grupos.some((g) =>
      g.linhas.some((l) => l.pontos.some((p) => p.analiseId === coleta.analiseId)),
    ),
  );

  return (
    <section className="ficha-secao" aria-labelledby="comparativo-titulo">
      <h3 id="comparativo-titulo">Comparativo de exames entre coletas</h3>
      <p className="descricao">
        Comparação de verdade entre as datas: variação absoluta e percentual traduzida
        pela direção desejável de cada marcador (melhorou, piorou ou estável), quartil em
        cada coleta e alertas quando a comparação pede cautela. É leitura de tendência
        para sua avaliação — sem diagnóstico automático e sem faixa inventada.
      </p>

      {totalLinhas === 0 ? (
        <p>
          Ainda não há marcador repetido em duas coletas. Lance uma nova análise com os
          mesmos marcadores e a comparação aparece aqui.
        </p>
      ) : (
        <>
          {comparativo.alertasPrioritarios.length > 0 && (
            <div className="aviso aviso-atencao comparativo-alertas" role="alert">
              <p>
                <AlertTriangle size={16} aria-hidden />{" "}
                <strong>Alertas prioritários</strong> — {comparativo.criterioAlertas}
              </p>
              <ul>
                {comparativo.alertasPrioritarios.map((alerta) => (
                  <li key={alerta.marcadorId}>{alerta.texto}</li>
                ))}
              </ul>
            </div>
          )}

          {comparativo.grupos.map((grupo) => (
            <div key={grupo.grupo} className="comparativo-grupo">
              <h4>{grupo.grupo}</h4>
              <div className="paciente-tabela-wrap">
                <table className="paciente-tabela comparativo-tabela">
                  <thead>
                    <tr>
                      <th>Marcador</th>
                      {coletasVisiveis.map((coleta) => (
                        <th key={coleta.analiseId}>
                          {formatarData(coleta.data)}
                          {coleta.laboratorio ? (
                            <span className="composicao-nota"> · {coleta.laboratorio}</span>
                          ) : null}
                          {coleta.rotuloCiclo ? (
                            <span className="composicao-nota comparativo-ciclo">
                              {coleta.rotuloCiclo}
                            </span>
                          ) : null}
                        </th>
                      ))}
                      <th>Evolução</th>
                      <th>Primeira → última</th>
                    </tr>
                  </thead>
                  <tbody>
                    {grupo.linhas.map((linha) => (
                      <tr key={linha.marcadorId}>
                        <td>
                          <strong>{linha.nome}</strong>
                          {linha.unidade ? (
                            <span className="composicao-nota"> ({linha.unidade})</span>
                          ) : null}
                          <span className="composicao-nota comparativo-referencia">
                            {linha.referenciaTexto}
                            {linha.direcao && linha.direcao !== "nao_usar"
                              ? ` · direção: ${ROTULO_DIRECAO[linha.direcao]} (sugestão, revisar)`
                              : ""}
                          </span>
                          {linha.alertas.map((alerta) => (
                            <span key={alerta} className="comparativo-alerta-linha">
                              <AlertTriangle size={13} aria-hidden /> {alerta}
                            </span>
                          ))}
                        </td>
                        {coletasVisiveis.map((coleta) => {
                          const ponto = linha.pontos.find(
                            (p) => p.analiseId === coleta.analiseId,
                          );
                          return (
                            <td key={coleta.analiseId}>
                              {ponto ? (
                                <>
                                  {ponto.valor !== null
                                    ? formatarNumero(ponto.valor)
                                    : (ponto.valorTexto ?? "—")}
                                  {ponto.posicao ? (
                                    <span className="composicao-nota comparativo-posicao">
                                      {ponto.posicao}
                                    </span>
                                  ) : null}
                                  {linha.hormonioFeminino && coleta.rotuloCiclo ? (
                                    <span className="composicao-nota comparativo-posicao">
                                      {coleta.rotuloCiclo}
                                    </span>
                                  ) : null}
                                </>
                              ) : (
                                "—"
                              )}
                            </td>
                          );
                        })}
                        <td>
                          <MiniGrafico pontos={linha.pontos} nome={linha.nome} />
                        </td>
                        <td>
                          {seloLeitura(linha)}
                          {linha.variacaoTotal ? (
                            <span className="comparativo-variacao">
                              {linha.variacaoTotal.texto}
                            </span>
                          ) : (
                            <span className="composicao-nota">
                              Sem dois valores numéricos para variar.
                            </span>
                          )}
                          {linha.variacoes.length > 1 && (
                            <details className="comparativo-vizinhas">
                              <summary>Coleta a coleta</summary>
                              <ul>
                                {linha.variacoes.map((variacao) => (
                                  <li key={`${variacao.deAnaliseId}-${variacao.paraAnaliseId}`}>
                                    {formatarData(variacao.deData)} →{" "}
                                    {formatarData(variacao.paraData)}: {variacao.texto}
                                  </li>
                                ))}
                              </ul>
                            </details>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          {comparativo.razoes.length > 0 && (
            <div className="comparativo-grupo">
              <h4>Razões calculadas evoluindo por data</h4>
              <p className="descricao">
                Calculadas só nas coletas com os dois marcadores lançados, com os valores
                de origem. Meta a definir por você, com fonte — nenhuma meta é inventada,
                então a razão varia sem selo de melhorou/piorou.
              </p>
              <div className="paciente-tabela-wrap">
                <table className="paciente-tabela comparativo-tabela">
                  <thead>
                    <tr>
                      <th>Razão</th>
                      {coletasVisiveis.map((coleta) => (
                        <th key={coleta.analiseId}>{formatarData(coleta.data)}</th>
                      ))}
                      <th>Primeira → última</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comparativo.razoes.map((razao) => (
                      <tr key={razao.id}>
                        <td>
                          <strong>{razao.nome}</strong>
                          <span className="composicao-nota comparativo-referencia">
                            {razao.leitura}
                          </span>
                        </td>
                        {coletasVisiveis.map((coleta) => {
                          const ponto = razao.pontos.find(
                            (p) => p.analiseId === coleta.analiseId,
                          );
                          return (
                            <td key={coleta.analiseId}>
                              {ponto ? (
                                <>
                                  {formatarNumero(ponto.valor)}
                                  <span className="composicao-nota comparativo-posicao">
                                    {ponto.textoOrigem}
                                  </span>
                                </>
                              ) : (
                                "—"
                              )}
                            </td>
                          );
                        })}
                        <td>
                          {razao.variacaoTotal
                            ? `${razao.variacaoTotal.absoluta > 0 ? "+" : ""}${formatarNumero(razao.variacaoTotal.absoluta)}${
                                razao.variacaoTotal.percentual !== null
                                  ? ` (${razao.variacaoTotal.percentual > 0 ? "+" : ""}${formatarNumero(razao.variacaoTotal.percentual)}%)`
                                  : ""
                              }`
                            : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
