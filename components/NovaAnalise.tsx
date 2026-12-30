"use client";

import Link from "next/link";
import { ArrowRight, FlaskConical } from "lucide-react";

/**
 * Entrada no Dashboard: analisar um exame por vez. Aqui não se
 * escolhem itens de relatório — o exame entra no histórico da
 * paciente e os itens (exame, plano, oral, injetável, peptídeos) e
 * objetivos são escolhidos ao gerar o relatório, com um exame só
 * ou vários juntos, na ficha da paciente.
 */
export default function NovaAnalise() {
  return (
    <section className="painel fluxo-simples" aria-labelledby="nova-analise-titulo">
      <div className="painel-cabecalho">
        <div>
          <h2 id="nova-analise-titulo">Analisar exame</h2>
          <p>
            Um exame por vez, só o exame: ele entra no histórico da
            paciente. Depois você gera o relatório — de um exame só ou
            de vários juntos — escolhendo os itens nessa hora.
          </p>
        </div>
        <ol className="passos" aria-label="Etapas">
          <li className="passo ativo"><span>1</span> Paciente</li>
          <li className="passo"><span>2</span> Exame</li>
          <li className="passo"><span>3</span> Conferência</li>
        </ol>
      </div>
      <p className="form-dica">Leitura integrativa primeiro; sem ela, a melhor referência normal dos livros.</p>
      <div className="painel-rodape">
        <span><FlaskConical size={16} aria-hidden /> Sem escolher itens agora: isso é só na geração do relatório.</span>
        <Link className="botao-primario" href="/nova-analise">
          Analisar exame <ArrowRight size={17} aria-hidden />
        </Link>
      </div>
    </section>
  );
}
