# Curso Gabriel de Carvalho — Lote 1: exames (30/12/2026)

A proprietária aprovou todos os lotes do curso na ordem sugerida
(proposta em `~/workspace/proactivity/nutriexpert-gabriel-curso/`).
Este lote constrói o Lote 1 (exames), local, sem push/deploy —
publicação só com aprovação dela.

Material licenciado (Creative Commons, sem uso comercial e sem
derivações): aproveitamento como referência de estudo dela, em
síntese própria, com página citada. Nenhum texto, tabela, dose
ou fórmula do curso foi copiada; nenhuma prescrição automática.

Fonte versionada: `data/fontes-marcadores/gabriel-curso-lote1-exames.json`,
fundida no banco por `scripts/gerar-banco-marcadores-camadas.py`.
Teste: `scripts/testar-gabriel-lote1.mjs`.

## 1. Painel intestinal com valores ideais (módulo 3, págs. PDF 21–26)

47 itens: 41 identidades novas lançáveis (catálogo expandido) e
6 já existentes ligadas sem duplicar (calprotectina fecal,
elastase pancreática fecal, pH fecal, lactoferrina fecal,
alfa-1-antitripsina fecal e lisozima). Banco: 900 → 941
identidades; os 92 intactos.

- **14 governam como integrativa provisória rotulada** (unidade
  clara na apostila): índice de Simpson >7, riqueza >400
  espécies, razão Firmicutes/Bacteroidetes 0,7–1,0, índice
  F+B 85–95%, Akkermansia 2–5%, F. prausnitzii 5–12%,
  E. coli <0,1%, calprotectina <50 µg/g (unidade já cadastrada
  do marcador), pH fecal 5,8–7, IgA secretora 51–204 mg/dL,
  citrulina plasmática >20 µmol/L, ácidos orgânicos fecais
  14–18%, amoníaco fecal 2–4% e razão LCA/DCA 0,4–2.
  Total do banco: 71 provisórias governando + 1 decidida
  (Vitamina D 50–70, intacta acima de tudo).
- **33 candidatas sem governar**: unidade ausente na apostila
  (zonulina <4, elastase >201, betaglicuronidase, butirato,
  AGCC total, LCA/DCA, alfa-1-antitripsina, lisozima,
  lactoferrina, M2-PK, água fecal, proteína eosinofílica X),
  critério por variação no tempo (teste do hidrogênio expirado
  SIBO), sem faixa na apostila (DHEA salivar) e 18 qualitativos
  do coprológico com o esperado registrado (amido, fibras
  musculares, flora iodófila, ovos, mucina, albuminas etc.).
  Pendência registrada na ficha: conferir unidade/método do
  laudo antes de qualquer uma governar.
- **Divergências internas do curso visíveis na ficha técnica**:
  pH fecal 5,8–7 na tabela (pág. 25) × "levemente alcalino" no
  texto (pág. 21); amoníaco 2–4% no coprológico (módulo 3,
  pág. 25) × "<4%" na matriz (módulo 1, pág. 7). Governa
  provisória a faixa da tabela do coprológico; decisão dela na
  revisão.
- **Bloco intestino/fungos existente ligado** (Candida IgA/IgG/
  IgM/título, Helicobacter IgA/IgG, indican, pesquisa de
  fungos, sangue oculto): interpretação passa a citar o painel
  para leitura conjunta, sem faixa inventada para qualitativo.
- Os 4 índices de microbiota da tabela de valores ideais do
  Gabriel ganharam identidade e foram ligados (mesmos valores,
  mesma fonte — não é confirmação independente); novos sem
  identidade da tabela: 18 → 14.

## 2. Matriz por sistemas funcionais (módulo 1, págs. PDF 7–13)

8 sistemas (Assimilação; Defesa e reparo; Energia;
Biotransformação e eliminação; Comunicação; Transporte;
Estrutural; Mental e emocional), 167 marcadores classificados,
os 92 todos com ao menos um sistema. Mental/emocional sem
marcador direto no banco (leitura clínica/questionários, lote
futuro) — registrado, sem inventar marcador.

- `lib/matriz-sistemas.ts`: agrupamento puro dos alterados por
  sistema, na ordem da matriz; marcador em vários sistemas
  aparece em cada um; sem sistema vai para "Outros marcadores".
- Relatório: a Análise integrada ganha "Leitura por sistemas
  funcionais:" com os alterados agrupados — texto limpo, sem
  fonte, sem rótulo técnico e sem despejar anamnese; seguro
  para o PDF baixado (testado contra `TERMOS_FORA_DO_PDF`).
- Ficha do marcador: selo "Sistema funcional: …" por sistema.

## 3. Hormônio por espécime e painéis autoimunes (módulo 3)

- **Espécime na ficha** (12 marcadores): cortisol sérico 1 hora
  após acordar (produção, sem ritmo), cortisol salivar em curva
  de 3–5 pontos (fração livre e ritmo; noite revela excesso),
  cortisol urinário (produção diária total, sem ritmo),
  SDHEA sérico (produção/reserva) × DHEA salivar em curva
  (fração livre, identidade nova), e orientação geral
  soro/urina/saliva nos hormônios séricos (tireoidianos,
  insulina, prolactina, SHBG). Limiares do curso (cortisol
  <3/<10/<18 µg/dL; 1ª medição salivar 13–18 sem unidade;
  SDHEA >200 µg/dL) ficam como candidata na técnica, sem
  governar — por isso cortisol basal e DHEA-S seguem sem faixa
  governante, agora com o motivo explicado na ficha.
  Razão cortisol/DHEA salivar 2:1–3:1 registrada como razão
  candidata, sem leitura automática.
- **Painéis autoimunes** (módulo 3, pág. 20) no banco
  (`paineis_autoimunes`): artrite reumatoide, doença celíaca,
  esclerose múltipla (só complementares — a apostila não lista
  painel específico), Graves e Hashimoto, com ids existentes
  conferidos e nota quando falta identidade (fator reumatoide
  sérico entra pelo nome, sem fusão forçada).
- **Solicitar Exames**: 7 painéis editáveis novos — coprológico
  funcional, microbioma/SIBO, cortisol e DHEA salivares em
  curva e autoimunes (Hashimoto, celíaca, artrite reumatoide,
  Graves). Sugestões editáveis, nenhuma prescrição.

## Pendências dela

Testar logada quando publicar; revisar as 14 provisórias novas
e as divergências de pH/amoníaco; conferir unidade/método para
zonulina, AGCC e demais candidatas poderem governar; decidir
se fator reumatoide sérico vira identidade própria. Lotes
seguintes na ordem aprovada: 2 anamnese (QRM), 3 conduta
(pirâmide/modelos), 4 plano alimentar (eliminação/reintrodução).
