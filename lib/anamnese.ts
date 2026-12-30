/**
 * Definição versionada da anamnese completa do NutriExpert.
 *
 * Origem: os prints enviados pela proprietária mostram, em detalhe, o
 * cadastro do paciente e a aba Histórico (queixa/objetivos, saúde
 * capilar, peso/composição corporal, tentativas anteriores,
 * antecedentes pessoais e história familiar), além das abas Mulher,
 * Hábitos, Sintomas, Segurança, Medicamentos e Estilo de Vida.
 * As perguntas das abas não abertas nos prints foram redigidas em
 * palavras próprias a partir dos temas das abas e da anamnese
 * resumida já existente. Para acrescentar perguntas depois, basta
 * incluir um item nesta lista com um id novo e estável — respostas
 * antigas continuam válidas porque são guardadas por id.
 */

export type TipoPerguntaAnamnese =
  | "texto"
  | "texto_longo"
  | "escolha_unica"
  | "multipla_escolha"
  | "sim_nao"
  | "escala"
  | "pontuacao_qrm";

export type PerguntaAnamnese = {
  id: string;
  rotulo: string;
  tipo: TipoPerguntaAnamnese;
  opcoes?: string[];
  dica?: string;
  origem: "prints_detalhe" | "prints_aba" | "resumo_existente" | "plano_alimentar" | "gabriel_curso";
};

export type SecaoAnamnese = {
  id: string;
  titulo: string;
  descricao: string;
  origem: string;
  perguntas: PerguntaAnamnese[];
};

export type RespostaAnamnese = string | string[];

export type AnamneseCompletaDados = {
  versao: number;
  respostas: Record<string, RespostaAnamnese>;
  atualizado_em?: string;
};

const p = (
  id: string,
  rotulo: string,
  tipo: TipoPerguntaAnamnese,
  origem: PerguntaAnamnese["origem"],
  opcoes?: string[],
  dica?: string,
): PerguntaAnamnese => ({ id, rotulo, tipo, origem, opcoes, dica });

