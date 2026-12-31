# Relatório no modelo limpo, prescrição do banco e iodo em solução (30/12/2026, noite)

Correções da proprietária depois de testar o temporal com exames
reais (estrutura apenas registrada; nenhum valor pessoal aqui):

## O que estava errado

1. O PDF saía pela impressão do navegador, com data, título, URL e
   página em cabeçalho/rodapé — nada do modelo limpo do caderno.
2. O resumo clínico citava valor de coleta antiga como se fosse o
   atual; o exame mais recente não pesava na leitura.
3. Ao voltar, o relatório grande parecia pequeno: o documento só
   aparecia na impressão e nada se salvava sem tocar em Salvar.
4. A conduta era genérica ("reduzir em direção à faixa e
   reavaliar"), sem prescrição de verdade.
5. A anamnese continuava aparecendo; ela quer só as queixas
   correlacionadas com os resultados alterados.

## Como ficou

- **PDF gerado pelo sistema** (`lib/pdf-relatorio.ts`): A4 limpo,
  marca, título, paciente, período, seções numeradas, tabela
  evolutiva (máx. 4 datas por parte, faixa repetida) e assinatura.
  Sem URL, sem data de impressão, sem página, sem itens/objetivos
  no cabeçalho. Baixar não passa mais pela impressão do navegador.
- **Resumo pesando o último exame:** ponto de atenção principal é
  o marcador alterado na coleta mais recente selecionada, com
  valor, faixa e data; tendência do histórico entra como contexto.
  Marcador alterado só em coleta antiga aparece datado como
  histórico, nunca como resultado atual, e não gera prescrição
  atual. Datas em dd/mm/aaaa e ISO ordenam igual; duplicado na
  mesma coleta vale o lançamento mais recente.
- **Persistência:** relatório gerado com resultados se salva
  sozinho no Supabase dela e o documento inteiro fica visível na
  tela ao voltar, preservando edições manuais e versão salva.
- **Conduta específica:** cada ponto traz valor/data do exame mais
  recente, interpretação cadastrada e suportes do banco com dose.
  Frase genérica removida também de relatório antigo ao abrir.
- **Prescrição no formato do relatório modelo dela:** agrupada por
  sistema/grupo do marcador alterado, ativo + dose + posologia
  vindos da ficha/protocolo do banco de ativos, editável antes de
  entregar. Nada inventado; sem marcador alterado no exame mais
  recente, nenhuma proposta nasce de exame antigo.
- **Anamnese fora:** só correlação queixas × marcadores alterados.

## Histórico de relatórios gerados

Cada relatório gerado fica no histórico da paciente (aba Exames e
Relatórios), mostrando exames analisados, itens e metas/objetivos
que entraram. Gerar outro com outros exames/metas/itens acrescenta
um novo, sem apagar os anteriores. Cada um pode ser aberto,
editado, baixado em PDF e deletado com confirmação na tela;
deletar remove só aquele relatório (seleção e texto salvo), nunca
os exames do histórico.

## Iodo em solução no banco

Nova apresentação ligada à substância Iodo existente, sem
substituir a cápsula: Iodeto de Potássio 10% + Iodo Ressublimado
5% em Água Bidestilada qsp 30 ml; 2 gotas em copo com no mínimo
300 ml de água, 1x/dia, uso diário e contínuo — fórmula e
posologia ditadas pela proprietária. Ficha registra cautela: é
apresentação concentrada, muito acima da dose nutricional e do
limite superior usual; só entra quando ela escolher esta
apresentação, com acompanhamento tireoidiano. Na prescrição
gerada ela aparece como apresentação disponível ao lado do iodo,
para escolha dela, nunca trocando a cápsula sozinha.

## Plano alimentar: o que falta para montar o nosso

Já existe: base IBGE POF (1.121 alimentos/1.971 itens), anamnese
alimentar com usuais/adições viáveis, montagem por refeição na
ordem normal, substituições por subgrupo com porção equivalente
excluindo aversões/alergias, somas com cobertura declarada, lista
de compras e modo eliminação/reintrodução. Falta, nesta ordem:

1. Revisão dela dos subgrupos de substituição e das porções
   iniciais (folhosos/frutas), grupo a grupo.
2. Medidas caseiras para a maioria dos 1.971 itens (hoje 59
   agregadas ligadas a parte da base).
3. Preços reais/orçamento por alimento — hoje só o teto declarado
   na anamnese; preço nunca é inventado.
4. Metas de energia/macros/DRI, que só entram por decisão dela
   com fonte (TMB é só cálculo candidato rotulado).
5. Teste logado dela montando um plano real e vendo no relatório.

## Testes

`scripts/testar-relatorio-notebooklm.mjs` (fictício):
último exame pesando com data, duplicado, histórico datado, sem
conduta genérica, sem anamnese, prescrição com dose do banco,
iodo solução ligado/cautela/cápsula preservada, PDF válido sem
URL, salvamento automático e documento visível. Suíte existente,
`tsc --noEmit` e build aprovados. Local, sem push/deploy.
