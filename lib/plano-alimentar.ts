import { normalizar } from "@/lib/texto";

/**
 * Plano alimentar a partir dos alimentos usuais do paciente,
 * aprovado pela proprietária em 23/12/2026.
 *
 * Ideia dela: começar pelo que a pessoa já come, somar só o que
 * ela conseguiria adicionar (gosto e financeiro), e sempre mostrar
 * substituições do mesmo subgrupo com porção equivalente e critério
 * visível. Base de cálculo: IBGE POF 2008-2009 (por 100 g), com
 * medidas caseiras agregadas dos planos-modelo dela. Subgrupos e
 * porções iniciais de folhosos/frutas são sugestão para revisão
 * dela. Nenhuma meta calórica é automática: TMB/macros aparecem só
 * como cálculo opcional rotulado candidato.
 */

export type MedidaCaseira = {
  medida: string;
  gramas: number;
  unidade: string;
  ocorrencias: number;
  fonte: string;
};

export type Alimento = {
  id: string;
  nome: string;
  preparacao: string;
  categoria: string;
  subgrupo: string;
  nutrientes_100g: Record<string, number | null>;
  medidas_caseiras: MedidaCaseira[];
};

/**
 * Ordem usual de montagem do plano (correção da Lucimar em
 * 23/12/2026: folhoso foi só um exemplo, sem prioridade) —
 * refeições na ordem do dia e subgrupos nesta ordem em toda a tela.
 */
export const ORDEM_SUBGRUPOS = [
  "carboidratos",
  "leguminosas",
  "proteinas",
  "folhosos",
  "frutas",
  "laticinios",
  "gorduras",
  "outros",
] as const;

export const ROTULOS_SUBGRUPO: Record<string, string> = {
  carboidratos: "Carboidratos",
  leguminosas: "Leguminosas",
  proteinas: "Proteínas",
  folhosos: "Folhosos",
  frutas: "Frutas",
  laticinios: "Laticínios",
  gorduras: "Gorduras e oleaginosas",
  outros: "Outros",
};

/** Critério de equivalência por subgrupo, sempre visível na tela. */
export const CRITERIO_SUBGRUPO: Record<
  string,
  { nutriente: string | null; rotulo: string }
> = {
  folhosos: {
    nutriente: null,
    rotulo: "mesma porção em gramas (xícara de folhas inicial ~30 g, ajustar)",
  },
  frutas: { nutriente: "energia_kcal", rotulo: "mesma energia da porção" },
  proteinas: { nutriente: "proteina_g", rotulo: "mesma proteína da porção" },
  carboidratos: {
    nutriente: "carboidrato_g",
    rotulo: "mesmo carboidrato da porção",
  },
  leguminosas: {
    nutriente: "carboidrato_g",
    rotulo: "mesmo carboidrato da porção",
  },
  laticinios: { nutriente: "energia_kcal", rotulo: "mesma energia da porção" },
  gorduras: { nutriente: "energia_kcal", rotulo: "mesma energia da porção" },
  outros: {
    nutriente: "energia_kcal",
    rotulo: "mesma energia da porção, dentro da mesma categoria",
  },
};

export type AnamneseAlimentar = {
  refeicoes_usuais: string;
  alimentos_frequentes: string;
  gostos: string;
  aversoes: string;
  alergias_intolerancias: string;
  orcamento: string;
  quem_cozinha: string;
  onde_compra: string;
  rotina_horarios: string;
  marmita: string;
  objetivo: string;
  adicoes_possiveis: string;
  atualizado_em?: string;
};

export const ANAMNESE_ALIMENTAR_VAZIA: AnamneseAlimentar = {
  refeicoes_usuais: "",
  alimentos_frequentes: "",
  gostos: "",
  aversoes: "",
  alergias_intolerancias: "",
  orcamento: "",
  quem_cozinha: "",
  onde_compra: "",
  rotina_horarios: "",
  marmita: "",
  objetivo: "",
  adicoes_possiveis: "",
};

export type OrigemItemPlano = "usual" | "adicao_viavel" | "ajuste";

export type ItemPlanoAlimentar = {
  id: string;
  alimento_id: string;
  nome: string;
  preparacao: string;
  categoria: string;
  subgrupo: string;
  gramas: number;
  medida_caseira: string;
  origem: OrigemItemPlano;
  observacao: string;
  /** Substituições do mesmo subgrupo já calculadas (gerador simples). */
  substituicoes?: string[];
  nutrientes_100g: Record<string, number | null>;
};

export type RefeicaoPlano = {
  id: string;
  nome: string;
  horario: string;
  itens: ItemPlanoAlimentar[];
};

/**
 * Lote 4 do curso Gabriel de Carvalho (30/12/2026): modo
 * eliminação/reintrodução sobre o mesmo plano dos usuais, em
 * síntese própria da estrutura do tema (módulos 1 e 2) — nenhum
 * texto, tabela ou regra do curso copiado. Suspeitos são
 * candidatos selecionáveis pela profissional (nada pré-marcado,
 * nada é diagnóstico nem prescrição automática); a reintrodução
 * é um alimento por vez, com registro de sintomas e data, e as
 * orientações da base da pirâmide são textos editáveis, não
 * regra rígida. Salvo no mesmo jsonb do plano, sem SQL novo.
 */
export type ModoPlanoAlimentar = "usual" | "eliminacao_reintroducao";
export type FaseEliminacao = "retirada" | "reintroducao" | "concluido";
export type DecisaoReintroducao =
  | "aguardando"
  | "liberado_moderado"
  | "manter_retirado"
  | "retestar_depois";

export const ROTULOS_FASE_ELIMINACAO: Record<FaseEliminacao, string> = {
  retirada: "Fase de retirada dos suspeitos",
  reintroducao: "Fase de reintrodução, um alimento por vez",
  concluido: "Processo concluído / em manutenção combinada",
};

export const ROTULOS_DECISAO_REINTRODUCAO: Record<DecisaoReintroducao, string> = {
  aguardando: "aguardando observação/decisão",
  liberado_moderado: "liberado com moderação combinada",
  manter_retirado: "manter retirado por enquanto",
  retestar_depois: "retestar mais adiante",
};

export type SuspeitoEliminacao = {
  id: string;
  nome: string;
  /** Termos separados por vírgula para sinalizar itens do plano. */
  termos: string;
  selecionado: boolean;
  observacao: string;
};

