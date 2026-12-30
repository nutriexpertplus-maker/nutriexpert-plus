import { SECOES_ANAMNESE, textoResposta, type AnamneseCompletaDados } from "@/lib/anamnese";
import { normalizar } from "@/lib/texto";

/**
 * Ciclo menstrual na análise laboratorial — decisão da proprietária
 * (17/12/2026), a partir da ilustração do ciclo hormonal feminino que
 * ela enviou como referência (fases de um ciclo médio de 28 dias:
 * Menstrual 1–5, Folicular 6–13, Ovulatória ~14, Lútea 15–28).
 *
 * Regras:
 * - para paciente do sexo feminino, informar a data da última
 *   menstruação (DUM) é obrigatório para concluir a análise — ou
 *   marcar "já fez menopausa"; "não se aplica" existe só para não
 *   travar casos como histerectomia, e fica registrado como tal;
 * - o dia do ciclo na coleta é coleta − DUM + 1, e a fase segue a
 *   ilustração; acima do dia 28 o sistema mostra o dia e avisa ciclo
 *   longo/atraso, sem inventar fase;
 * - os textos de contexto por fase são síntese própria do que sobe e
 *   desce em cada fase — nunca faixa funcional inventada por fase.
 * - lote Pujol (30/12/2026, aprovado): estradiol, FSH, LH e
 *   testosterona livre ganharam faixa integrativa provisória por
 *   fase/menopausa, resolvida a partir deste contexto (DUM). Sem
 *   fase conhecida, a faixa por fase não governa.
 */

export type FaseCicloId = "menstrual" | "folicular" | "ovulatoria" | "lutea";

export type FaseCiclo = {
  id: FaseCicloId;
  rotulo: string;
  dias: string;
  inicio: number;
  fim: number;
  /** Síntese própria do movimento hormonal esperado na fase. */
  contexto: string;
};

export const FASES_CICLO: FaseCiclo[] = [
  {
    id: "menstrual",
    rotulo: "Menstrual",
    dias: "Dias 1–5",
    inicio: 1,
    fim: 5,
    contexto:
      "Estradiol e progesterona estão baixos, no início do ciclo; o FSH começa a recrutar os folículos. É a fase da descamação do endométrio (menstruação).",
  },
  {
    id: "folicular",
    rotulo: "Folicular",
    dias: "Dias 6–13",
    inicio: 6,
    fim: 13,
    contexto:
      "O estradiol sobe progressivamente com o crescimento do folículo e prepara o endométrio; a progesterona ainda está baixa, pois o corpo lúteo só se forma depois da ovulação.",
  },
  {
    id: "ovulatoria",
    rotulo: "Ovulatória",
    dias: "≈ Dia 14",
    inicio: 14,
    fim: 14,
    contexto:
      "Pico de LH (com leve pico de FSH), que desencadeia a ovulação; o estradiol atinge o pico imediatamente antes e a progesterona começa a subir em seguida.",
  },
  {
    id: "lutea",
    rotulo: "Lútea",
    dias: "Dias 15–28",
    inicio: 15,
    fim: 28,
    contexto:
      "Predomínio da progesterona produzida pelo corpo lúteo, com o estradiol em nível intermediário; se não houver gestação, os dois caem no final da fase e o ciclo recomeça.",
  },
];

export function faseDoDia(diaCiclo: number): FaseCiclo | null {
  return FASES_CICLO.find((fase) => diaCiclo >= fase.inicio && diaCiclo <= fase.fim) ?? null;
}

export type SituacaoCiclo = "dum" | "menopausa" | "nao_aplica";

/**
 * Contexto do ciclo gravado junto da análise. Como a tabela `analises`
 * não tem coluna jsonb, ele é guardado no jsonb já existente
 * `pacientes.anamnese.ciclos_analises`, ligado pelo id da análise —
 * sem SQL novo. Se um dia ela aprovar, uma coluna própria em
 * `analises` pode substituir este armazenamento (proposta nos docs).
 */
