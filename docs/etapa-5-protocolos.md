# Etapa 5 — Biblioteca de Protocolos e navegação ativo ↔ protocolo

Registro de construção, casamento de dados e testes. Sem push/deploy até
aprovação da proprietária.

## O que foi construído

- `data/protocolos.json`: 205 protocolos oficiais extraídos de
  `Protocolos.docx` por `scripts/extrair-protocolos.py` (reproduzível).
- Biblioteca de Protocolos em `/bibliotecas/protocolos`: busca, filtros
  rotulados por categoria (30) e forma (Cápsula 142, Sachê 59, Shot 2,
  Espuma 1, Gotas 1), contador e cards com objetivo, primeiros ativos
  + "+N ativos" e modo de uso resumido. Acesso pelas abas
  Ativos/Protocolos nas duas bibliotecas e atalho no Dashboard.
- Página do protocolo em `/bibliotecas/protocolos/[id]`: objetivo,
  composição completa com dose e link para a ficha de cada ativo, modo
  de uso, duração quando existe, benefícios, monitoramento e
  contraindicações. Botão Prescrever desativado com aviso honesto
  (prescrição é etapa posterior).
- Navegação pedida pela proprietária: na ficha do ativo, a aba
  Protocolos lista os protocolos que contêm aquele ativo (com a dose
  dele em cada um); clicar abre o protocolo com `?voltar=<ativo-id>` e
  no topo aparece a seta "Voltar para [nome do ativo]", que retorna à
  ficha já na aba Protocolos (`?aba=protocolos`). Sem origem, a seta
  volta para a Biblioteca de Protocolos. No protocolo, clicar num ativo
  abre a ficha dele.

## Casamento composição → ativos

- Documento: 207 blocos; 2 duplicados exatos removidos
  (Pré-Treino Natação, Pré-Treino Sprint) → **205 protocolos**.
- Composição: **872 itens, 872 casados** com ativos da base fundida
  (236) por nome normalizado ou apelido, preferindo o nome exato.
  **Nenhum item ficou sem casamento.**
- 10 doses coladas ao nome foram separadas e registradas em
  `meta.normalizacoes_dose_colada` no JSON (ex.: Vitamina K2 /
  "MK-780mcg" → Vitamina K2 MK-7, 80mcg; Indol- / "3-carbinol200mg" →
  Indol-3-carbinol, 200mg; Leucina:valina:isoleucina / "4:1:11g" →
  11g na proporção 4:1:1).
- 1 casamento ambíguo resolvido e registrado para revisão:
  "Ferro Quelato" (protocolo Resistência e Espessura Capilar) é apelido
  de Ferro bisglicinato e de Ferro quelado; foi ligado a **Ferro
  quelado** pela proximidade literal do nome.
- Duração: só 4 protocolos (desparasitação) têm duração real no
  documento; nos outros 201 o campo estava quebrado ("Duração
  totalCápsula") e a página mostra "Não informada no documento",
  sem inventar prazo.

## Testes

Ver relatório da etapa na conversa: build de produção local, contagens
205/872 conferidas nos dados, rotas novas redirecionando para o login
sem sessão, caso concreto de navegação (N-AcetilCisteína → protocolo →
seta de retorno para a ficha na aba Protocolos) conferido nos links
gerados e grep de segredos limpo.
