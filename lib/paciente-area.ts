import type { Analise, ResultadoAnalise } from "@/lib/fase-b";

/**
 * Área completa do paciente (prints de 17/12/2026): prontuário com
 * evoluções, prescrições manuais, solicitações de exames e
 * comparativo. Enquanto não há tabelas próprias aprovadas para
 * evoluções/prescrições/solicitações, esses registros vivem em
 * `pacientes.anamnese` (jsonb, mesma RLS do paciente), com tipos
 * estáveis para migrar depois sem perder nada — SQL proposto em
 * docs/sql/pacientes-area-completa.sql, ainda não executado.
 */

export type CadastroComplementar = {
  cpf: string;
  altura_cm: string;
  peso_kg: string;
  cep: string;
  endereco: string;
  cidade: string;
  estado: string;
  profissao: string;
};

export const CADASTRO_COMPLEMENTAR_VAZIO: CadastroComplementar = {
  cpf: "",
  altura_cm: "",
  peso_kg: "",
  cep: "",
  endereco: "",
  cidade: "",
  estado: "",
  profissao: "",
};

export type EvolucaoProntuario = {
  id: string;
  data_consulta: string;
  analise_id: string | null;
  antropometria: Record<string, string>;
  sintomas_queixas: string;
  exame_fisico: string;
  diagnostico_nutricional: string;
  plano_tratamento: string;
  plano_alimentar: string;
  suplementacao_prescrita: string;
  orientacoes_gerais: string;
  data_retorno: string;
  observacoes_retorno: string;
  criado_em: string;
  atualizado_em: string;
};

export const CAMPOS_ANTROPOMETRIA: { chave: string; rotulo: string; dica: string }[] = [
  { chave: "peso_kg", rotulo: "Peso (kg)", dica: "Ex.: 70,5" },
  { chave: "altura_cm", rotulo: "Altura (cm)", dica: "Ex.: 165" },
  { chave: "gordura_percentual", rotulo: "% Gordura corporal", dica: "Ex.: 25,5" },
  { chave: "circ_abdominal_cm", rotulo: "Circ. abdominal (cm)", dica: "Ex.: 88" },
  { chave: "circ_quadril_cm", rotulo: "Circ. quadril (cm)", dica: "Ex.: 102" },
  { chave: "massa_magra_kg", rotulo: "Massa magra (kg)", dica: "Ex.: 55,2" },
  { chave: "circ_braco_cm", rotulo: "Circ. braço (cm)", dica: "Ex.: 32" },
  { chave: "circ_panturrilha_cm", rotulo: "Circ. panturrilha (cm)", dica: "Ex.: 36" },
  { chave: "pressao_arterial", rotulo: "Pressão arterial", dica: "Ex.: 120/80" },
  { chave: "frequencia_cardiaca_bpm", rotulo: "Freq. cardíaca (bpm)", dica: "Ex.: 72" },
];

export type PrescricaoManual = {
  id: string;
  titulo: string;
  data: string;
  status: "rascunho" | "pronta";
  texto: string;
  criado_em: string;
  atualizado_em: string;
};

export type SolicitacaoExames = {
  id: string;
  titulo: string;
  data: string;
  painel: string | null;
  exames: string[];
  observacoes: string;
  status: "rascunho" | "pronta";
  criado_em: string;
  atualizado_em: string;
};

export type ExtensoesPaciente = {
  cadastro?: Partial<CadastroComplementar>;
  prontuario_evolucoes?: EvolucaoProntuario[];
  prescricoes_manuais?: PrescricaoManual[];
  solicitacoes_exames?: SolicitacaoExames[];
};

function numero(texto: string | undefined): number | null {
  if (!texto) return null;
  const valor = Number(texto.trim().replace(/\./g, "").replace(",", "."));
  return Number.isFinite(valor) && valor > 0 ? valor : null;
}

/** IMC calculado de peso (kg) e altura (cm); null sem os dois. */
export function calcularImc(pesoKg: string | undefined, alturaCm: string | undefined): number | null {
  const peso = numero(pesoKg);
  const altura = numero(alturaCm);
  if (!peso || !altura) return null;
  const metros = altura / 100;
  return Math.round((peso / (metros * metros)) * 10) / 10;
}