export type ContextoCicloAnalise = {
  analise_id: string;
  situacao: SituacaoCiclo;
  /** Data da última menstruação (AAAA-MM-DD), quando informada. */
  dum: string | null;
  data_coleta: string | null;
  dia_ciclo: number | null;
  fase: FaseCicloId | null;
  registrado_em: string;
};

function dataValida(iso: string | null | undefined): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const data = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(data.getTime())) return null;
  // Rejeita datas impossíveis que o Date "corrige" (ex.: 2026-02-31).
  return data.toISOString().slice(0, 10) === iso ? data : null;
}

export type CalculoCiclo = {
  diaCiclo: number;
  fase: FaseCiclo | null;
  aviso: string | null;
};

/**
 * Dia do ciclo na coleta = coleta − DUM + 1 (o primeiro dia da
 * menstruação é o dia 1). Retorna null quando as datas não permitem
 * calcular (inválidas ou DUM depois da coleta).
 */
export function calcularCiclo(dum: string, dataColeta: string): CalculoCiclo | null {
  const inicio = dataValida(dum);
  const coleta = dataValida(dataColeta);
  if (!inicio || !coleta) return null;
  const diaCiclo = Math.round((coleta.getTime() - inicio.getTime()) / 86_400_000) + 1;
  if (diaCiclo < 1) return null;
  const fase = faseDoDia(diaCiclo);
  let aviso: string | null = null;
  if (diaCiclo > 28) {
    aviso =
      diaCiclo > 45
        ? `Dia ${diaCiclo} do ciclo: bem acima dos 28 dias do ciclo médio de referência. Confira a DUM e o contexto clínico (ciclo irregular, atraso, gestação ou outra causa) antes de ler os hormônios — o sistema não inventa uma fase para este dia.`
        : `Dia ${diaCiclo} do ciclo: acima dos 28 dias do ciclo médio de referência (ciclo longo ou atraso). Os hormônios são lidos com esse aviso, sem inventar uma fase.`;
  }
  return { diaCiclo, fase, aviso };
}

export function ehSexoFeminino(sexo: string | null | undefined): boolean {
  const texto = normalizar(sexo ?? "");
  return texto === "f" || texto.startsWith("femin");
}

export function ehSexoMasculino(sexo: string | null | undefined): boolean {
  const texto = normalizar(sexo ?? "");
  return texto === "m" || texto.startsWith("mascul");
}

/**
 * Obrigatoriedade decidida pela proprietária: paciente do sexo
 * feminino só conclui a análise com DUM informada ou menopausa
 * marcada (ou "não se aplica" registrado, para casos como
 * histerectomia). Sexo não informado no cadastro também exige a
 * marcação, para a regra não ser contornada por cadastro incompleto.
 * Paciente do sexo masculino não tem exigência nenhuma.
 */
export function validarContextoCiclo(params: {
  sexo: string | null | undefined;
  situacao: SituacaoCiclo | "";
  dum: string;
  dataColeta: string;
}): string | null {
  if (ehSexoMasculino(params.sexo)) return null;
  if (!params.situacao) {
    return ehSexoFeminino(params.sexo)
      ? "Para concluir a análise de uma mulher, informe a data da última menstruação (DUM) ou marque que ela já fez menopausa — é o que permite ler os hormônios na fase certa do ciclo."
      : "O sexo não está informado no cadastro. Para concluir, informe a data da última menstruação (DUM), marque menopausa ou marque “não se aplica” — assim os hormônios femininos, se houver, são lidos no contexto certo.";
  }
  if (params.situacao === "dum") {
    if (!params.dum) {
      return "Informe a data da última menstruação (DUM), ou marque menopausa / não se aplica.";
    }
    if (!dataValida(params.dum)) return "Confira a data da última menstruação (DUM).";
    if (!params.dataColeta) {
      return "Informe também a data da coleta: é ela que, cruzada com a DUM, diz em que dia e fase do ciclo o exame foi feito.";
    }
    if (!dataValida(params.dataColeta)) return "Confira a data da coleta.";
    if (params.dum > params.dataColeta) {
      return "A data da última menstruação (DUM) não pode ser depois da data da coleta. Confira as duas datas.";
    }
  }
  return null;
}

