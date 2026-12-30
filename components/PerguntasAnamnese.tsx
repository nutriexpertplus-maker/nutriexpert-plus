"use client";

import type { PerguntaAnamnese, RespostaAnamnese, SecaoAnamnese } from "@/lib/anamnese";

/**
 * Perguntas de uma seção da anamnese, compartilhadas entre a ficha
 * do paciente (profissional) e a página pública do link (paciente
 * sem login), para os dois lados mostrarem exatamente o mesmo
 * questionário.
 */
export default function PerguntasAnamnese({
  secao,
  respostas,
  aoDefinir,
}: {
  secao: SecaoAnamnese;
  respostas: Record<string, RespostaAnamnese>;
  aoDefinir: (id: string, valor: RespostaAnamnese) => void;
}) {
  function alternarMultipla(pergunta: PerguntaAnamnese, opcao: string) {
    const atual = Array.isArray(respostas[pergunta.id])
      ? (respostas[pergunta.id] as string[])
      : [];
    aoDefinir(
      pergunta.id,
      atual.includes(opcao) ? atual.filter((item) => item !== opcao) : [...atual, opcao],
    );
  }

  function renderPergunta(pergunta: PerguntaAnamnese) {
    const resposta = respostas[pergunta.id];
    if (pergunta.tipo === "texto_longo") {
      return (
        <textarea
          rows={3}
          value={typeof resposta === "string" ? resposta : ""}
          onChange={(e) => aoDefinir(pergunta.id, e.target.value)}
          placeholder={pergunta.dica}
        />
      );
    }
    if (pergunta.tipo === "texto") {
      return (
        <input
          type="text"
          value={typeof resposta === "string" ? resposta : ""}
          onChange={(e) => aoDefinir(pergunta.id, e.target.value)}
          placeholder={pergunta.dica}
        />
      );
    }
    if (pergunta.tipo === "pontuacao_qrm") {
      const valor = typeof resposta === "string" ? resposta : "";
      const rotulos = ["Nunca ou raramente", "Às vezes, leve", "Às vezes, forte", "Frequente, leve", "Frequente, forte"];
      return (
        <span className="anamnese-opcoes" role="radiogroup" aria-label={pergunta.rotulo}>
          {rotulos.map((rotulo, indice) => {
            const ativa = valor === String(indice);
            return (
              <button
                key={rotulo}
                type="button"
                role="radio"
                aria-checked={ativa}
                title={rotulo}
                className={ativa ? "anamnese-chip anamnese-chip-ativo" : "anamnese-chip"}
                onClick={() => aoDefinir(pergunta.id, ativa ? "" : String(indice))}
              >
                {indice} · {rotulo}
              </button>
            );
          })}
        </span>
      );
    }
    if (pergunta.tipo === "escala") {
      const valor = typeof resposta === "string" ? resposta : "";
      return (
        <span className="anamnese-escala">
          <input
            type="range"
            min="0"
            max="10"
            step="1"
            value={valor || "0"}
            onChange={(e) => aoDefinir(pergunta.id, e.target.value)}
            aria-label={pergunta.rotulo}
          />
          <strong>{valor === "" ? "—" : valor}</strong>
        </span>
      );
    }
    const opcoes = pergunta.tipo === "sim_nao" ? ["Sim", "Não"] : pergunta.opcoes ?? [];
    const selecionadas = Array.isArray(resposta) ? resposta : resposta ? [resposta] : [];
    return (
      <span className="anamnese-opcoes">
        {opcoes.map((opcao) => {
          const ativa = selecionadas.includes(opcao);
          return (
            <button
              key={opcao}
              type="button"
              className={ativa ? "anamnese-chip anamnese-chip-ativo" : "anamnese-chip"}
              aria-pressed={ativa}
              onClick={() =>
                pergunta.tipo === "multipla_escolha"
                  ? alternarMultipla(pergunta, opcao)
                  : aoDefinir(pergunta.id, ativa ? "" : opcao)
              }
            >
              {opcao}
            </button>
          );
        })}
      </span>
    );
  }

  return (
    <div className="form-grade">
      {secao.perguntas.map((pergunta) => (
        <label key={pergunta.id} className="filtro form-largo">
          <span>{pergunta.rotulo}</span>
          {renderPergunta(pergunta)}
        </label>
      ))}
    </div>
  );
}