/** Relação cintura/quadril calculada; null sem as duas medidas. */
export function relacaoCinturaQuadril(
  abdominalCm: string | undefined,
  quadrilCm: string | undefined,
): number | null {
  const abdominal = numero(abdominalCm);
  const quadril = numero(quadrilCm);
  if (!abdominal || !quadril) return null;
  return Math.round((abdominal / quadril) * 100) / 100;
}

export function validarEvolucao(evolucao: EvolucaoProntuario): string | null {
  if (!evolucao.data_consulta) return "Informe a data da consulta.";
  const temConteudo =
    Object.values(evolucao.antropometria).some((v) => v.trim()) ||
    [
      evolucao.sintomas_queixas,
      evolucao.exame_fisico,
      evolucao.diagnostico_nutricional,
      evolucao.plano_tratamento,
      evolucao.plano_alimentar,
      evolucao.suplementacao_prescrita,
      evolucao.orientacoes_gerais,
    ].some((v) => v.trim());
  if (!temConteudo) return "Preencha ao menos um campo da evolução antes de salvar.";
  return null;
}

/**
 * Painéis prontos de solicitação, montados em palavras nossas a
 * partir dos grupos de marcadores do banco. São sugestões
 * editáveis: a profissional marca/desmarca exame a exame antes de
 * salvar, e pode começar do zero. Nenhum painel é prescrição.
 */
