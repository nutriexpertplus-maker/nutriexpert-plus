# Fluxo completo de análise de exames — auditoria e teste ponta a ponta

Auditoria de 30/12/2026, com dados fictícios e sem tocar em dados
reais. Fluxo conferido: **Serviços (4 opções, Nova Análise sempre
começa neles) → Paciente → anexar vários exames → conferência item
a item → relatório limpo → editar por abas → baixar PDF sem
referências/avisos técnicos → reabrir em Pacientes (Abrir
relatório)**.

## Como foi testado

Novo teste `scripts/testar-fluxo-analise-completo.mjs` (47
verificações), só lógica pura em Node, sem rede e sem Supabase:
paciente fictícia, 3 arquivos de exame fictícios (2 datas, um deles
no mesmo dia com ferritina divergente), conferência com pendência,
conflito e correção, agrupamento por data, geração do relatório
(exame + plano alimentar montado), edição por abas, filtro do PDF
e reabertura pelo relatório mais recente. O que é tela (clique,
impressão, salvamento no Supabase) entra só como conferência de
presença no código dos componentes — **não substitui o seu teste
na tela com exame de verdade**.

Resultado: **47/47 no teste novo; 259/259 somando todos os
`scripts/testar-*.mjs`; `tsc --noEmit` limpo.** Build de produção
não foi rodado nesta auditoria.

## O que já funciona (provado no teste)

- Os 4 serviços existem, a Nova Análise sempre abre na etapa
  Serviços e cada serviço marcado gera **só** as suas seções
  (exame → alertas, análise integrada, pontos para conduta,
  reavaliação; plano → suplementação oral + plano alimentar;
  injetável → injetáveis; peptídeos → peptídeos). Análise antiga
  sem serviço marcado mantém todas as seções, para nenhum texto
  salvo sumir.
- Vários anexos de datas diferentes viram uma análise por data;
  dois arquivos do mesmo dia se juntam, marcador repetido igual
  não duplica e marcador repetido **divergente vira conflito
  visível que bloqueia** até você corrigir.
- Item de anexo aguardando decisão bloqueia, nomeando a coleta e
  os itens; mulher sem DUM/menopausa também bloqueia nomeando o
  ciclo. Rascunho no meio da conferência restaura serviços,
  paciente e pendências.
- Relatório limpo: nenhum termo proibido (fonte, provisória,
  pendente, conferência, a confirmar, quartil, critério) nas
  seções dos serviços marcados nem na tabela; a faixa de **todos
  os 900 marcadores** do banco foi conferida sem termo proibido.
- Editar nas abas aparece no PDF; seção de serviço não marcado
  não vaza nem se tiver texto; regenerar preserva a sua edição;
  valor corrigido na aba Marcadores reflete na tabela.
- Em Pacientes, **Abrir relatório** aponta para a coleta mais
  recente da paciente (empate de data: a gerada por último), e um
  relatório antigo não ganha coleta futura sozinho.

## Defeitos achados pelo teste e corrigidos (só lógica pura)

1. **PDF vazava "critério" e "fonte" pelo plano alimentar.** O
   filtro só barrava `critério:` e `fonte:` (com dois-pontos), e o
   texto gerado do plano dizia "critério ao lado" e "com fonte,
   registrada à parte" — as duas linhas saíam no PDF. Correção:
   filtro agora barra `fonte` e `critério` nus e as variantes sem
   acento (provisoria, conferencia, criterio, pendencia), e o
   texto do plano já nasce limpo ("em porção equivalente",
   "registrada à parte").
2. **Serviço desconhecido liberava todas as seções.** Se a
   análise tivesse um serviço que o sistema não conhece, o
   relatório mostrava tudo, como se fosse análise antiga.
   Correção: sem serviço nenhum (antiga) mantém tudo; com serviço
   marcado desconhecido, nenhuma seção é liberada.
3. **Editar marcador com "1.234,56" virava texto.** Na aba
   Marcadores, valor com milhar e decimal era guardado como texto
   qualitativo, fora da leitura numérica. Correção: aceita
   `1.234,56` como 1234,56, igual ao lançamento.
4. **Resultado de marcador fora do banco sumia da tabela.** Se um
   marcador confirmado saísse do banco, o número desaparecia do
   relatório em silêncio (o resumo ainda contava o marcador).
   Correção: entra na tabela em "Outros", com o id e sem faixa,
   visível para você decidir.

## Pendências honestas restantes — para você decidir

Nada abaixo foi corrigido: é tela/componente ou decisão sua.

### PDF e edição

1. **Referência e classificação editadas na aba Marcadores não
   aparecem no PDF.** Elas salvam e voltam para a tela de edição,
   mas a tabela do relatório usa a faixa do banco e não mostra a
   classificação. Valor e unidade editados, sim, refletem.
   Decidir: mostrar referência/classificação suas na tabela, ou
   tirar os campos da edição para não prometer o que não sai.
