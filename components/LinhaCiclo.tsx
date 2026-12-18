"use client";

import {
  FASES_CICLO,
  calcularCiclo,
  resumoContextoCiclo,
  type ContextoCicloAnalise,
} from "@/lib/ciclo";

/**
 * Visual próprio e simples do ciclo (linha de fases com marcador do
 * dia da coleta), nas cores do NutriExpert. A ilustração enviada pela
 * proprietária é a referência das fases — ela não é copiada como
 * arquivo do app; aqui só as faixas de dias e o marcador.
 */
export default function LinhaCiclo({
  contexto,
}: {
  contexto: ContextoCicloAnalise | null;
}) {
  if (!contexto) return null;
  const resumo = resumoContextoCiclo(contexto);
  const calculo =
    contexto.situacao === "dum" && contexto.dum && contexto.data_coleta
      ? calcularCiclo(contexto.dum, contexto.data_coleta)
      : null;

  return (
    <div className="ciclo-visual" role="img" aria-label={resumo ?? "Contexto do ciclo"}>
      {resumo && <p className="ciclo-resumo">{resumo}</p>}
      {contexto.situacao === "dum" && contexto.dia_ciclo !== null && (
        <>
          <div className="ciclo-linha" aria-hidden>
            {FASES_CICLO.map((fase) => (
              <span
                key={fase.id}
                className={`ciclo-fase ciclo-fase-${fase.id}${
                  contexto.fase === fase.id ? " ativa" : ""
                }`}
                style={{ flexGrow: fase.fim - fase.inicio + 1 }}
              >
                <strong>{fase.rotulo}</strong>
                <small>{fase.dias}</small>
              </span>
            ))}
            <span
              className="ciclo-marcador"
              style={{
                left: `${Math.min(100, Math.max(0, ((contexto.dia_ciclo - 0.5) / 28) * 100))}%`,
              }}
              title={`Coleta no dia ${contexto.dia_ciclo} do ciclo`}
            />
          </div>
          <p className="ciclo-legenda">
            Marcador = dia da coleta (dia {contexto.dia_ciclo}) sobre o ciclo médio de 28
            dias de referência.
          </p>
          {calculo?.aviso && (
            <div className="aviso aviso-atencao" role="note">
              <p>{calculo.aviso}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