export const PAINEIS_EXAMES: { id: string; titulo: string; descricao: string; exames: string[] }[] = [
  {
    id: "checkup-metabolico",
    titulo: "Check-up Metabólico Básico",
    descricao: "Rastreio inicial: metabolismo, fígado, rim, tireoide e micronutrientes frequentes.",
    exames: ["Hemograma completo", "Glicemia de jejum", "Hemoglobina glicada", "Insulina de jejum", "Colesterol total e frações", "Triglicerídeos", "TGO/AST", "TGP/ALT", "GGT", "Creatinina", "Ureia", "TSH", "T4 livre", "Ferritina", "Vitamina D 25-hidroxi", "Vitamina B12"],
  },
  {
    id: "hormonal-feminino",
    titulo: "Perfil Hormonal Feminino",
    descricao: "Eixo gonadal feminino, tireoide e marcadores que interferem no ciclo.",
    exames: ["Estradiol", "Progesterona", "LH", "FSH", "Prolactina", "Testosterona total", "Testosterona livre", "SHBG", "DHEA-S", "TSH", "T4 livre", "T3 livre", "Anti-TPO", "Cortisol matinal", "Ferritina"],
  },
  {
    id: "hormonal-masculino",
    titulo: "Perfil Hormonal Masculino",
    descricao: "Eixo gonadal masculino com o metabólico associado.",
    exames: ["Testosterona total", "Testosterona livre", "SHBG", "LH", "FSH", "Estradiol", "Prolactina", "DHEA-S", "PSA total", "Hemograma completo", "Glicemia de jejum", "Hemoglobina glicada", "Colesterol total e frações", "Triglicerídeos", "TSH"],
  },
  {
    id: "tireoide-completo",
    titulo: "Tireoide Completo",
    descricao: "Função tireoidiana, autoimunidade e cofatores da conversão de T4 em T3.",
    exames: ["TSH", "T4 livre", "T3 livre", "T3 reverso", "Anti-TPO", "Anti-tireoglobulina", "Ferritina", "Vitamina D 25-hidroxi", "Vitamina B12", "Zinco sérico", "Selênio sérico"],
  },
  {
    id: "resistencia-insulina",
    titulo: "Resistência Insulínica e Pré-diabetes",
    descricao: "Investigação de resistência à insulina, com impacto hepático e lipídico.",
    exames: ["Glicemia de jejum", "Insulina de jejum", "Hemoglobina glicada", "Teste oral de tolerância à glicose", "Colesterol total e frações", "Triglicerídeos", "TGO/AST", "TGP/ALT", "GGT", "Ácido úrico", "Ferritina", "PCR ultrassensível", "Homocisteína"],
  },
  {
    id: "risco-cardiovascular",
    titulo: "Risco Cardiovascular",
    descricao: "Estratificação além do lipidograma básico.",
    exames: ["Colesterol total e frações", "Triglicerídeos", "Apolipoproteína B", "Lipoproteína (a)", "PCR ultrassensível", "Homocisteína", "Hemoglobina glicada", "Fibrinogênio", "Ácido úrico", "Creatinina"],
  },
  {
    id: "micronutrientes",
    titulo: "Micronutrientes e Vitaminas",
    descricao: "Vitaminas, minerais e metabolismo ósseo para investigar carências.",
    exames: ["Vitamina D 25-hidroxi", "Vitamina B12", "Folato sérico", "Ferritina", "Ferro sérico", "Zinco sérico", "Magnésio sérico", "Cálcio total", "Cálcio iônico", "Fósforo", "PTH", "Vitamina A", "Vitamina E", "Vitamina C", "Selênio sérico", "Cobre sérico"],
  },
  {
    id: "anemia-ferro",
    titulo: "Anemia e Perfil do Ferro",
    descricao: "Diagnóstico diferencial de anemia e causas secundárias.",
    exames: ["Hemograma completo", "Reticulócitos", "Ferritina", "Ferro sérico", "Capacidade total de ligação do ferro", "Saturação de transferrina", "Vitamina B12", "Folato sérico", "PCR ultrassensível", "Creatinina", "TSH", "Pesquisa de sangue oculto nas fezes"],
  },
  {
    id: "inflamacao-intestinal",
    titulo: "Inflamação e Saúde Intestinal",
    descricao: "Inflamação sistêmica e intestinal, rastreio celíaco e nutrientes de má absorção.",
    exames: ["PCR ultrassensível", "VHS", "Hemograma completo", "Ferritina", "Vitamina B12", "Folato sérico", "Vitamina D 25-hidroxi", "Anti-transglutaminase IgA", "IgA total", "Calprotectina fecal", "Exame parasitológico de fezes", "Albumina"],
  },
  {
    id: "eixo-adrenal",
    titulo: "Eixo Adrenal e Fadiga",
    descricao: "Fadiga persistente: cortisol e seu ritmo, tireoide e carências que imitam burnout.",
    exames: ["Cortisol matinal", "Cortisol salivar (curva)", "DHEA-S", "ACTH", "TSH", "T4 livre", "T3 livre", "Ferritina", "Vitamina B12", "Vitamina D 25-hidroxi", "Hemograma completo", "Glicemia de jejum", "Magnésio sérico"],
  },
  {
    id: "pre-glp1",
    titulo: "Pré-protocolo GLP-1 / Emagrecimento",
    descricao: "Avaliação basal antes de análogo de GLP-1, referência para o acompanhamento.",
    exames: ["Hemograma completo", "Glicemia de jejum", "Hemoglobina glicada", "Insulina de jejum", "Colesterol total e frações", "Triglicerídeos", "TGO/AST", "TGP/ALT", "GGT", "Fosfatase alcalina", "Bilirrubinas", "Amilase", "Lipase", "Creatinina", "Ureia", "TSH", "Ferritina", "Vitamina B12", "Vitamina D 25-hidroxi"],
  },
  {
    id: "monitoramento-protocolo",
    titulo: "Monitoramento de Protocolo em Uso",
    descricao: "Reavaliação periódica de quem já está em protocolo, comparável ao exame basal.",
    exames: ["Hemograma completo", "Glicemia de jejum", "Hemoglobina glicada", "Colesterol total e frações", "Triglicerídeos", "TGO/AST", "TGP/ALT", "GGT", "Creatinina", "Ureia", "Ferritina", "Vitamina D 25-hidroxi", "Vitamina B12", "TSH", "T4 livre", "Magnésio sérico", "Zinco sérico", "PCR ultrassensível"],
  },
  {
    id: "painel-intestinal-coprologico",
    titulo: "Painel Intestinal — Coprológico Funcional",
    descricao: "Digestão, inflamação, barreira e fermentação pelo coprológico funcional (lote 1 do curso Gabriel de Carvalho, síntese própria).",
    exames: ["Coprológico funcional completo", "Calprotectina fecal", "Zonulina fecal", "IgA secretora fecal", "pH fecal", "Elastase pancreática fecal", "Ácidos graxos de cadeia curta fecais", "Butirato fecal", "Betaglicuronidase fecal", "Alfa-1-antitripsina fecal", "Lactoferrina fecal", "Exame parasitológico de fezes", "Pesquisa de sangue oculto nas fezes"],
  },
  {
    id: "microbioma-sibo",
    titulo: "Microbioma e SIBO",
    descricao: "Diversidade/riqueza do microbioma e investigação de supercrescimento bacteriano no intestino delgado.",
    exames: ["Sequenciamento de microbioma intestinal (diversidade, riqueza, Firmicutes/Bacteroidetes, Akkermansia, F. prausnitzii)", "Teste do hidrogênio expirado pós-glicose (SIBO)", "Teste do hidrogênio expirado pós-lactulose (SIBO/trânsito)", "Citrulina plasmática", "Teste lactulose/manitol urinário (permeabilidade)"],
  },
  {
    id: "curva-salivar-adrenal",
    titulo: "Cortisol e DHEA Salivares em Curva",
    descricao: "Fração livre e ritmo ao longo do dia: saliva em curva, com o sérico como produção/reserva (espécime certo para cada pergunta).",
    exames: ["Cortisol salivar em curva (ao acordar/1h após, tarde e noite)", "DHEA salivar em curva (manhã, tarde e noite)", "Cortisol sérico 1 hora após acordar", "DHEA-S sérico", "Cortisol livre urinário 24h"],
  },
  {
    id: "autoimune-hashimoto",
    titulo: "Autoimune — Hashimoto",
    descricao: "Anticorpos tireoidianos, função e cofatores, com avaliação intestinal associada.",
    exames: ["Anti-TPO", "Anti-tireoglobulina", "TSH", "T4 livre", "T3 livre", "Vitamina D 25-hidroxi", "Zinco sérico", "Selênio sérico", "Ferritina", "Coprológico funcional"],
  },
  {
    id: "autoimune-celiaca",
    titulo: "Autoimune — Doença Celíaca",
    descricao: "Sorologia celíaca com IgA total; diagnóstico é por biópsia, exame laboratorial orienta a investigação.",
    exames: ["Anti-transglutaminase tecidual IgA", "Anti-endomísio IgA", "IgA total", "Anti-gliadina IgA", "Hemograma completo", "Ferritina", "Vitamina B12", "Folato sérico", "Vitamina D 25-hidroxi"],
  },
  {
    id: "autoimune-artrite-reumatoide",
    titulo: "Autoimune — Artrite Reumatoide",
    descricao: "Sorologia reumatoide e inflamação sistêmica para leitura conjunta.",
    exames: ["Fator reumatoide (soro)", "Anticorpos anti-CCP", "VHS", "PCR ultrassensível", "Complemento C3 e C4", "Hemograma completo", "Vitamina D 25-hidroxi", "Perfil tireoidiano"],
  },
  {
    id: "autoimune-graves",
    titulo: "Autoimune — Doença de Graves",
    descricao: "TRAb com função tireoidiana para leitura conjunta.",
    exames: ["TRAb (anticorpo antirreceptor de TSH)", "TSH", "T4 livre", "T3 total", "Anti-TPO"],
  },
  {
    id: "hormonal-fase-ciclo-pujol",
    titulo: "Painel Hormonal Feminino — por Fase do Ciclo",
    descricao: "Hormônios com faixa provisória por fase/menopausa (fonte Pujol, síntese própria): anotar DUM e dia do ciclo na solicitação; coleta ideal conforme a pergunta clínica (folicular inicial para FSH/LH/estradiol, meio do ciclo para pico, lútea para progesterona).",
    exames: ["Estradiol (anotar fase do ciclo)", "FSH (anotar fase do ciclo)", "LH (anotar fase do ciclo)", "Progesterona (fase lútea, ~7 dias após ovulação)", "Prolactina", "Testosterona livre", "SHBG", "DHEA-S", "DHT (di-hidrotestosterona)", "Cortisol salivar em curva (7–9h, 16–17h e 23–24h)", "TSH", "T4 livre", "T3 livre"],
  },
  {
    id: "hormonal-masculino-idade-pujol",
    titulo: "Painel Hormonal Masculino — por Idade",
    descricao: "Hormônios com faixa provisória por idade (fonte Pujol, síntese própria): coleta matinal para testosterona; SHBG e prolactina para ler a fração livre.",
    exames: ["Testosterona total (manhã)", "Testosterona livre (manhã)", "SHBG", "Estradiol", "LH", "FSH", "Prolactina", "DHEA-S", "DHT (di-hidrotestosterona)", "Cortisol salivar em curva (7–9h, 16–17h e 23–24h)", "TSH", "T4 livre"],
  },
  {
    id: "queda-capilar",
    titulo: "Investigação de Queda Capilar",
    descricao: "Reservas de ferro, tireoide, vitaminas e eixo androgênico na queda de cabelo.",
    exames: ["Hemograma completo", "Ferritina", "Ferro sérico", "Saturação de transferrina", "TSH", "T4 livre", "Anti-TPO", "Vitamina D 25-hidroxi", "Vitamina B12", "Folato sérico", "Zinco sérico", "Testosterona total", "Testosterona livre", "SHBG", "DHEA-S", "Prolactina", "PCR ultrassensível"],
  },
];

