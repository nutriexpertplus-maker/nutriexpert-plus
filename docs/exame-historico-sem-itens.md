# Exame no histórico sem escolher itens (30/12/2026)

Pedido dela: na análise individual que fica no histórico, analisar
apenas o exame em si, sem escolher itens de relatório. Só ao gerar
o relatório — juntando vários ou até um só — escolher os itens.

## Como ficou

1. **Dashboard / Analisar exame**: entrada simples, sem cartões de
   itens. Etapas: Paciente → Exame → Conferência.
2. **Paciente**: só escolher a paciente (anamnese recolhida).
   Objetivos saíram daqui: pesavam sem decidir nada nesta etapa.
3. **Exame + Conferência**: um por vez, cobertura visível, DUM
   obrigatório. **Salvar exame no histórico** guarda só o exame
   (`servicos: ["exame"]`), sem objetivos, e volta à ficha.
4. **Histórico da paciente → Gerar relatório**: marcar um ou vários
   exames; aí sim escolher os cinco itens e os objetivos. Um só
   gera relatório; vários geram o descritivo temporal. Anamnese só
   correlacionando queixas, como já era.

## Preservação

- Análises antigas com itens marcados continuam abrindo/editando
  com suas seções; nada é reescrito no banco.
- Rascunho antigo de 4 etapas (Itens/Paciente/Exame/Conferência)
  retoma mapeado para as 3 novas, sem perder coletas/decisões;
  itens/objetivos já marcados ficam guardados no rascunho, mas não
  são aplicados ao exame salvo. Rascunho novo leva a marca
  `fluxo: "exame_historico"`.
- Integrativa primeiro, cobertura um a um e PDF limpo intactos.

## Testes

`scripts/testar-exame-historico-sem-itens.mjs` (8) + suíte inteira.
