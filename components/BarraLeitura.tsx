"use client";

import { lerValor, type Marcador } from "@/lib/marcadores";
import type { ContextoCicloLeitura } from "@/lib/quartis";

/**
 * Barrinha por quartis de um valor lançado/testado, igual à
 * demonstração da Vitamina D: laboratorial × funcional quando
 * definida; sem funcional, só a referência impressa no relatório,
 * rotulada como tal. Quartil é leitura posicional.
 */
export default function BarraLeitura({
  marcador,
  valor,
  contextoCiclo,
}: {
  marcador: Marcador;
  valor: number;
  contextoCiclo?: ContextoCicloLeitura;
}) {
  const leitura = lerValor(marcador, valor, contextoCiclo);
  if (!leitura) return null;
  const amplitude = leitura.escalaMax - leitura.escalaMin;
  return (
    <div>
      <div
        className="barra-faixas"
        role="img"
        aria-label={`${leitura.titulo}. ${leitura.texto}`}
      >
        {leitura.segmentos.map((segmento, indice) => (
          <span
            key={indice}
            className={`barra-segmento barra-${segmento.classe}`}
            style={{
              left: `${((segmento.de - leitura.escalaMin) / amplitude) * 100}%`,
              width: `${((segmento.ate - segmento.de) / amplitude) * 100}%`,
            }}
            title={segmento.rotulo}
          />
        ))}
        <span className="barra-marcador" style={{ left: `${leitura.posicaoPct}%` }} />
      </div>
      <div className="barra-legenda">
        {[...new Map(leitura.segmentos.map((s) => [s.rotulo, s.classe])).entries()].map(
          ([rotulo, classe]) => (
            <span key={rotulo}>
              <span className={`barra-ponto barra-${classe}`} aria-hidden /> {rotulo}
            </span>
          ),
        )}
      </div>
      <p className="teste-valor-titulo">{leitura.titulo}</p>
      {leitura.quartil !== null && (
        <p className="teste-valor-quartil">
          Quartil {leitura.quartil} de 4 — leitura posicional; {leitura.rotuloFaixaBase.toLowerCase()}.
        </p>
      )}
      {leitura.textoDirecional && (
        <p className="teste-valor-quartil">{leitura.textoDirecional}</p>
      )}
    </div>
  );
}
