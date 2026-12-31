# Gerador de plano alimentar simples (30/12/2026)

Pedido da Lucimar: "o sistema não é inteligente? Não consegue
montar um plano alimentar simples com o que temos hoje e depois a
gente personaliza?" Sim — agora monta.

## Como gera

Regras sobre a base IBGE POF 2008-2009 (`data/alimentos.json`),
em `gerarPlanoSimples` (`lib/plano-alimentar.ts`), servido pela API
autenticada `POST /api/alimentos`:

- **Alimentos usuais primeiro**: o que está em "alimentos
  frequentes" da anamnese alimentar entra marcado como usual;
  "o que conseguiria adicionar" entra como adição viável; gostos
  pesam na escolha. Sem usual para a vaga, entra candidato simples
  da base (arroz, feijão, ovo, frango, fruta, folhoso, azeite...).
- **Refeições na ordem normal**: café da manhã, lanche da manhã,
  almoço, lanche da tarde, jantar; ceia só com ganho de massa ou
  ceia usual declarada.
- **Objetivos, queixas e marcadores alterados** do exame mais
  recente ajustam escolhas e porções: controle glicêmico puxa
  integral/leguminosa e fruta inteira; perda de peso enxuta o
  carboidrato; ganho de massa/performance aumenta proteína e
  carboidrato; saúde intestinal puxa fibra; cardiovascular puxa
  peixe/azeite/aveia; ferro em atenção acompanha fruta cítrica.
  As notas do porquê ficam registradas no plano (`geracao.notas`)
  e aparecem na aba.
- **Fora sempre**: aversões, alergias/intolerâncias, suspeitos em
  retirada no modo eliminação/reintrodução, e ultraprocessados
  óbvios (refrigerante, embutidos, fritura...).
- **Substituições por subgrupo** já calculadas por item (3 por
  item, porção equivalente), somas com cobertura declarada
  (ausente na tabela não é zero) e lista de compras dia/semana
  **sem preço inventado**.
- **Sem meta inventada**: o plano nasce sem meta fechada; o campo
  "Meta do plano — só se você definir" (energia/proteína/
  carboidrato/observação) é dela e entra no relatório quando
  preenchido.

## Onde entra

- **Aba Plano alimentar da paciente**: botão "Gerar plano
  simples". Se já há refeições montadas, pede confirmação em dois
  toques antes de substituir (anamnese, modo e meta ficam).
  Depois é personalizar item a item e salvar, como antes.
- **Relatório**: se "Plano Alimentar" foi escolhido ao gerar o
  relatório e ainda não há plano montado, o sistema gera o plano
  simples sozinho, salva na paciente e preenche a seção — sem
  sobrescrever texto editado à mão. Personalizar depois na aba
  ou no texto do relatório.

Salvo no mesmo `pacientes.anamnese.plano_alimentar` (jsonb
existente, sem SQL novo); plano antigo abre igual, com meta vazia.

## Testes

`scripts/testar-plano-simples-gerador.mjs` (fictício + base):
ordem das refeições, aversão/alergia fora, usual marcado,
glicêmico puxando integral, substituições por item, somas com
cobertura, compras sem preço, texto sem meta fechada, meta dela
entrando, eliminação fora do gerado, ceia no ganho de massa.
Suíte inteira, `tsc --noEmit` e build conferidos na entrega.

## Pendências honestas

- Teste logado dela: gerar na aba, personalizar, salvar; gerar
  relatório com Plano Alimentar sem plano prévio e conferir.
- Porções iniciais por vaga são ponto de partida para ela
  ajustar; revisão de subgrupos/medidas caseiras segue pendente.
