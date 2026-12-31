# Paciente: cartão limpo e históricos primeiro (30/12/2026, noite)

Ela mostrou o cartão da paciente poluído, com despejo de queixas e
botões quebrados, e pediu: abrir a paciente e ver o histórico de
exames e o histórico de relatórios gerados.

## Como ficou, clique a clique

1. **Pacientes**: cartão compacto — nome, idade/sexo/nascimento,
   selo de anamnese e contadores ("X exame(s) no histórico · Y
   relatório(s) gerado(s)"). Sem texto de queixas. Botões:
   **Abrir paciente** e **Analisar exame**, sem quebra; editar e
   excluir nos ícones.
2. **Abrir paciente**: cabeçalho compacto (nome e dados numa linha)
   com **Analisar exame** e **Gerar relatório** visíveis, e a ficha
   já abre na aba **Históricos** — primeira tela com o **Histórico
   de exames** (marcar um ou vários), o **Gerar relatório**
   (itens e objetivos) e o **Histórico de relatórios gerados**
   (abrir, editar, baixar, deletar), sempre visíveis, mesmo sem
   exame ou relatório ainda.
3. O resto continua em abas: Visão geral, Anamnese, Prontuário,
   Prescrições, Solicitar Exames, Comparativo e Plano alimentar.
   Observações do cadastro aparecem na Visão geral.

Fontes menores no cartão, cabeçalho, abas e históricos. Nenhum dado
mudou: só apresentação e aba inicial (`?aba=` continua respeitado).

## Testes

`scripts/testar-paciente-historicos.mjs` (11 testes) + suíte inteira.