/** Candidatos genéricos para ela selecionar — nenhum pré-marcado. */
export const SUSPEITOS_CANDIDATOS: Omit<SuspeitoEliminacao, "selecionado" | "observacao">[] = [
  { id: "laticinios", nome: "Laticínios", termos: "leite, queijo, iogurte, manteiga, requeijao, coalhada, whey" },
  { id: "trigo-gluten", nome: "Trigo e cereais com glúten", termos: "trigo, centeio, cevada, malte" },
  { id: "ovo", nome: "Ovo", termos: "ovo" },
  { id: "soja", nome: "Soja", termos: "soja, tofu, shoyu" },
  { id: "amendoim", nome: "Amendoim", termos: "amendoim" },
  { id: "castanhas", nome: "Castanhas e nozes", termos: "castanha, nozes, amendoa, avela, pistache, macadamia" },
  { id: "frutos-do-mar", nome: "Frutos do mar", termos: "camarao, caranguejo, siri, lula, polvo, mexilhao, ostra, marisco" },
  { id: "milho", nome: "Milho", termos: "milho, fuba, canjica, pipoca" },
  { id: "leguminosas", nome: "Leguminosas mais consumidas", termos: "feijao, lentilha, grao-de-bico, ervilha" },
  { id: "cafeina", nome: "Café e cafeína", termos: "cafe, cha verde, cha mate, chimarrao, energetico" },
  { id: "acucar-doces", nome: "Açúcar e doces", termos: "acucar, mel, chocolate, doce, refrigerante" },
  { id: "alcool", nome: "Álcool", termos: "cerveja, vinho, cachaca, vodka, whisky, alcool" },
  { id: "fermentados", nome: "Fermentados", termos: "vinagre, fermentado, kombucha, chucrute" },
  { id: "citricos", nome: "Cítricos", termos: "laranja, limao, tangerina, lima" },
];

export type RegistroReintroducao = {
  id: string;
  alimento: string;
  data_teste: string;
  porcao: string;
  sintomas: string;
  intensidade: "" | "leve" | "moderada" | "intensa";
  quando_comecou: string;
  duracao: string;
  decisao: DecisaoReintroducao;
  data_proxima: string;
  observacao: string;
};

export type OrientacoesBasePiramide = {
  hidratacao: string;
  sono: string;
  janela_alimentar: string;
  comida_de_verdade: string;
  outras: string;
};

/** Sugestões editáveis da base — ela ajusta ou apaga, sem regra rígida. */
export const ORIENTACOES_BASE_SUGERIDAS: OrientacoesBasePiramide = {
  hidratacao:
    "Água ao longo do dia, em quantidade combinada a partir do peso, da sede, do clima e da rotina.",
  sono: "Sono regular: horário parecido para deitar e acordar, telas e cafeína reduzidas no fim do dia, conforme a rotina permitir.",
  janela_alimentar:
    "Janela alimentar combinada na consulta (horário da primeira e da última refeição), sem jejum rígido automático.",
  comida_de_verdade:
    "Priorizar comida de verdade e preparo caseiro; produtos ultraprocessados como exceção combinada, não como base.",
  outras: "",
};

export const PROTEINAS_ROTACAO_CANDIDATAS = [
  "Frango",
  "Peixe",
  "Carne bovina",
  "Carne suína",
  "Peru",
  "Ovo",
  "Feijão/lentilha",
  "Tofu/soja",
  "Iogurte/queijo",
  "Proteína vegetal em pó",
] as const;

export type EliminacaoReintroducao = {
  fase: FaseEliminacao;
  data_inicio: string;
  data_revisao: string;
  motivo: string;
  suspeitos: SuspeitoEliminacao[];
  reintroducoes: RegistroReintroducao[];
  rotacao_proteinas: { selecionadas: string[]; observacao: string };
  orientacoes_base: OrientacoesBasePiramide;
  observacao: string;
};

export function eliminacaoPadrao(): EliminacaoReintroducao {
  return {
    fase: "retirada",
    data_inicio: "",
    data_revisao: "",
    motivo: "",
    suspeitos: SUSPEITOS_CANDIDATOS.map((candidato) => ({
      ...candidato,
      selecionado: false,
      observacao: "",
    })),
    reintroducoes: [],
    rotacao_proteinas: { selecionadas: [], observacao: "" },
    orientacoes_base: { ...ORIENTACOES_BASE_SUGERIDAS },
    observacao: "",
  };
}

/** Meta só existe se ela definir — nunca automática. */
export type MetaPlanoAlimentar = {
  energia_kcal: string;
  proteina_g: string;
  carboidrato_g: string;
  observacao: string;
};

export const META_PLANO_VAZIA: MetaPlanoAlimentar = {
  energia_kcal: "",
  proteina_g: "",
  carboidrato_g: "",
  observacao: "",
};

/** Registro de como o plano simples foi gerado, para ela conferir. */
export type GeracaoPlanoSimples = {
  gerado_em: string;
  objetivos: string[];
  queixas: string;
  marcadores_alterados: string[];
  notas: string[];
};

export type PlanoAlimentarSalvo = {
  versao: number;
  atualizado_em: string;
  anamnese: AnamneseAlimentar;
  refeicoes: RefeicaoPlano[];
  observacoes: string;
  modo: ModoPlanoAlimentar;
  eliminacao: EliminacaoReintroducao;
  meta: MetaPlanoAlimentar;
  geracao?: GeracaoPlanoSimples | null;
};

export const REFEICOES_PADRAO = [
  "Café da manhã",
  "Lanche da manhã",
  "Almoço",
  "Lanche da tarde",
  "Jantar",
  "Ceia",
];

export function planoVazio(): PlanoAlimentarSalvo {
  return {
    versao: 1,
    atualizado_em: new Date().toISOString(),
    anamnese: { ...ANAMNESE_ALIMENTAR_VAZIA },
    refeicoes: REFEICOES_PADRAO.map((nome, indice) => ({
      id: `refeicao-${indice + 1}`,
      nome,
      horario: "",
      itens: [],
    })),
    observacoes: "",
    modo: "usual",
    eliminacao: eliminacaoPadrao(),
    meta: { ...META_PLANO_VAZIA },
    geracao: null,
  };
}