export const SECOES_ANAMNESE: SecaoAnamnese[] = [
  {
    id: "cadastro",
    titulo: "Dados complementares",
    descricao: "Medidas e endereço que complementam o cadastro básico.",
    origem: "prints_detalhe",
    perguntas: [
      p("cpf", "CPF", "texto", "prints_detalhe", undefined, "Somente se for necessário para o atendimento"),
      p("altura_cm", "Altura (cm)", "texto", "prints_detalhe"),
      p("peso_kg", "Peso atual (kg)", "texto", "prints_detalhe"),
      p("cep", "CEP", "texto", "prints_detalhe"),
      p("endereco", "Endereço", "texto", "prints_detalhe"),
      p("cidade", "Cidade", "texto", "prints_detalhe"),
      p("estado", "Estado", "texto", "prints_detalhe"),
    ],
  },
  {
    id: "historico",
    titulo: "Histórico e objetivos",
    descricao: "Queixa principal, tempo de evolução, impacto e expectativa.",
    origem: "prints_detalhe",
    perguntas: [
      p("queixa_principal", "Qual é a principal queixa hoje?", "texto_longo", "prints_detalhe"),
      p("tempo_queixa", "Há quanto tempo essa queixa existe?", "texto", "prints_detalhe", undefined, "Ex.: 2 anos"),
      p("motivo_busca", "O que motivou buscar ajuda agora?", "texto_longo", "prints_detalhe"),
      p("areas_impactadas", "Quais áreas da vida estão mais impactadas?", "multipla_escolha", "prints_detalhe", [
        "Autoestima / imagem corporal",
        "Energia / disposição",
        "Vida sexual",
        "Desempenho físico",
        "Saúde / receio de adoecer",
        "Mobilidade / dor / limitações",
        "Desempenho profissional",
      ]),
      p("prioridade_expectativa", "Qual é a prioridade de melhora e a expectativa de resultado?", "texto_longo", "prints_detalhe"),
      p("queixa_capilar", "Existe queixa de cabelo ou couro cabeludo?", "sim_nao", "prints_detalhe"),
      p("detalhe_capilar", "Se sim, como é essa queixa capilar?", "texto_longo", "prints_aba"),
    ],
  },
  {
    id: "peso",
    titulo: "Peso e composição corporal",
    descricao: "Trajetória do peso, tentativas anteriores e resposta do corpo.",
    origem: "prints_detalhe",
    perguntas: [
      p("facilidade_ganhar_peso", "Ao longo da vida, houve facilidade para ganhar peso?", "escolha_unica", "prints_detalhe", ["Sim", "Não", "Não sabe"]),
      p("periodo_ganho_peso", "Em que período começou ou aumentou mais o ganho de peso?", "multipla_escolha", "prints_detalhe", [
        "Infância",
        "Adolescência",
        "Início da vida adulta",
        "Gestação / pós-gestação",
        "Perimenopausa / menopausa",
        "Após mudança de rotina",
        "Após doença / medicação",
      ]),
      p("evolucao_peso", "Como o peso evoluiu?", "escolha_unica", "prints_detalhe", ["Gradual", "Rápida", "Em períodos específicos", "Oscilante"]),
      p("composicao_corporal", "O que mais chama atenção na composição corporal?", "multipla_escolha", "prints_detalhe", [
        "Aumento predominante da circunferência abdominal",
        "Percepção de perda de massa muscular",
      ]),
      p("cronologia_peso", "Cronologia, fatores associados e observações sobre o peso", "texto_longo", "prints_detalhe"),
      p("tentativas_emagrecimento", "O que já aconteceu em tentativas anteriores?", "multipla_escolha", "prints_detalhe", [
        "Acompanhamento profissional prévio",
        "Medicação prévia para controle do peso",
        "Oscilações repetidas de peso",
        "Platô durante tratamento",
        "Reganho rápido após emagrecer",
        "Reganho predominante de gordura abdominal",
        "Maior dificuldade para emagrecer atualmente",
        "Nunca realizou tratamento para emagrecimento",
      ]),
      p("o_que_funcionou", "O que mais funcionou anteriormente?", "texto_longo", "prints_detalhe"),
      p("fatores_reganho", "O que costuma favorecer o reganho de peso?", "texto_longo", "prints_detalhe"),
      p("restricao_energetica", "Houve períodos de restrição alimentar importante?", "multipla_escolha", "prints_detalhe", [
        "Dietas muito restritivas / ingestão muito baixa",
        "Low-carb ou cetogênica por tempo prolongado",
        "Treino intenso com restrição calórica importante",
        "Piora de energia, humor ou recuperação na restrição",
      ]),
      p("detalhe_restricao", "Quando ocorreu, por quanto tempo e ainda mantém?", "texto", "prints_detalhe"),
    ],
  },
  {
    id: "antecedentes",
    titulo: "Antecedentes e família",
    descricao: "Cirurgias, internações, saúde mental e história familiar.",
    origem: "prints_detalhe",
    perguntas: [
      p("diagnosticos", "Diagnósticos e condições de saúde conhecidos", "texto_longo", "resumo_existente"),
      p("cirurgias_internacoes", "Cirurgias e internações: tipo, data e intercorrências", "texto_longo", "prints_detalhe", undefined, "Inclua cirurgias ginecológicas, quando houver"),
      p("saude_mental", "Saúde mental e acompanhamentos em curso", "texto_longo", "prints_detalhe"),
      p("historia_familiar", "Condições em parentes de primeiro grau", "multipla_escolha", "prints_detalhe", [
        "Obesidade / sobrepeso importante",
        "Diabetes",
        "Hipertensão de início precoce",
        "Dislipidemia",
        "Infarto / AVC precoce",
        "Esteatose / doença hepática metabólica",
        "Doenças autoimunes",
        "Câncer",
        "Osteoporose / fraturas",
        "Transtornos psiquiátricos",
        "Doenças neurodegenerativas",
        "História familiar desconhecida",
      ]),
      p("detalhe_familiar", "Parentesco, idade de início e outras condições familiares", "texto_longo", "prints_detalhe"),
      p("exames_anteriores", "Exames anteriores relevantes e onde foram feitos", "texto_longo", "prints_aba"),
    ],
  },
  {
    id: "mulher",
    titulo: "Saúde da mulher",
    descricao: "Ciclo, gestação, menopausa e sintomas relacionados, quando aplicável.",
    origem: "prints_aba",
    perguntas: [
      p("situacao_ciclo", "Como está o ciclo menstrual atualmente?", "escolha_unica", "prints_aba", [
        "Regular",
        "Irregular",
        "Ausente",
        "Perimenopausa",
        "Menopausa",
        "Não se aplica",
      ]),
      p("ultima_menstruacao", "Data ou período da última menstruação", "texto", "prints_aba"),
      p("sintomas_ciclo", "Sintomas ligados ao ciclo", "multipla_escolha", "prints_aba", [
        "Cólicas importantes",
        "Fluxo intenso",
        "TPM importante",
        "Ondas de calor",
        "Suor noturno",
        "Secura vaginal",
        "Alteração de libido",
      ]),
      p("gestacoes", "Gestações, partos e intercorrências", "texto_longo", "prints_aba"),
      p("contraceptivo", "Método contraceptivo ou terapia hormonal em uso", "texto", "prints_aba"),
      p("observacoes_mulher", "Outras observações de saúde da mulher", "texto_longo", "prints_aba"),
    ],
  },
  {
    id: "habitos",
    titulo: "Hábitos e alimentação",
    descricao: "Rotina alimentar, intestino, hidratação e substâncias.",
    origem: "prints_aba",
    perguntas: [
      p("padrao_alimentar", "Como é um dia comum de alimentação?", "texto_longo", "prints_aba"),
      p("restricoes_alimentares", "Restrições, preferências ou alimentos evitados", "texto_longo", "prints_aba"),
      p("apetite_compulsao", "Como estão apetite, saciedade e episódios de compulsão?", "texto_longo", "prints_aba"),
      p("funcionamento_intestinal", "Como funciona o intestino?", "escolha_unica", "prints_aba", [
        "Diário, sem esforço",
        "Preso / ressecado",
        "Solto / diarreia frequente",
        "Alterna preso e solto",
        "Dor, gases ou distensão frequentes",
      ]),
      p("detalhe_intestino", "Detalhes do intestino e da digestão", "texto_longo", "prints_aba"),
      p("hidratacao", "Quanta água costuma beber por dia?", "texto", "prints_aba"),
      p("alcool_tabaco", "Uso de álcool, tabaco ou outras substâncias", "texto_longo", "prints_aba"),
      p("cafeina", "Café e outras fontes de cafeína", "texto", "prints_aba"),
    ],
  },
  {
    id: "alimentar",
    titulo: "Anamnese alimentar",
    descricao:
      "Alimentos usuais, gostos, orçamento e rotina — o plano nasce do que a pessoa já come e do que conseguiria adicionar.",
    origem: "plano_alimentar",
    perguntas: [
      p("refeicoes_usuais", "Quais refeições faz num dia comum, e em que horários?", "texto_longo", "plano_alimentar", undefined, "Ex.: café 7h, almoço 12h, lanche 16h, jantar 20h"),
      p("alimentos_frequentes", "Quais alimentos aparecem quase todo dia?", "texto_longo", "plano_alimentar"),
      p("gostos_alimentares", "O que você gosta muito de comer?", "texto_longo", "plano_alimentar"),
      p("aversoes_alimentares", "O que você não gosta ou não consegue comer?", "texto_longo", "plano_alimentar"),
      p("alergias_intolerancias_alimentares", "Alergias ou intolerâncias alimentares", "texto_longo", "plano_alimentar", undefined, "Ex.: leite, glúten, amendoim, frutos do mar"),
      p("orcamento_alimentacao", "Quanto costuma gastar com comida por semana ou mês?", "texto", "plano_alimentar", undefined, "Só para montar um plano que caiba no bolso"),
      p("quem_cozinha", "Quem cozinha em casa? Quanto tempo tem para cozinhar?", "texto_longo", "plano_alimentar"),
      p("onde_compra", "Onde costuma comprar comida?", "multipla_escolha", "plano_alimentar", [
        "Mercado / supermercado",
        "Feira livre",
        "Sacolão / hortifruti",
        "Açougue / peixaria",
        "Entrega / aplicativo",
        "Horta / produção própria",
      ]),
      p("rotina_horarios_alimentacao", "Como é a rotina: trabalho, horários, come fora?", "texto_longo", "plano_alimentar"),
      p("marmita", "Leva marmita ou come fora de casa?", "escolha_unica", "plano_alimentar", [
        "Levo marmita",
        "Como em restaurante / refeitório",
        "Como em casa",
        "Varia conforme o dia",
      ]),
      p("adicoes_possiveis", "O que você conseguiria adicionar à sua alimentação hoje?", "texto_longo", "plano_alimentar", undefined, "Ex.: uma fruta no lanche, salada no almoço, trocar o refrigerante"),
      p("objetivo_alimentar", "Qual é o objetivo com a alimentação?", "texto_longo", "plano_alimentar"),
    ],
  },
  {
    id: "sintomas",
    titulo: "Sintomas atuais",
    descricao: "Sinais percebidos no corpo, energia, dor e cognição.",
    origem: "prints_aba",
    perguntas: [
      p("nivel_energia", "Como está a energia no dia a dia? (0 = muito baixa, 10 = ótima)", "escala", "prints_aba"),
      p("sintomas_gerais", "Sintomas presentes com frequência", "multipla_escolha", "prints_aba", [
        "Cansaço",
        "Sonolência durante o dia",
        "Dor de cabeça",
        "Dores no corpo / articulações",
        "Inchaço / retenção",
        "Queda de cabelo",
        "Unhas fracas",
        "Pele seca ou acne",
        "Palpitações",
        "Falta de ar aos esforços",
        "Formigamentos",
        "Infecções frequentes",
      ]),
      p("cognicao_humor", "Memória, concentração, humor e ansiedade", "texto_longo", "prints_aba"),
      p("dor_detalhe", "Dores: onde, intensidade e o que melhora ou piora", "texto_longo", "prints_aba"),
      p("outros_sintomas", "Outros sintomas ou sinais importantes", "texto_longo", "prints_aba"),
    ],
  },
  {
    id: "seguranca",
    titulo: "Segurança",
    descricao: "Alergias, contraindicações e situações que pedem cuidado.",
    origem: "prints_aba",
    perguntas: [
      p("alergias", "Alergias a medicamentos, alimentos ou outros", "texto_longo", "resumo_existente"),
      p("reacoes_anteriores", "Reações ruins a medicamentos, suplementos ou procedimentos", "texto_longo", "prints_aba"),
      p("gestacao_amamentacao", "Está gestante, tentando engravidar ou amamentando?", "escolha_unica", "prints_aba", [
        "Não",
        "Gestante",
        "Tentando engravidar",
        "Amamentando",
        "Não se aplica",
      ]),
      p("condicoes_cuidado", "Condições que exigem cuidado especial no plano", "texto_longo", "prints_aba", undefined, "Ex.: rim, fígado, coração, anticoagulante, cirurgia próxima"),
      p("acompanhamento_medico", "Acompanhamentos médicos e profissionais envolvidos", "texto_longo", "prints_aba"),
    ],
  },
  {
    id: "medicamentos",
    titulo: "Medicamentos e suplementos",
    descricao: "O que já usa hoje, doses e adesão.",
    origem: "prints_aba",
    perguntas: [
      p("medicamentos_em_uso", "Medicamentos em uso, com dose e horário", "texto_longo", "resumo_existente"),
      p("suplementos_em_uso", "Suplementos em uso, com dose e horário", "texto_longo", "resumo_existente"),
      p("uso_recente", "Medicamentos ou suplementos usados nos últimos meses e interrompidos", "texto_longo", "prints_aba"),
      p("adesao", "Como é a adesão ao que foi orientado antes?", "escolha_unica", "prints_aba", [
        "Segue com facilidade",
        "Esquece às vezes",
        "Tem dificuldade com horários",
        "Para quando melhora",
        "Para por efeitos indesejados",
      ]),
      p("observacoes_medicamentos", "Observações sobre medicamentos e suplementos", "texto_longo", "prints_aba"),
    ],
  },
  {
    id: "estilo_vida",
    titulo: "Estilo de vida",
    descricao: "Sono, atividade física, trabalho, estresse e rotina.",
    origem: "prints_aba",
    perguntas: [
      p("sono_horas", "Quantas horas costuma dormir?", "texto", "prints_aba"),
      p("qualidade_sono", "Como é a qualidade do sono?", "escolha_unica", "prints_aba", [
        "Boa, acorda descansada(o)",
        "Acorda durante a noite",
        "Dificuldade para pegar no sono",
        "Ronco / apneia suspeita",
        "Sono leve ou fragmentado",
      ]),
      p("atividade_fisica", "Atividade física: tipo, frequência e intensidade", "texto_longo", "prints_aba"),
      p("rotina_trabalho", "Rotina de trabalho e horários", "texto_longo", "prints_aba"),
      p("nivel_estresse", "Nível de estresse percebido (0 = baixo, 10 = muito alto)", "escala", "prints_aba"),
      p("tempo_tela_luz", "Tempo de tela à noite e exposição ao sol", "texto", "prints_aba"),
      p("observacoes_estilo_vida", "Outras observações de estilo de vida", "texto_longo", "prints_aba"),
    ],
  },
];

