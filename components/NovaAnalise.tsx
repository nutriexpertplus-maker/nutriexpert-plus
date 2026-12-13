"use client";

import { useState } from "react";
import { FlaskConical, Pill, Salad, Syringe, Sparkles } from "lucide-react";

const SERVICOS = [
  { id: "exame", titulo: "Análise de Exame Laboratorial", texto: "Envie um exame para leitura com olhar funcional.", Icone: FlaskConical },
  { id: "plano", titulo: "Plano Alimentar + Suplementação Oral", texto: "Plano alimentar com suplementação oral.", Icone: Salad },
  { id: "injetavel", titulo: "Suplementação Injetável", texto: "Protocolos injetáveis organizados por paciente.", Icone: Syringe },
  { id: "peptideos", titulo: "Peptídeos", texto: "Protocolos com peptídeos e monitoramento.", Icone: Sparkles },
];

/**
 * Apresentação do fluxo Nova Análise / Protocolo em 3 passos (Versão 1).
 * A análise funcional entra em etapa posterior; aqui nada é gerado nem salvo.
 */
export default function NovaAnalise() {
  const [selecionados, setSelecionados] = useState<string[]>([]);
  function alternar(id: string) {
    setSelecionados((atual) => atual.includes(id) ? atual.filter((s) => s !== id) : [...atual, id]);
  }
  return (
    <section className="painel" aria-labelledby="nova-analise-titulo">
      <div className="painel-cabecalho">
        <div>
          <h2 id="nova-analise-titulo">Nova Análise / Protocolo</h2>
          <p>Envie um exame ou solicite um plano alimentar / suplementação.</p>
        </div>
        <ol className="passos" aria-label="Etapas">
          <li className="passo ativo"><span>1</span> Serviços</li>
          <li className="passo"><span>2</span> Paciente</li>
          <li className="passo"><span>3</span> Exame</li>
        </ol>
      </div>
      <div className="servicos">
        {SERVICOS.map(({ id, titulo, texto, Icone }) => {
          const ativo = selecionados.includes(id);
          return (
            <button key={id} type="button" className={`servico${ativo ? " selecionado" : ""}`} aria-pressed={ativo} onClick={() => alternar(id)}>
              <Icone size={26} aria-hidden />
              <strong>{titulo}</strong>
              <span>{texto}</span>
            </button>
          );
        })}
      </div>
      <div className="painel-rodape">
        <span>{selecionados.length === 0 ? "Selecione ao menos um serviço para continuar." : `${selecionados.length} serviço(s) selecionado(s).`}</span>
        <button type="button" className="botao-primario" disabled>
          <Pill size={17} aria-hidden /> Continuar — módulo em construção
        </button>
      </div>
      <p className="nota-honesta">Esta é a apresentação do fluxo. A análise de verdade, com paciente e exame, entra em uma próxima etapa — nada é gerado ou salvo aqui ainda.</p>
    </section>
  );
}