function normalizarEliminacao(
  valor: Partial<EliminacaoReintroducao> | null | undefined,
): EliminacaoReintroducao {
  const base = eliminacaoPadrao();
  if (!valor) return base;
  const salvos = new Map((valor.suspeitos ?? []).map((s) => [s.id, s]));
  const suspeitos = base.suspeitos.map((candidato) => {
    const salvo = salvos.get(candidato.id);
    return salvo
      ? {
          ...candidato,
          nome: salvo.nome || candidato.nome,
          termos: salvo.termos ?? candidato.termos,
          selecionado: Boolean(salvo.selecionado),
          observacao: salvo.observacao ?? "",
        }
      : candidato;
  });
  for (const salvo of valor.suspeitos ?? []) {
    if (salvo && salvo.nome && !suspeitos.some((s) => s.id === salvo.id)) {
      suspeitos.push({
        id: salvo.id || `suspeito-${suspeitos.length + 1}`,
        nome: salvo.nome,
        termos: salvo.termos ?? salvo.nome,
        selecionado: Boolean(salvo.selecionado),
        observacao: salvo.observacao ?? "",
      });
    }
  }
  return {
    fase: valor.fase ?? base.fase,
    data_inicio: valor.data_inicio ?? "",
    data_revisao: valor.data_revisao ?? "",
    motivo: valor.motivo ?? "",
    suspeitos,
    reintroducoes: (valor.reintroducoes ?? [])
      .filter((registro) => registro && (registro.alimento || registro.data_teste))
      .map((registro, indice) => ({
        id: registro.id || `reintroducao-${indice + 1}`,
        alimento: registro.alimento ?? "",
        data_teste: registro.data_teste ?? "",
        porcao: registro.porcao ?? "",
        sintomas: registro.sintomas ?? "",
        intensidade: registro.intensidade ?? "",
        quando_comecou: registro.quando_comecou ?? "",
        duracao: registro.duracao ?? "",
        decisao: registro.decisao ?? "aguardando",
        data_proxima: registro.data_proxima ?? "",
        observacao: registro.observacao ?? "",
      })),
    rotacao_proteinas: {
      selecionadas: valor.rotacao_proteinas?.selecionadas ?? [],
      observacao: valor.rotacao_proteinas?.observacao ?? "",
    },
    // Orientação salva vale mesmo vazia: ela pode ter apagado a sugestão.
    orientacoes_base: valor.orientacoes_base
      ? { ...ORIENTACOES_BASE_SUGERIDAS, ...valor.orientacoes_base }
      : base.orientacoes_base,
    observacao: valor.observacao ?? "",
  };
}

export function normalizarPlano(
  valor: Partial<PlanoAlimentarSalvo> | null | undefined,
): PlanoAlimentarSalvo {
  const base = planoVazio();
  if (!valor) return base;
  return {
    versao: valor.versao ?? 1,
    atualizado_em: valor.atualizado_em ?? base.atualizado_em,
    anamnese: { ...ANAMNESE_ALIMENTAR_VAZIA, ...(valor.anamnese ?? {}) },
    refeicoes:
      valor.refeicoes && valor.refeicoes.length
        ? valor.refeicoes.map((refeicao, indice) => ({
            id: refeicao.id || `refeicao-${indice + 1}`,
            nome: refeicao.nome || `Refeição ${indice + 1}`,
            horario: refeicao.horario ?? "",
            itens: (refeicao.itens ?? []).filter(
              (item) => item && item.nome && Number(item.gramas) > 0,
            ),
          }))
        : base.refeicoes,
    observacoes: valor.observacoes ?? "",
    modo: valor.modo ?? "usual",
    eliminacao: normalizarEliminacao(valor.eliminacao),
    meta: { ...META_PLANO_VAZIA, ...(valor.meta ?? {}) },
    geracao: valor.geracao ?? null,
  };
}

/** Busca por nome/preparação/categoria, sem acento; termos todos. */
export function buscarAlimentos(
  alimentos: Alimento[],
  consulta: string,
  filtros: { categoria?: string; subgrupo?: string; limite?: number } = {},
): Alimento[] {
  const termos = normalizar(consulta).split(/\s+/).filter(Boolean);
  const limite = filtros.limite ?? 30;
  const pontuados: { alimento: Alimento; pontos: number }[] = [];
  for (const alimento of alimentos) {
    if (filtros.categoria && alimento.categoria !== filtros.categoria) continue;
    if (filtros.subgrupo && alimento.subgrupo !== filtros.subgrupo) continue;
    const nome = normalizar(alimento.nome);
    const texto = normalizar(
      `${alimento.nome} ${alimento.preparacao} ${alimento.categoria}`,
    );
    if (termos.length && !termos.every((termo) => texto.includes(termo))) {
      continue;
    }
    let pontos = 0;
    const consultaNorm = normalizar(consulta);
    if (consultaNorm && nome.startsWith(consultaNorm)) pontos += 4;
    if (consultaNorm && nome.includes(consultaNorm)) pontos += 2;
    if (alimento.preparacao === "Cru(a)" || alimento.preparacao === "Não se aplica") {
      pontos += 1;
    }
    pontuados.push({ alimento, pontos });
  }
  return pontuados
    .sort(
      (a, b) =>
        b.pontos - a.pontos ||
        a.alimento.nome.localeCompare(b.alimento.nome, "pt-BR") ||
        a.alimento.preparacao.localeCompare(b.alimento.preparacao, "pt-BR"),
    )
    .slice(0, limite)
    .map((item) => item.alimento);
}

export type TotalNutriente = {
  chave: string;
  rotulo: string;
  unidade: string;
  total: number;
  itensComDado: number;
  itensTotal: number;
};

export const NUTRIENTES_RESUMO = [
  { chave: "energia_kcal", rotulo: "Energia", unidade: "kcal" },
  { chave: "proteina_g", rotulo: "Proteína", unidade: "g" },
  { chave: "carboidrato_g", rotulo: "Carboidrato", unidade: "g" },
  { chave: "lipidios_totais_g", rotulo: "Gorduras totais", unidade: "g" },
  { chave: "fibra_alimentar_total_g", rotulo: "Fibra", unidade: "g" },
] as const;

/**
 * Soma nutrientes dos itens com cobertura declarada: nutriente
 * ausente na tabela (null) não vira zero — conta como item sem dado.
 */
export function somarNutrientes(
  itens: Pick<ItemPlanoAlimentar, "gramas" | "nutrientes_100g">[],
  nutrientes: readonly { chave: string; rotulo: string; unidade: string }[] =
    NUTRIENTES_RESUMO,
): TotalNutriente[] {
  return nutrientes.map((nutriente) => {
    let total = 0;
    let comDado = 0;
    for (const item of itens) {
      const valor = item.nutrientes_100g[nutriente.chave];
      if (valor === null || valor === undefined) continue;
      total += (valor * item.gramas) / 100;
      comDado += 1;
    }
    return {
      chave: nutriente.chave,
      rotulo: nutriente.rotulo,
      unidade: nutriente.unidade,
      total,
      itensComDado: comDado,
      itensTotal: itens.length,
    };
  });
}

export type Substituto = {
  alimento: Alimento;
  gramasEquivalentes: number;
  criterio: string;
  medidaSugerida: string;
};

function textoEvitarContem(nome: string, evitar: string): boolean {
  const evitarNorm = normalizar(evitar);
  if (!evitarNorm) return false;
  const partes = evitarNorm.split(/[,;\n]/).map((p) => p.trim()).filter(Boolean);
  const nomeNorm = normalizar(nome);
  return partes.some(
    (parte) => parte.length >= 3 && nomeNorm.includes(parte),
  );
}

