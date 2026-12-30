# Redesenho simples — cinco itens, objetivos e histórico (30/12/2026)

Pedido dela, com prints de referência de fluxo simples (design
próprio verde, sem copiar conteúdo): estava difícil de analisar;
queria fontes menores, mais funcional, Suplementação Oral separada
do Plano Alimentar como quinto item, objetivos marcáveis e o fluxo
dentro da paciente.

## Como ficou, clique a clique

1. **Nova Análise → Itens**: cinco cartões compactos — Análise de
   Exame Laboratorial, Plano Alimentar, Suplementação Oral,
   Suplementação Injetável, Peptídeos. Multi-seleção, nenhum
   pré-marcado vindo do Dashboard; vindo da ficha da paciente,
   "Analisar exame" já marca só o exame.
2. **Paciente**: escolhe a paciente e marca os **objetivos** dela
   (20 opções: perda de peso, massa magra, definição, manutenção,
   performance, saúde geral/longevidade, controle glicêmico, saúde
   intestinal, desinflamação, energia, imunidade, saúde hormonal,
   sono, saúde mental/cognitiva, detoxificação, cardiovascular,
   antienvelhecimento, pele, capilar, fertilidade). A anamnese fica
   recolhida em uma linha, sem despejo na tela.
3. **Exame**: um por vez, cobertura visível, conferência item a
   item (como já era). **Salvar exame no histórico** guarda só ele
   e volta para a ficha da paciente, aba Exames e Relatórios.
   Subir outro repete o caminho; cada um entra no histórico.
4. **Histórico da paciente**: tabela compacta com cobertura,
   Abrir/Editar/PDF e caixinha Juntar. Abaixo, **Relatório
   descritivo temporal**: ela escolhe os exames, os **itens para
   gerar** (os cinco) e os **objetivos**; a tela diz o estado da
   anamnese do link (registrada, respondida aguardando revisão ou
   ainda sem). Gerar cria o temporal à parte, só com os itens
   escolhidos; desfazer não apaga nenhum exame do histórico.
5. **Relatório**: cabeçalho com itens e objetivos, título temporal
   quando junta datas, fontes menores na tela e no PDF, tabela sem
   corte. Anamnese entra só correlacionando queixas com marcadores
   alterados, como já era.

## Preservação

- Item antigo `plano` (plano + oral juntos) é expandido na leitura
  para os dois itens novos: análise antiga, rascunho antigo e
  relatório salvo continuam mostrando as duas seções. Nada é
  reescrito no banco.
- Objetivos ficam em `pacientes.anamnese.objetivos_paciente` e
  `objetivos_analises` (jsonb existente, sem SQL novo); no conjunto,
  em `relatorios_conjuntos[].objetivos`. Rascunho guarda objetivos;
  rascunho antigo sem o campo abre igual.
- Regra integrativa primeiro, cobertura um a um, DUM obrigatório e
  PDF limpo intactos.

## Testes

`scripts/testar-redesenho-simples.mjs` (27 testes fictícios) +
fluxo completo e relatório simples atualizados para os cinco itens.