export type EventoLinhaDoTempo = {
  id: string;
  data: string;
  titulo: string;
  detalhe: string;
  href?: string;
};

/** Linha do tempo do paciente a partir do que já existe nas tabelas. */
export function montarLinhaDoTempo(params: {
  cadastroEm: string;
  analises: Analise[];
  evolucoes: EvolucaoProntuario[];
  prescricoes: PrescricaoManual[];
  solicitacoes: SolicitacaoExames[];
  linksAnamnese: { id: string; status: string; created_at: string; used_at: string | null }[];
}): EventoLinhaDoTempo[] {
  const eventos: EventoLinhaDoTempo[] = [
    {
      id: "cadastro",
      data: params.cadastroEm,
      titulo: "Paciente cadastrado",
      detalhe: "Início do acompanhamento no NutriExpert.",
    },
  ];
  for (const analise of params.analises) {
    eventos.push({
      id: `analise-${analise.id}`,
      data: analise.data_coleta ?? analise.created_at,
      titulo: analise.status === "concluido" ? "Análise concluída" : "Análise em rascunho",
      detalhe: analise.laboratorio ? `Laboratório: ${analise.laboratorio}` : "Lançamento manual de resultados.",
      href: `/analises/${analise.id}`,
    });
  }
  for (const evolucao of params.evolucoes) {
    eventos.push({
      id: `evolucao-${evolucao.id}`,
      data: evolucao.data_consulta,
      titulo: "Evolução de prontuário",
      detalhe:
        evolucao.diagnostico_nutricional.trim() ||
        evolucao.sintomas_queixas.trim() ||
        "Consulta registrada no prontuário.",
    });
  }
  for (const prescricao of params.prescricoes) {
    eventos.push({
      id: `prescricao-${prescricao.id}`,
      data: prescricao.data,
      titulo: `Prescrição manual: ${prescricao.titulo}`,
      detalhe: prescricao.status === "pronta" ? "Marcada como pronta." : "Em rascunho.",
    });
  }
  for (const solicitacao of params.solicitacoes) {
    eventos.push({
      id: `solicitacao-${solicitacao.id}`,
      data: solicitacao.data,
      titulo: `Solicitação de exames: ${solicitacao.titulo}`,
      detalhe: `${solicitacao.exames.length} exame(s) solicitado(s).`,
    });
  }
  for (const link of params.linksAnamnese) {
    if (link.status === "aplicado" && link.used_at) {
      eventos.push({
        id: `anamnese-${link.id}`,
        data: link.used_at,
        titulo: "Anamnese respondida e aplicada",
        detalhe: "Respostas do link público revisadas e aplicadas à ficha.",
      });
    }
  }
  return eventos.sort((a, b) => b.data.localeCompare(a.data));
}