/** Monta o contexto a gravar; chamar só depois de validar. */
export function montarContextoCiclo(params: {
  analiseId: string;
  situacao: SituacaoCiclo;
  dum: string;
  dataColeta: string;
}): ContextoCicloAnalise {
  const calculo =
    params.situacao === "dum" ? calcularCiclo(params.dum, params.dataColeta) : null;
  return {
    analise_id: params.analiseId,
    situacao: params.situacao,
    dum: params.situacao === "dum" ? params.dum : null,
    data_coleta: params.dataColeta || null,
    dia_ciclo: calculo?.diaCiclo ?? null,
    fase: calculo?.fase?.id ?? null,
    registrado_em: new Date().toISOString(),
  };
}

export function contextoCicloDaAnalise(
  ciclos: ContextoCicloAnalise[] | null | undefined,
  analiseId: string,
): ContextoCicloAnalise | null {
  return (ciclos ?? []).find((ciclo) => ciclo.analise_id === analiseId) ?? null;
}

function formatarDataCurta(iso: string | null | undefined): string {
  if (!iso) return "—";
  const data = dataValida(iso.slice(0, 10));
  if (!data) return iso;
  return data.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

/** Linha-resumo do contexto, para conferência, relatório e histórico. */
export function resumoContextoCiclo(contexto: ContextoCicloAnalise | null): string | null {
  if (!contexto) return null;
  if (contexto.situacao === "menopausa") {
    return "Ciclo: já fez menopausa (marcado na análise) — hormônios lidos sem fase do ciclo.";
  }
  if (contexto.situacao === "nao_aplica") {
    return "Ciclo: marcado como “não se aplica” na análise (ex.: histerectomia) — hormônios lidos sem fase do ciclo.";
  }
  const fase = contexto.fase ? FASES_CICLO.find((f) => f.id === contexto.fase) : null;
  const partes = [
    `DUM (última menstruação): ${formatarDataCurta(contexto.dum)}`,
    contexto.data_coleta ? `coleta em ${formatarDataCurta(contexto.data_coleta)}` : null,
    contexto.dia_ciclo ? `dia ${contexto.dia_ciclo} do ciclo` : null,
    fase
      ? `fase ${fase.rotulo.toLowerCase()} (${fase.dias.toLowerCase()} do ciclo médio de 28 dias)`
      : contexto.dia_ciclo && contexto.dia_ciclo > 28
        ? "acima dos 28 dias do ciclo médio — sem fase atribuída"
        : null,
  ].filter(Boolean);
  return `Ciclo menstrual — ${partes.join(" · ")}.`;
}

/**
 * Hormônios femininos do banco de 92 marcadores que são lidos com a
 * fase do ciclo ao lado (ids de data/marcadores.json).
 */
export const HORMONIOS_FEMININOS: Record<string, string> = {
  estradiol:
    "Estradiol (E2): baixo na fase menstrual, sobe na folicular, pico imediatamente antes da ovulação e nível intermediário na lútea.",
  progesterona:
    "Progesterona: baixa nas fases menstrual e folicular; sobe depois da ovulação e predomina na fase lútea, produzida pelo corpo lúteo.",
  fsh: "FSH: estimula o recrutamento e o crescimento dos folículos; leve pico junto do pico de LH na ovulação.",
  lh: "LH: o pico no meio do ciclo (≈ dia 14) desencadeia a ovulação e estimula a formação do corpo lúteo.",
  testosterona:
    "Testosterona: produzida em pequenas quantidades pelos ovários e pelas adrenais, com variação ao longo do ciclo menor que a do estradiol e da progesterona.",
  androstenediona:
    "Androstenediona: precursor androgênico ovariano e adrenal; a leitura considera a fase, sem faixa por fase definida no sistema.",
  "dhea-s":
    "DHEA-S: androgênio de origem principalmente adrenal; a faixa provisória da fonte Pujol é por sexo e idade, com a fase registrada ao lado.",
  "di-hidrotestosterona-dht":
    "DHT: androgênio derivado da testosterona; a faixa provisória da fonte Pujol separa pré e pós-menopausa, com a fase registrada ao lado.",
  prolactina:
    "Prolactina: não segue a curva clássica do ciclo como estradiol e progesterona; a fase fica registrada ao lado para a avaliação clínica.",
  shbg: "SHBG: proteína transportadora dos hormônios sexuais; ajuda a interpretar quanto do hormônio está livre (SHBG alto reduz a testosterona livre disponível). A faixa provisória da fonte Pujol separa pré e pós-menopausa.",
};

export function ehHormonioFeminino(marcadorId: string): boolean {
  return marcadorId in HORMONIOS_FEMININOS;
}

/**
 * Texto de contexto de um hormônio feminino nesta análise: fase (ou
 * menopausa/não se aplica) + movimento esperado do hormônio, em
 * síntese própria. Nunca afirma faixa ideal por fase.
 */
/** Marcadores com faixa provisória por fase/menopausa (lote Pujol). */
const COM_FAIXA_POR_FASE = new Set(["estradiol", "fsh", "lh"]);

export function contextoHormonioNaAnalise(
  marcadorId: string,
  contexto: ContextoCicloAnalise | null,
): string | null {
  const movimento = HORMONIOS_FEMININOS[marcadorId];
  if (!movimento || !contexto) return null;
  const faixaFase = COM_FAIXA_POR_FASE.has(marcadorId)
    ? " A faixa integrativa provisória da fonte Pujol para este hormônio é por fase/menopausa e governa a leitura com este contexto, aguardando a sua revisão."
    : "";
  if (contexto.situacao === "menopausa") {
    return `${movimento} Nesta análise foi marcado que a mulher já fez menopausa: leitura sem fase do ciclo.${faixaFase}`;
  }
  if (contexto.situacao === "nao_aplica") {
    return `${movimento} Nesta análise o ciclo foi marcado como “não se aplica”: leitura sem fase do ciclo, e a faixa por fase não governa sem esse contexto.`;
  }
  const fase = contexto.fase ? FASES_CICLO.find((f) => f.id === contexto.fase) : null;
  if (fase) {
    const semFaixaMenstrual =
      fase.id === "menstrual" && COM_FAIXA_POR_FASE.has(marcadorId)
        ? " A fonte Pujol não traz faixa para a fase menstrual: nesta coleta a faixa por fase não governa, sem faixa inventada."
        : faixaFase;
    return `${movimento} Coleta no dia ${contexto.dia_ciclo} do ciclo, fase ${fase.rotulo.toLowerCase()}: ${fase.contexto}${semFaixaMenstrual}`;
  }
  return `${movimento} Coleta no dia ${contexto.dia_ciclo} do ciclo, acima dos 28 dias do ciclo médio de referência: nenhuma fase é atribuída, e a faixa por fase não governa sem fase conhecida.`;
}

/**
 * Respostas da seção "Saúde da mulher" da anamnese completa, para
 * cruzar com o exame no relatório. Só o que foi respondido.
 */
export function saudeMulherAnamnese(
  completa: AnamneseCompletaDados | null | undefined,
): { rotulo: string; texto: string }[] {
  const secao = SECOES_ANAMNESE.find((item) => item.id === "mulher");
  if (!secao || !completa) return [];
  return secao.perguntas
    .map((pergunta) => ({
      rotulo: pergunta.rotulo,
      texto: textoResposta(completa.respostas[pergunta.id]),
    }))
    .filter((linha) => linha.texto.trim());
}