export function suspeitosSelecionados(plano: PlanoAlimentarSalvo): SuspeitoEliminacao[] {
  return plano.eliminacao.suspeitos.filter((suspeito) => suspeito.selecionado);
}

function nomeCasaTermos(nome: string, termos: string): boolean {
  const nomeNorm = normalizar(nome);
  return termos
    .split(/[,;\n]/)
    .map((termo) => normalizar(termo).trim())
    .filter((termo) => termo.length >= 3)
    .some((termo) => nomeNorm.includes(termo));
}

function alimentoLiberado(plano: PlanoAlimentarSalvo, nomeItem: string, suspeito: SuspeitoEliminacao): boolean {
  return plano.eliminacao.reintroducoes.some(
    (registro) =>
      registro.decisao === "liberado_moderado" &&
      registro.alimento.trim() &&
      (normalizar(registro.alimento) === normalizar(suspeito.nome) ||
        nomeCasaTermos(nomeItem, registro.alimento)),
  );
}

export type ItemEmRetirada = {
  refeicao: string;
  item: ItemPlanoAlimentar;
  suspeito: string;
};

/**
 * Itens do plano que casam com suspeito selecionado, para ela
 * conferir e trocar pela substituição — o sistema sinaliza, não
 * apaga nem troca sozinho. Alimento já liberado na reintrodução
 * sai do aviso.
 */
export function itensEmRetirada(plano: PlanoAlimentarSalvo): ItemEmRetirada[] {
  if (plano.modo !== "eliminacao_reintroducao" || plano.eliminacao.fase === "concluido") {
    return [];
  }
  const selecionados = suspeitosSelecionados(plano);
  const conflitos: ItemEmRetirada[] = [];
  for (const refeicao of plano.refeicoes) {
    for (const item of refeicao.itens) {
      for (const suspeito of selecionados) {
        if (nomeCasaTermos(item.nome, suspeito.termos) && !alimentoLiberado(plano, item.nome, suspeito)) {
          conflitos.push({ refeicao: refeicao.nome, item, suspeito: suspeito.nome });
          break;
        }
      }
    }
  }
  return conflitos;
}

/** Termos a evitar nas substituições: aversões + alergias + suspeitos. */
export function termosEvitarDoPlano(plano: PlanoAlimentarSalvo): string {
  const partes = [plano.anamnese.aversoes, plano.anamnese.alergias_intolerancias];
  if (plano.modo === "eliminacao_reintroducao" && plano.eliminacao.fase !== "concluido") {
    for (const suspeito of suspeitosSelecionados(plano)) partes.push(suspeito.termos);
  }
  return partes.filter(Boolean).join(", ");
}

/**
 * Proteínas candidatas à rotação já sem aversões, alergias e
 * suspeitos selecionados — ela marca as que entram.
 */
export function proteinasRotacaoDisponiveis(plano: PlanoAlimentarSalvo): string[] {
  const evitar = termosEvitarDoPlano(plano);
  return PROTEINAS_ROTACAO_CANDIDATAS.filter(
    (proteina) => !textoEvitarContem(proteina, evitar) && !nomeCasaTermos(proteina, evitar),
  );
}

/** Rodízio sugerido e editável: uma fonte principal por dia, em ciclo. */
export function rodizioProteinas(
  selecionadas: string[],
  dias = 7,
): { dia: number; proteina: string }[] {
  const limpas = selecionadas.map((p) => p.trim()).filter(Boolean);
  if (!limpas.length || dias <= 0) return [];
  return Array.from({ length: dias }, (_, indice) => ({
    dia: indice + 1,
    proteina: limpas[indice % limpas.length],
  }));
}

/**
 * Avisos suaves da reintrodução um a um — sinaliza, nunca bloqueia:
 * dois testes no mesmo dia, teste novo com anterior ainda sem
 * sintomas/decisão registrados, registro sem data.
 */
export function avisosReintroducao(registros: RegistroReintroducao[]): string[] {
  const avisos: string[] = [];
  const porData = new Map<string, string[]>();
  for (const registro of registros) {
    if (!registro.alimento.trim()) continue;
    if (!registro.data_teste) {
      avisos.push(`"${registro.alimento}" está sem data de teste registrada.`);
      continue;
    }
    porData.set(registro.data_teste, [
      ...(porData.get(registro.data_teste) ?? []),
      registro.alimento,
    ]);
  }
  for (const [data, alimentos] of porData) {
    if (alimentos.length > 1) {
      avisos.push(
        `Dois ou mais testes na mesma data (${formatarDataCurta(data)}: ${alimentos.join(", ")}) — a ideia é um alimento por vez para saber quem causou sintoma.`,
      );
    }
  }
  const ordenados = [...registros]
    .filter((r) => r.alimento.trim() && r.data_teste)
    .sort((a, b) => a.data_teste.localeCompare(b.data_teste));
  for (let i = 0; i < ordenados.length - 1; i++) {
    const atual = ordenados[i];
    if (!atual.sintomas.trim() && atual.decisao === "aguardando") {
      avisos.push(
        `"${atual.alimento}" (${formatarDataCurta(atual.data_teste)}) ainda está sem sintomas/decisão registrados e já há teste seguinte — registrar antes de seguir ajuda a leitura.`,
      );
    }
  }
  return avisos;
}

export function formatarDataCurta(dataIso: string): string {
  const partes = dataIso.split("-");
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : dataIso;
}

/**
 * Hidratação candidata a partir do peso, só como ponto de partida
 * editável para ela combinar — não é meta nem prescrição.
 */
export function hidratacaoCandidata(pesoKg: number): { minimoMl: number; maximoMl: number; rotulo: string } | null {
  if (!(pesoKg > 0)) return null;
  return {
    minimoMl: Math.round(pesoKg * 35),
    maximoMl: Math.round(pesoKg * 50),
    rotulo:
      "Faixa candidata de hidratação a partir do peso (35–50 ml/kg/dia) — sugestão para você ajustar por sede, clima, atividade e rotina, não é regra.",
  };
}

/**
 * Substitutos do mesmo subgrupo com porção equivalente calculada.
 * Folhosos: mesma porção em gramas. Demais: equivalência pelo
 * nutriente do critério (proteína/carboidrato/energia). Sem dado
 * do nutriente, o substituto não entra — nada é chutado.
 */
