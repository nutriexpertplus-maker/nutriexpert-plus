"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, FlaskConical, Salad, Sparkles, Syringe } from "lucide-react";
import { SERVICOS_ANALISE, rotuloServico } from "@/lib/fase-b";

const ICONES_SERVICO: Record<string, typeof FlaskConical> = {
  exame: FlaskConical,
  plano: Salad,
  injetavel: Syringe,
  peptideos: Sparkles,
};

/**
 * Entrada da Nova Análise no Dashboard (Fase B): escolher os serviços
 * e seguir para o fluxo real em /nova-analise (Paciente → Exame →
 * Conferência → Relatório), cruzando exame com anamnese.
 */
export default function NovaAnalise() {
  const [selecionados, setSelecionados] = useState<string[]>([]);
  function alternar(id: string) {
    setSelecionados((atual) =>
      atual.includes(id) ? atual.filter((s) => s !== id) : [...atual, id],
    );
  }
  return (
    <section className="painel" aria-labelledby="nova-analise-titulo">
      <div className="painel-cabecalho">
        <div>
          <h2 id="nova-analise-titulo">Nova Análise / Protocolo</h2>
          <p>
            Selecione o que deseja gerar ou analisar — pode marcar mais de um. A análise cruza o exame com a
            anamnese e a história clínica da pessoa.
          </p>
        </div>
        <ol className="passos" aria-label="Etapas">
          <li className="passo ativo"><span>1</span> Serviços</li>
          <li className="passo"><span>2</span> Paciente</li>
          <li className="passo"><span>3</span> Exame</li>
        </ol>
      </div>
      <div className="servicos">
        {SERVICOS_ANALISE.map((servico) => {
          const Icone = ICONES_SERVICO[servico.id] ?? FlaskConical;
          const ativo = selecionados.includes(servico.id);
          return (
            <button
              key={servico.id}
              type="button"
              className={`servico${ativo ? " selecionado" : ""}`}
              aria-pressed={ativo}
              onClick={() => alternar(servico.id)}
            >
              <Icone size={26} aria-hidden />
              <strong>{servico.titulo}</strong>
              <span>{servico.texto}</span>
              {ativo && (
                <span className="selo">
                  <Check size={14} aria-hidden /> Selecionado
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="aviso aviso-integrativa" role="note">
        <p>
          <strong>Aviso sobre a análise laboratorial:</strong> a leitura é feita com base
          na Saúde Integrativa, utilizando os quartis como ferramenta de leitura
          posicional — e não só as referências laboratoriais tradicionais.
        </p>
      </div>
      <div className="painel-rodape">
        <span>
          {selecionados.length === 0
            ? "Marque ao menos um serviço (pode ser mais de um) para continuar."
            : `Tipo de envio: ${selecionados.map(rotuloServico).join("; ")}`}
        </span>
        {selecionados.length === 0 ? (
          <button type="button" className="botao-primario" disabled>
            Próximo <ArrowRight size={17} aria-hidden />
          </button>
        ) : (
          <Link
            className="botao-primario"
            href={`/nova-analise?servicos=${selecionados.join(",")}`}
          >
            Próximo <ArrowRight size={17} aria-hidden />
          </Link>
        )}
      </div>
    </section>
  );
}