2. **Aviso/erro da tela do relatório pode sair impresso.** As
   caixas de aviso e erro de `RelatorioAnalise` não têm a marca
   de "não imprimir"; se um aviso estiver na tela (ex.: "salvo")
   e você baixar o PDF pelo botão do topo, ele pode ir junto.
3. **Dois botões "Baixar PDF" se comportam diferente.** O do topo
   imprime na hora, sem salvar edições de seção pendentes e sem
   registrar versão/emissão; o de dentro da edição salva,
   registra a emissão e sobe a versão **antes** de imprimir —
   cancelar a janela de impressão já conta como emissão. Edição
   de seção também não salva sozinha: sair sem tocar em Salvar
   perde o texto editado (o rascunho automático é só da Nova
   Análise).
4. **Linha sua com palavra proibida some inteira do PDF, sem
   aviso.** Agora que o filtro barra `fonte` e `critério` nus,
   uma frase sua como "fonte de proteína" ou "critério clínico"
   numa seção editada não sai no PDF, embora continue no editor.
   Decidir se prefere aviso na tela em vez de remoção silenciosa.
5. **O plano alimentar ainda cita a base no PDF**: a linha "Soma
   do dia (base IBGE POF 2008-2009, por 100 g)" é uma referência
   dentro do documento limpo, e cada item leva o rótulo
   `[alimento usual]`/`[adição viável gradual — sugestão]`.
   Decidir se ficam (transparência) ou saem (documento limpo).
6. **Alertas do comparativo não entram no relatório**: laboratório
   ou unidade diferentes entre coletas, salto grande, ausência em
   coleta do período e fase do ciclo diferente só aparecem na tela
   do comparativo, não no PDF. E os alertas do resumo cortam em
   10 e as sugestões em 12, sem dizer "e mais X".
7. **Unidade diferente da faixa não é convertida na leitura.** A
   tabela compara o número cru com a faixa; se o laudo vier em
   outra unidade (e o leitor não converter), a cor/leitura pode
   sair errada sem aviso no PDF. Conversão automática é decisão
   clínica, marcador a marcador.
8. Idade no cabeçalho é a de **hoje**, não a da data da coleta —
   relatório antigo reaberto mostra idade atual. Os serviços
   escolhidos não aparecem no PDF (documento limpo), e queixas/
   medicamentos da anamnese entram no texto da análise integrada.

### Fluxo e serviços

9. **Só plano, só injetável ou só peptídeos ainda exige exame.**
   O fluxo sempre pede anexo/lançamento e conferência; não há
   caminho para gerar só o plano/protocolo sem resultado de
   exame. Decidir se esse caminho deve existir.
10. **Serviços não dá para trocar depois de gerar.** Se marcou só
    exame e depois quer o plano no mesmo relatório, hoje é uma
    Nova Análise. Decidir se precisa de "trocar serviços" no
    relatório salvo.
11. **Coleta sem data é permitida** (com aviso): vira análise sem
    data, não se junta nem conflita com outra sem data, e entra
    na comparação pela data de criação. Decidir se data deve ser
    obrigatória.
12. **"Abrir relatório" nem sempre é o último gerado.** No cartão
    de Pacientes ele abre a **coleta mais recente**; se você gerar
    hoje um exame antigo, o cartão continua abrindo a coleta nova
    de antes. Na ficha da paciente, o botão do topo abre a
    **última análise criada** — os dois critérios podem apontar
    para relatórios diferentes. Status rascunho/concluído não
    pesa na escolha. Decidir o critério único.
13. Duas análises separadas no mesmo dia: o relatório da primeira
    não inclui a segunda; o da segunda inclui a primeira.
    Marcador duplicado na mesma análise (dado antigo) fica com o
    último valor na tabela, sem aviso. A mensagem de conflito da
    conferência mostra o id do marcador (`ferritina-serica`), não
    o nome bonito.
14. Classificação automática nasce "A confirmar" para valor fora
    da faixa laboratorial ou sem faixa definida — é só o padrão
    do editor, mas pode confundir; decidir o padrão.

### Fora do alcance desta auditoria

15. Arquivo original do exame continua **não guardado** (Storage
    privado aguarda sua aprovação); WhatsApp/e-mail só abrem a
    mensagem pronta, o PDF você anexa à mão; o PDF é a impressão
    do navegador ("Salvar como PDF"), não um arquivo gerado pelo
    sistema.
16. Leitura de PDF/foto de verdade, salvamento e RLS no seu
    Supabase e o comportamento no seu celular só o seu teste
    confirma — aqui foi lógica pura com dados fictícios, sem
    rede. Nenhum commit/push foi feito nesta auditoria.