export const TOTAL_PERGUNTAS_ANAMNESE = SECOES_ANAMNESE.reduce(
  (total, secao) => total + secao.perguntas.length,
  0,
);

export function respostaPreenchida(resposta: RespostaAnamnese | undefined): boolean {
  if (Array.isArray(resposta)) return resposta.length > 0;
  return Boolean(resposta?.trim());
}

export function progressoAnamnese(
  dados: AnamneseCompletaDados | null | undefined,
): { respondidas: number; total: number; percentual: number; secoes: { id: string; titulo: string; respondidas: number; total: number }[] } {
  const respostas = dados?.respostas ?? {};
  const secoes = SECOES_ANAMNESE.map((secao) => ({
    id: secao.id,
    titulo: secao.titulo,
    respondidas: secao.perguntas.filter((pergunta) => respostaPreenchida(respostas[pergunta.id])).length,
    total: secao.perguntas.length,
  }));
  const respondidas = secoes.reduce((total, secao) => total + secao.respondidas, 0);
  return {
    respondidas,
    total: TOTAL_PERGUNTAS_ANAMNESE,
    percentual: TOTAL_PERGUNTAS_ANAMNESE
      ? Math.round((respondidas / TOTAL_PERGUNTAS_ANAMNESE) * 100)
      : 0,
    secoes,
  };
}

export function limparRespostasAnamnese(
  respostas: Record<string, RespostaAnamnese>,
): Record<string, RespostaAnamnese> {
  const validas = new Set(SECOES_ANAMNESE.flatMap((secao) => secao.perguntas.map((pergunta) => pergunta.id)));
  const limpas: Record<string, RespostaAnamnese> = {};
  for (const [id, resposta] of Object.entries(respostas)) {
    if (!validas.has(id)) continue;
    if (Array.isArray(resposta)) {
      const itens = [...new Set(resposta.map((item) => item.trim()).filter(Boolean))];
      if (itens.length) limpas[id] = itens;
    } else if (resposta.trim()) {
      limpas[id] = resposta.trim();
    }
  }
  return limpas;
}

export function textoResposta(resposta: RespostaAnamnese | undefined): string {
  if (Array.isArray(resposta)) return resposta.join("; ");
  return resposta?.trim() ?? "";
}
