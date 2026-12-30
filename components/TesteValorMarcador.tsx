"use client";

import { useMemo, useState } from "react";
import { lerValor, type Marcador } from "@/lib/marcadores";
import { seloDirecao } from "@/lib/quartis";

/**
 * "Testar um valor" na ficha do marcador: barrinha por quartis igual
 * à demonstração da Vitamina D (laboratorial × funcional quando
 * definida; sem funcional, só a referência impressa no relatório,
 * rotulada como tal). Leitura sem diagnóstico, nada é salvo.
 */
export default function TesteValorMarcador({ marcador }: { marcador: Marcador }) {
  const [texto, setTexto] = useState("");
  const valor = useMemo(() => {
    const bruto = texto.trim();
    // "5.000" é milhar; "4.5" é decimal. Vírgula é sempre decimal.
    const limpo = /^\d{1,3}(\.\d{3})+$/.test(bruto) ? bruto.replace(/\./g, "") : bruto;
    const numero = Number(limpo.replace(",", "."));
    return texto.trim() && Number.isFinite(numero) ? numero : null;
  }, [texto]);
  const leitura = valor !== null ? lerValor(marcador, valor) : null;

  if (marcador.tipo_resultado !== "quantitativo") {
    return (
      <section className="ficha-secao" aria-labelledby="teste-valor-titulo">
        <h3 id="teste-valor-titulo">Testar um valor</h3>
        <p>
          Este marcador é qualitativo: o resultado esperado no relatório é{" "}
          <strong>{marcador.referencia_relatorio.esperado ?? marcador.referencia_relatorio.texto}</strong>.
          Não há barrinha numérica para ele.
        </p>
      </section>
    );
  }

  return (
    <section className="ficha-secao" aria-labelledby="teste-valor-titulo">
      <h3 id="teste-valor-titulo">Testar um valor</h3>
      <p className="dose-legenda">
        {marcador.faixa_governante?.estado === "decidida"
          ? "Barrinha laboratorial × funcional, igual à demonstração da Vitamina D. É só um teste de leitura: nada é salvo e não é diagnóstico."
          : marcador.faixa_governante
            ? "A barrinha usa a integrativa provisória governando com rótulo, aguardando sua revisão. É só um teste de leitura: nada é salvo e não é diagnóstico."
            : "A faixa funcional ainda não foi definida para este marcador, então a barrinha usa só a referência impressa no relatório, a confirmar. É só um teste de leitura: nada é salvo e não é diagnóstico."}
      </p>
      <label className="filtro teste-valor-campo">
        <span>Valor em {marcador.unidade_padrao}</span>
        <input
          type="text"
          inputMode="decimal"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder={`Ex.: valor em ${marcador.unidade_padrao}`}
          aria-describedby="teste-valor-leitura"
        />
      </label>
      {seloDirecao(marcador) && (
        <p className="teste-valor-quartil">{seloDirecao(marcador)} — direção é leitura de posição, não faixa funcional.</p>
      )}
      {texto.trim() && valor === null && (
        <p className="teste-valor-erro">Digite um número válido, usando vírgula para decimal (ex.: 4,5).</p>
      )}
      {leitura && (
        <div id="teste-valor-leitura" aria-live="polite">
          <div className="barra-faixas" role="img" aria-label={`${leitura.titulo}. ${leitura.texto}`}>
            {leitura.segmentos.map((segmento, indice) => (
              <span
                key={indice}
                className={`barra-segmento barra-${segmento.classe}`}
                style={{
                  left: `${((segmento.de - leitura.escalaMin) / (leitura.escalaMax - leitura.escalaMin)) * 100}%`,
                  width: `${((segmento.ate - segmento.de) / (leitura.escalaMax - leitura.escalaMin)) * 100}%`,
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
          <p>{leitura.texto}</p>
          {leitura.quartil !== null && (
            <p className="teste-valor-quartil">
              Quartil {leitura.quartil} de 4 — {leitura.rotuloFaixaBase.toLowerCase()}.
            </p>
          )}
          {leitura.textoDirecional && (
            <p className="teste-valor-quartil">{leitura.textoDirecional}</p>
          )}
        </div>
      )}
    </section>
  );
}
