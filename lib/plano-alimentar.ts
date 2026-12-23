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
  nutrientes_100g: Record<string, number | null>;
};

export type RefeicaoPlano = {
  id: string;
  nome: string;
  horario: string;
  itens: ItemPlanoAlimentar[];
};

export type PlanoAlimentarSalvo = {
  versao: number;
  atualizado_em: string;
  anamnese: AnamneseAlimentar;
  refeicoes: RefeicaoPlano[];
  observacoes: string;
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

/** Lista de compras do plano: soma por alimento, dia e semana. */
export function listaDeCompras(plano: PlanoAlimentarSalvo): ItemListaCompras[] {
  const mapa = new Map<string, ItemListaCompras>();
  for (const refeicao of plano.refeicoes) {
    for (const item of refeicao.itens) {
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
 * Texto da seção Plano alimentar do relatório modelo, a partir do
 * plano montado. Editável depois; sem meta calórica automática.
 */
export function textoPlanoAlimentar(
  plano: PlanoAlimentarSalvo | null | undefined,
  substitutosPorItem: Record<string, string[]> = {},
): string {
  const normalizado = normalizarPlano(plano);
  const comItens = normalizado.refeicoes.filter((r) => r.itens.length);
  if (!comItens.length) return "";
  const linhas: string[] = [];
  const anamnese = normalizado.anamnese;
  if (anamnese.objetivo.trim()) {
    linhas.push(`Objetivo registrado: ${anamnese.objetivo.trim()}.`);
  }
  linhas.push(
    "Plano montado a partir dos alimentos usuais, com adições viáveis graduais e substituições por subgrupo (porção equivalente e critério ao lado).",
  );
  for (const refeicao of comItens) {
    linhas.push("", `${refeicao.nome}${refeicao.horario ? ` (${refeicao.horario})` : ""}:`);
    for (const item of refeicao.itens) {
      const medida = item.medida_caseira ? ` — ${item.medida_caseira}` : "";
      linhas.push(
        `- ${item.nome}${item.preparacao && item.preparacao !== "Não se aplica" ? ` (${item.preparacao.toLowerCase()})` : ""}: ${formatar(item.gramas)} g${medida} [${ROTULO_ORIGEM[item.origem]}]${item.observacao ? ` — ${item.observacao}` : ""}`,
      );
      const substitutos = substitutosPorItem[item.id];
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
  const compras = listaDeCompras(normalizado);
  if (compras.length) {
    linhas.push("", "Lista de compras (semana, a partir do plano de 1 dia):");
    for (const item of compras) {
      linhas.push(
        `- ${item.nome}: ${formatar(item.gramasSemana)} g/semana (${formatar(item.gramasDia)} g/dia)`,
      );
    }
  }
  if (normalizado.observacoes.trim()) {
    linhas.push("", `Observações: ${normalizado.observacoes.trim()}`);
  }
  linhas.push(
    "",
    "Sem meta calórica automática: qualquer meta de energia/macros é decisão da profissional, com fonte, registrada à parte.",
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