export function substitutosEquivalentes(
  alimentos: Alimento[],
  original: Pick<Alimento, "id" | "nome" | "categoria" | "subgrupo" | "nutrientes_100g">,
  gramas: number,
  opcoes: { evitar?: string; limite?: number } = {},
): Substituto[] {
  const criterio = CRITERIO_SUBGRUPO[original.subgrupo] ?? CRITERIO_SUBGRUPO.outros;
  const limite = opcoes.limite ?? 8;
  const resultados: Substituto[] = [];
  const valorOriginal = criterio.nutriente
    ? original.nutrientes_100g[criterio.nutriente]
    : null;
  if (criterio.nutriente && (valorOriginal === null || valorOriginal === undefined)) {
    return [];
  }
  const alvo = criterio.nutriente
    ? ((valorOriginal as number) * gramas) / 100
    : gramas;

  const candidatos = alimentos
    .filter((alimento) => alimento.id !== original.id)
    .filter((alimento) =>
      original.subgrupo === "outros"
        ? alimento.categoria === original.categoria
        : alimento.subgrupo === original.subgrupo,
    )
    .filter((alimento) => normalizar(alimento.nome) !== normalizar(original.nome))
    .filter((alimento) => !textoEvitarContem(alimento.nome, opcoes.evitar ?? ""))
    .sort((a, b) => {
      const prep = (x: Alimento) =>
        x.preparacao === "Cru(a)" || x.preparacao === "Não se aplica" ? 0 : 1;
      return (
        prep(a) - prep(b) ||
        a.nome.localeCompare(b.nome, "pt-BR") ||
        a.preparacao.localeCompare(b.preparacao, "pt-BR")
      );
    });

  const nomesVistos = new Set<string>();
  for (const candidato of candidatos) {
    const nomeNorm = normalizar(candidato.nome);
    if (nomesVistos.has(nomeNorm)) continue;
    let gramasEquivalentes: number;
    if (!criterio.nutriente) {
      gramasEquivalentes = gramas;
    } else {
      const valor = candidato.nutrientes_100g[criterio.nutriente];
      if (valor === null || valor === undefined || valor <= 0) continue;
      gramasEquivalentes = (alvo * 100) / valor;
    }
    if (!Number.isFinite(gramasEquivalentes) || gramasEquivalentes <= 0) continue;
    // Porção absurda não ajuda o paciente: fora da faixa, não lista.
    if (gramasEquivalentes < 5 || gramasEquivalentes > 600) continue;
    nomesVistos.add(nomeNorm);
    const medida = candidato.medidas_caseiras[0];
    const medidaSugerida = medida
      ? `≈ ${(gramasEquivalentes / medida.gramas).toLocaleString("pt-BR", {
          maximumFractionDigits: 1,
        })} × ${medida.medida} (${medida.gramas} g)`
      : "";
    resultados.push({
      alimento: candidato,
      gramasEquivalentes: Math.round(gramasEquivalentes),
      criterio: criterio.rotulo,
      medidaSugerida,
    });
    if (resultados.length >= limite) break;
  }
  return resultados;
}

export type ItemListaCompras = {
  nome: string;
  subgrupo: string;
  gramasDia: number;
  gramasSemana: number;
  refeicoes: string[];
};

/**
 * Lista de compras do plano: soma por alimento, dia e semana.
 * No modo eliminação, item em retirada (suspeito selecionado e
 * ainda não liberado) fica fora da lista.
 */
export function listaDeCompras(plano: PlanoAlimentarSalvo): ItemListaCompras[] {
  const emRetirada = new Set(itensEmRetirada(plano).map((conflito) => conflito.item.id));
  const mapa = new Map<string, ItemListaCompras>();
  for (const refeicao of plano.refeicoes) {
    for (const item of refeicao.itens) {
      if (emRetirada.has(item.id)) continue;
      const chave = normalizar(item.nome);
      const atual = mapa.get(chave) ?? {
        nome: item.nome,
        subgrupo: item.subgrupo,
        gramasDia: 0,
        gramasSemana: 0,
        refeicoes: [],
      };
      atual.gramasDia += item.gramas;
      if (!atual.refeicoes.includes(refeicao.nome)) {
        atual.refeicoes.push(refeicao.nome);
      }
      mapa.set(chave, atual);
    }
  }
  const ordem = (subgrupo: string) => {
    const indice = (ORDEM_SUBGRUPOS as readonly string[]).indexOf(subgrupo);
    return indice === -1 ? ORDEM_SUBGRUPOS.length : indice;
  };
  return [...mapa.values()]
    .map((item) => ({ ...item, gramasSemana: item.gramasDia * 7 }))
    .sort(
      (a, b) =>
        ordem(a.subgrupo) - ordem(b.subgrupo) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );
}

function formatar(valor: number, casas = 0): string {
  return valor.toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

const ROTULO_ORIGEM: Record<OrigemItemPlano, string> = {
  usual: "alimento usual",
  adicao_viavel: "adição viável gradual — sugestão",
  ajuste: "ajuste combinado",
};

/**
 * Bloco eliminação/reintrodução do texto do relatório: limpo para
 * o PDF (sem fonte, sem aviso técnico), só o combinado e o
 * registrado. Vazio fora do modo eliminação.
 */
export function textoEliminacaoReintroducao(plano: PlanoAlimentarSalvo): string {
  if (plano.modo !== "eliminacao_reintroducao") return "";
  const elim = plano.eliminacao;
  const selecionados = suspeitosSelecionados(plano);
  const linhas: string[] = ["", "Eliminação e reintrodução de alimentos:"];
  linhas.push(
    `- ${ROTULOS_FASE_ELIMINACAO[elim.fase]}${elim.data_inicio ? `, desde ${formatarDataCurta(elim.data_inicio)}` : ""}${elim.data_revisao ? `; revisão combinada para ${formatarDataCurta(elim.data_revisao)}` : ""}.`,
  );
  if (elim.motivo.trim()) linhas.push(`- Motivo registrado: ${elim.motivo.trim()}.`);
  if (selecionados.length) {
    linhas.push(
      `- Alimentos em retirada neste período: ${selecionados
        .map((s) => `${s.nome}${s.observacao.trim() ? ` (${s.observacao.trim()})` : ""}`)
        .join("; ")}.`,
    );
    linhas.push(
      "- A lista de compras deste plano já vem sem os itens em retirada; nas refeições, usar as substituições combinadas.",
    );
  }
  const registros = [...elim.reintroducoes]
    .filter((registro) => registro.alimento.trim())
    .sort((a, b) => (a.data_teste || "9999").localeCompare(b.data_teste || "9999"));
  if (registros.length) {
    linhas.push("- Reintrodução, um alimento por vez, com registro de sintomas:");
    for (const registro of registros) {
      const detalhes = [
        registro.data_teste ? formatarDataCurta(registro.data_teste) : "sem data registrada",
        registro.porcao.trim() ? `porção: ${registro.porcao.trim()}` : "",
        registro.sintomas.trim()
          ? `sintomas: ${registro.sintomas.trim()}${registro.intensidade ? ` (${registro.intensidade})` : ""}`
          : "sintomas: nenhum registrado até aqui",
        registro.quando_comecou.trim() ? `começou ${registro.quando_comecou.trim()}` : "",
        registro.duracao.trim() ? `duração: ${registro.duracao.trim()}` : "",
        `decisão: ${ROTULOS_DECISAO_REINTRODUCAO[registro.decisao]}`,
        registro.data_proxima ? `próxima data combinada: ${formatarDataCurta(registro.data_proxima)}` : "",
        registro.observacao.trim(),
      ].filter(Boolean);
      linhas.push(`  - ${registro.alimento.trim()} — ${detalhes.join("; ")}.`);
    }
  } else if (elim.fase === "reintroducao") {
    linhas.push(
      "- Reintrodução um alimento por vez: testar, observar e anotar sintomas e data antes do próximo alimento.",
    );
  }
  const rotacao = elim.rotacao_proteinas.selecionadas.filter(Boolean);
  if (rotacao.length) {
    const rodizio = rodizioProteinas(rotacao)
      .map((dia) => `dia ${dia.dia}: ${dia.proteina.toLowerCase()}`)
      .join(" · ");
    linhas.push(
      `- Rotação de proteínas combinada: ${rotacao.join(", ")}. Rodízio sugerido da semana (ajustável): ${rodizio}.${elim.rotacao_proteinas.observacao.trim() ? ` ${elim.rotacao_proteinas.observacao.trim()}` : ""}`,
    );
  }
  const orientacoes: [string, string][] = [
    ["Hidratação", elim.orientacoes_base.hidratacao],
    ["Sono", elim.orientacoes_base.sono],
    ["Janela alimentar", elim.orientacoes_base.janela_alimentar],
    ["Comida de verdade", elim.orientacoes_base.comida_de_verdade],
    ["Outras orientações", elim.orientacoes_base.outras],
  ];
  const preenchidas = orientacoes.filter(([, texto]) => texto.trim());
  if (preenchidas.length) {
    linhas.push("- Orientações de base combinadas:");
    for (const [rotulo, texto] of preenchidas) {
      linhas.push(`  - ${rotulo}: ${texto.trim()}`);
    }
  }
  if (elim.observacao.trim()) linhas.push(`- Observação: ${elim.observacao.trim()}`);
  linhas.push(
    "- Alimento com alergia conhecida só volta na reintrodução combinada e registrada na consulta.",
  );
  return linhas.join("\n");
}

/**
 * Texto da seção Plano alimentar do relatório modelo, a partir do
 * plano montado. Editável depois; sem meta calórica automática.
 */
export function textoPlanoAlimentar(
  plano: PlanoAlimentarSalvo | null | undefined,
  substitutosPorItem: Record<string, string[]> = {},
): string {
  const normalizado = normalizarPlano(plano);
  const comItens = normalizado.refeicoes.filter((r) => r.itens.length);
  const blocoEliminacao = textoEliminacaoReintroducao(normalizado);
  if (!comItens.length && !blocoEliminacao) return "";
  const linhas: string[] = [];
  linhas.push(
    "Plano montado a partir dos alimentos usuais, com adições viáveis graduais e substituições por subgrupo, em porção equivalente.",
  );
  for (const refeicao of comItens) {
    linhas.push("", `${refeicao.nome}${refeicao.horario ? ` (${refeicao.horario})` : ""}:`);
    for (const item of refeicao.itens) {
      const medida = item.medida_caseira ? ` — ${item.medida_caseira}` : "";
      linhas.push(
        `- ${item.nome}${item.preparacao && item.preparacao !== "Não se aplica" ? ` (${item.preparacao.toLowerCase()})` : ""}: ${formatar(item.gramas)} g${medida} [${ROTULO_ORIGEM[item.origem]}]${item.observacao ? ` — ${item.observacao}` : ""}`,
      );
      const substitutos = substitutosPorItem[item.id] ?? item.substituicoes;
      if (substitutos?.length) {
        linhas.push(`  Substituições: ${substitutos.join("; ")}.`);
      }
    }
    const totais = somarNutrientes(refeicao.itens);
    linhas.push(
      `  Soma da refeição: ${totais
        .map(
          (t) =>
            `${t.rotulo.toLowerCase()} ${formatar(t.total, t.chave === "energia_kcal" ? 0 : 1)} ${t.unidade}${t.itensComDado < t.itensTotal ? ` (calculado sobre ${t.itensComDado} de ${t.itensTotal} itens)` : ""}`,
        )
        .join(" · ")}.`,
    );
  }
  const todos = comItens.flatMap((r) => r.itens);
  if (todos.length) {
    const totaisDia = somarNutrientes(todos);
    linhas.push(
      "",
      `Soma do dia (base IBGE POF 2008-2009, por 100 g): ${totaisDia
        .map(
          (t) =>
            `${t.rotulo.toLowerCase()} ${formatar(t.total, t.chave === "energia_kcal" ? 0 : 1)} ${t.unidade}${t.itensComDado < t.itensTotal ? ` (cobertura ${t.itensComDado}/${t.itensTotal} itens)` : ""}`,
        )
        .join(" · ")}. Nutriente ausente na tabela não é zero.`,
    );
  }
  const compras = listaDeCompras(normalizado);
  if (compras.length) {
    linhas.push("", "Lista de compras (semana, a partir do plano de 1 dia):");
    for (const item of compras) {
      linhas.push(
        `- ${item.nome}: ${formatar(item.gramasSemana)} g/semana (${formatar(item.gramasDia)} g/dia)`,
      );
    }
  }
  if (blocoEliminacao) linhas.push(blocoEliminacao);
  if (normalizado.observacoes.trim()) {
    linhas.push("", `Observações: ${normalizado.observacoes.trim()}`);
  }
  const meta = normalizado.meta;
  const partesMeta = [
    meta.energia_kcal.trim() ? `energia ${meta.energia_kcal.trim()} kcal/dia` : "",
    meta.proteina_g.trim() ? `proteína ${meta.proteina_g.trim()} g/dia` : "",
    meta.carboidrato_g.trim() ? `carboidrato ${meta.carboidrato_g.trim()} g/dia` : "",
    meta.observacao.trim(),
  ].filter(Boolean);
  linhas.push(
    "",
    partesMeta.length
      ? `Meta combinada na consulta: ${partesMeta.join(" · ")}.`
      : "Plano simples, sem meta fechada. Sem meta calórica automática: a meta de energia/macros é definida e ajustada na consulta, conforme a evolução.",
  );
  return linhas.join("\n");
}

/**
 * TMB opcional, só como cálculo candidato rotulado (Mifflin-St Jeor
 * do kit de cálculo dela). Não vira meta sem decisão dela.
 */
export function tmbCandidata(params: {
  sexo: string | null | undefined;
  pesoKg: number;
  alturaCm: number;
  idadeAnos: number;
}): { valor: number; rotulo: string } | null {
  const { pesoKg, alturaCm, idadeAnos } = params;
  if (!(pesoKg > 0 && alturaCm > 0 && idadeAnos > 0)) return null;
  const sexo = normalizar(params.sexo ?? "");
  const base = 10 * pesoKg + 6.25 * alturaCm - 5 * idadeAnos;
  const valor = sexo.startsWith("f") ? base - 161 : sexo.startsWith("m") ? base + 5 : null;
  if (valor === null) return null;
  return {
    valor: Math.round(valor),
    rotulo:
      "TMB candidata (Mifflin-St Jeor, do kit de cálculo) — só cálculo opcional, não é meta sem sua decisão com fonte.",
  };
}

/**
 * Gerador de plano simples (30/12/2026): a Lucimar pediu que o
 * sistema monte um plano com o que já temos hoje e depois ela
 * personaliza. Regras sobre a base IBGE POF: alimentos usuais da
 * anamnese primeiro, adições viáveis depois, candidatos simples
 * por refeição na ordem normal do dia; objetivos, queixas e
 * marcadores alterados ajustam escolhas e porções; aversões,
 * alergias e suspeitos em retirada ficam fora. Sem meta
 * inventada: o plano nasce sem meta fechada e o campo de meta é
 * dela. Tudo editável depois, item a item.
 */
export type ContextoGeracaoPlano = {
  objetivos?: string[];
  queixas?: string;
  marcadoresAlterados?: string[];
};

type SlotPlano = {
  refeicao: string;
  subgrupo: string;
  gramas: number;
  candidatos: string[];
  motivo?: string;
};

const SLOTS_PLANO_SIMPLES: SlotPlano[] = [
  { refeicao: "Café da manhã", subgrupo: "carboidratos", gramas: 50, candidatos: ["pao integral", "tapioca", "cuscuz", "aveia em flocos", "pao"] },
  { refeicao: "Café da manhã", subgrupo: "proteinas", gramas: 100, candidatos: ["ovo de galinha", "iogurte natural", "queijo", "leite de vaca"] },
  { refeicao: "Café da manhã", subgrupo: "frutas", gramas: 100, candidatos: ["banana", "mamao", "maca", "laranja"] },
  { refeicao: "Lanche da manhã", subgrupo: "frutas", gramas: 100, candidatos: ["maca", "banana", "laranja", "mamao"] },
  { refeicao: "Almoço", subgrupo: "carboidratos", gramas: 120, candidatos: ["arroz integral", "arroz (polido", "batata", "mandioca", "quinoa"] },
  { refeicao: "Almoço", subgrupo: "leguminosas", gramas: 90, candidatos: ["feijao (preto", "lentilha", "feijao"] },
  { refeicao: "Almoço", subgrupo: "proteinas", gramas: 120, candidatos: ["file de frango", "peixe", "carne bovina", "ovo de galinha", "tofu"] },
  { refeicao: "Almoço", subgrupo: "folhosos", gramas: 30, candidatos: ["alface", "couve", "rucula", "agriao"] },
  { refeicao: "Almoço", subgrupo: "gorduras", gramas: 10, candidatos: ["azeite de oliva"] },
  { refeicao: "Lanche da tarde", subgrupo: "laticinios", gramas: 170, candidatos: ["iogurte natural", "leite de vaca", "queijo"] },
  { refeicao: "Lanche da tarde", subgrupo: "frutas", gramas: 100, candidatos: ["banana", "maca", "mamao", "laranja"] },
  { refeicao: "Jantar", subgrupo: "proteinas", gramas: 120, candidatos: ["peixe", "file de frango", "ovo de galinha", "carne bovina", "tofu"] },
  { refeicao: "Jantar", subgrupo: "carboidratos", gramas: 100, candidatos: ["batata", "arroz integral", "arroz (polido", "mandioca", "quinoa"] },
  { refeicao: "Jantar", subgrupo: "folhosos", gramas: 30, candidatos: ["couve", "alface", "rucula", "agriao"] },
  { refeicao: "Jantar", subgrupo: "gorduras", gramas: 10, candidatos: ["azeite de oliva"] },
];

const EVITAR_GERADOR =
  "refrigerante, suco artificial, achocolatado, leite condensado, salsicha, presunto, mortadela, bacon, linguiça, nuggets, miojo, biscoito recheado, salgadinho, fritura";

function tokensTexto(texto: string): string[] {
  return normalizar(texto)
    .split(/[,;\n]/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);
}

function casaToken(nome: string, tokens: string[]): boolean {
  const nomeNorm = normalizar(nome);
  return tokens.some((token) => nomeNorm.includes(token) || token.includes(nomeNorm));
}

export function gerarPlanoSimples(
  alimentos: Alimento[],
  planoAtual: PlanoAlimentarSalvo | null | undefined,
  contexto: ContextoGeracaoPlano = {},
): PlanoAlimentarSalvo {
  const plano = normalizarPlano(planoAtual);
  const evitar = [termosEvitarDoPlano(plano), EVITAR_GERADOR].filter(Boolean).join(", ");
  const usuais = tokensTexto(plano.anamnese.alimentos_frequentes);
  const adicoes = tokensTexto(plano.anamnese.adicoes_possiveis);
  const gostos = tokensTexto(plano.anamnese.gostos);
  const objetivos = contexto.objetivos ?? [];
  const marcadores = contexto.marcadoresAlterados ?? [];
  const sinais = normalizar(
    [objetivos.join(" "), contexto.queixas ?? "", marcadores.join(" "), plano.anamnese.objetivo].join(" "),
  );
  const tem = (...termos: string[]) => termos.some((t) => sinais.includes(normalizar(t)));
  const glicemico = tem("controle glicemico", "glicose", "glicemia", "hemoglobina glicada", "hba1c", "triglicer", "insulina");
  const perdaPeso = tem("perda de peso", "emagrec");
  const ganhoMassa = tem("ganho de massa", "definicao muscular", "performance", "massa magra");
  const intestinal = tem("saude intestinal", "intestino", "constipacao", "prisao de ventre", "distensao", "disbiose");
  const cardiovascular = tem("cardiovascular", "colesterol", "ldl", "triglicer");
  const ferroBaixo = tem("ferritina", "ferro", "anemia", "hemoglobina baixa");

  const notas: string[] = [
    "Plano simples montado pelo sistema a partir dos alimentos usuais e da base IBGE POF — personalize porções, trocas e horários na consulta.",
  ];
  if (glicemico) notas.push("Controle glicêmico no foco: carboidratos integrais e leguminosas nas refeições principais, fruta inteira nos lanches, sem açúcar e suco no plano.");
  if (perdaPeso) notas.push("Perda de peso no foco: porções de carboidrato mais enxutas, proteína e folhosos mantidos para saciedade.");
  if (ganhoMassa) notas.push("Massa magra/performance no foco: proteína em todas as refeições principais e porções de carboidrato maiores.");
  if (intestinal) notas.push("Saúde intestinal no foco: fibra diária de leguminosas, fruta, folhosos e aveia quando couber; água ao longo do dia.");
  if (cardiovascular) notas.push("Saúde cardiovascular no foco: peixe, azeite e aveia entram como candidatos; fritura e embutidos ficam fora.");
  if (ferroBaixo) notas.push("Ferro em atenção: fonte de ferro no almoço acompanhada de fruta cítrica no dia, para ajudar a absorção.");
  if (plano.modo === "eliminacao_reintroducao") notas.push("Modo eliminação/reintrodução ativo: suspeitos em retirada ficaram fora do plano gerado.");

  const usados = new Map<string, number>();
  const escolher = (slot: SlotPlano): { alimento: Alimento; origem: OrigemItemPlano } | null => {
    const candidatos = alimentos.filter(
      (a) =>
        a.subgrupo === slot.subgrupo &&
        !textoEvitarContem(a.nome, evitar) &&
        !/organico|light|diet/.test(normalizar(a.nome)),
    );
    const pontuar = (a: Alimento): number => {
      const nome = normalizar(a.nome);
      const prep = normalizar(a.preparacao);
      let pontos = 0;
      const indiceCandidato = slot.candidatos.findIndex((c) => nome.includes(normalizar(c)));
      if (indiceCandidato >= 0) pontos += 100 - indiceCandidato * 8;
      if (casaToken(a.nome, usuais)) pontos += 60;
      if (casaToken(a.nome, adicoes)) pontos += 35;
      if (casaToken(a.nome, gostos)) pontos += 20;
      if (/cozido|grelhado|assado|ensopado|refogado/.test(prep)) pontos += 12;
      if (prep === "nao se aplica" || prep === "cru(a)") pontos += 8;
      if (/frito|empanado|manteiga|alho e oleo|molho/.test(prep)) pontos -= 30;
      if (glicemico && /integral|aveia|lentilha|feijao/.test(nome)) pontos += 15;
      if (cardiovascular && /peixe|sardinha|atum|aveia|azeite/.test(nome)) pontos += 15;
      if (intestinal && /aveia|feijao|lentilha|couve|mamao/.test(nome)) pontos += 10;
      pontos -= (usados.get(nome) ?? 0) * 25;
      // Nome curto e simples tende a ser o alimento básico da base.
      pontos -= Math.min(15, a.nome.length / 4);
      return pontos;
    };
    const ordenados = candidatos
      .map((a) => ({ a, pontos: pontuar(a) }))
      .filter((x) => x.pontos > 40)
      .sort((x, y) => y.pontos - x.pontos);
    const escolhido = ordenados[0]?.a;
    if (!escolhido) return null;
    usados.set(normalizar(escolhido.nome), (usados.get(normalizar(escolhido.nome)) ?? 0) + 1);
    const origem: OrigemItemPlano = casaToken(escolhido.nome, usuais)
      ? "usual"
      : casaToken(escolhido.nome, adicoes)
        ? "adicao_viavel"
        : "ajuste";
    return { alimento: escolhido, origem };
  };

  const refeicoes: RefeicaoPlano[] = REFEICOES_PADRAO.map((nome, indice) => ({
    id: plano.refeicoes.find((r) => r.nome === nome)?.id ?? `refeicao-${indice + 1}`,
    nome,
    horario: plano.refeicoes.find((r) => r.nome === nome)?.horario ?? "",
    itens: [],
  }));
  const porNome = new Map(refeicoes.map((r) => [r.nome, r]));

  let contador = 0;
  for (const slot of SLOTS_PLANO_SIMPLES) {
    const escolha = escolher(slot);
    if (!escolha) continue;
    let gramas = slot.gramas;
    if (slot.subgrupo === "carboidratos" && perdaPeso) gramas = Math.round(gramas * 0.8);
    if (slot.subgrupo === "carboidratos" && ganhoMassa) gramas = Math.round(gramas * 1.3);
    if (slot.subgrupo === "proteinas" && ganhoMassa) gramas = Math.round(gramas * 1.25);
    const medida = escolha.alimento.medidas_caseiras[0];
    contador += 1;
    const item: ItemPlanoAlimentar = {
      id: `gerado-${contador}`,
      alimento_id: escolha.alimento.id,
      nome: escolha.alimento.nome,
      preparacao: escolha.alimento.preparacao,
      categoria: escolha.alimento.categoria,
      subgrupo: escolha.alimento.subgrupo,
      gramas,
      medida_caseira: medida
        ? `≈ ${(gramas / medida.gramas).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} × ${medida.medida}`
        : "",
      origem: escolha.origem,
      observacao: "",
      nutrientes_100g: escolha.alimento.nutrientes_100g,
      substituicoes: substitutosEquivalentes(alimentos, escolha.alimento, gramas, {
        evitar,
        limite: 3,
      }).map(
        (s) =>
          `${s.alimento.nome}: ${formatar(s.gramasEquivalentes)} g${s.medidaSugerida ? ` (${s.medidaSugerida})` : ""}`,
      ),
    };
    porNome.get(slot.refeicao)?.itens.push(item);
  }

  // Ceia só quando faz sentido: usual declarado ou ganho de massa.
  if (ganhoMassa || /ceia/.test(normalizar(plano.anamnese.refeicoes_usuais))) {
    const escolha = escolher({
      refeicao: "Ceia",
      subgrupo: "laticinios",
      gramas: 170,
      candidatos: ["iogurte natural", "leite de vaca", "queijo"],
    });
    if (escolha) {
      contador += 1;
      porNome.get("Ceia")?.itens.push({
        id: `gerado-${contador}`,
        alimento_id: escolha.alimento.id,
        nome: escolha.alimento.nome,
        preparacao: escolha.alimento.preparacao,
        categoria: escolha.alimento.categoria,
        subgrupo: escolha.alimento.subgrupo,
        gramas: 170,
        medida_caseira: "",
        origem: escolha.origem,
        observacao: "",
        nutrientes_100g: escolha.alimento.nutrientes_100g,
        substituicoes: substitutosEquivalentes(alimentos, escolha.alimento, 170, {
          evitar,
          limite: 3,
        }).map((s) => `${s.alimento.nome}: ${formatar(s.gramasEquivalentes)} g`),
      });
    }
  }

  return {
    ...plano,
    atualizado_em: new Date().toISOString(),
    refeicoes,
    geracao: {
      gerado_em: new Date().toISOString(),
      objetivos,
      queixas: contexto.queixas ?? "",
      marcadores_alterados: marcadores,
      notas,
    },
  };
}
