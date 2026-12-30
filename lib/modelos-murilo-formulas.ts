import type { DadosMeuProtocolo, ItemMeuProtocolo } from "./meus-protocolos";

/**
 * Modelos editáveis do caderno "Sugestões de Fórmulas — Modulação
 * Intestinal" (Murilo Pereira / BioPhormula), aprovados pela Lucimar
 * em 30/12/2026 (proposta seção 7): polivitamínico por público
 * (adulto, idoso, criança, gestante), mix Vitamix e Lipodetox.
 *
 * Síntese própria da composição por público; fórmulas e doses do
 * caderno NÃO foram copiadas como prescrição — cada item nasce com
 * dose vazia ("Dose a conferir") para ela conferir e adaptar, sem
 * prescrição automática. Ativo com ficha entra ligado; forma/sal
 * diferente ou sem ficha fica marcado na observação.
 * Registro em docs/murilo-formulas-polivitaminico-lipodetox.md.
 */

const SEM_FICHA =
  "Sem ficha na biblioteca — item marcado para sua revisão; dose a conferir e adaptar por você.";

function item(
  bloco: string,
  nome: string,
  ativo_id: string | null,
  observacao?: string,
): ItemMeuProtocolo {
  return {
    nome,
    dose: "",
    via: "Oral",
    frequencia: "",
    ativo_id,
    bloco,
    observacao:
      observacao ??
      (ativo_id ? "Dose a conferir e adaptar por você." : SEM_FICHA),
  };
}

const MINERAIS = "Minerais";
const VITAMINAS = "Vitaminas";

type Componente = [nome: string, ativo_id: string | null, observacao?: string];

const SELENIO: Componente = [
  "Selênio (complexo de aminoácidos)",
  "selenio-quelado",
  "Forma declarada no caderno a conferir na ficha do selênio quelado; dose a conferir e adaptar por você.",
];
const ZINCO: Componente = ["Zinco quelado", "zinco-quelado"];
const COBRE: Componente = [
  "Cobre quelado",
  "cobre",
  "Ficha do cobre na biblioteca; forma quelada e dose a conferir e adaptar por você.",
];
const CROMO: Componente = [
  "Cromo quelado",
  "picolinato-de-cromo",
  "Ficha do picolinato de cromo na biblioteca; forma quelada declarada e dose a conferir e adaptar por você.",
];
const VANADIO: Componente = ["Vanádio (complexo de aminoácidos)", "vanadio-quelado"];
const MANGANES: Componente = [
  "Manganês quelado",
  null,
  "Sem ficha oral na biblioteca (só há apresentação injetável de manganês) — item marcado para sua revisão; dose a conferir e adaptar por você.",
];
const CALCIO: Componente = ["Citrato de cálcio", "calcio-citrato"];
const MAGNESIO: Componente = ["Citrato de magnésio", "magnesio-citrato"];
const FERRO: Componente = ["Ferro quelado", "ferro-quelado"];
const VIT_A: Componente = [
  "Vitamina A (acetato)",
  "vitamina-a",
  "Forma acetato declarada no caderno a conferir; dose a conferir e adaptar por você.",
];
const VIT_B12: Componente = ["Vitamina B12", "vitamina-b12"];
const VIT_B9: Componente = [
  "Vitamina B9 (folato)",
  "metilfolato",
  "Ficha do metilfolato na biblioteca; forma declarada no caderno e dose a conferir e adaptar por você.",
];
const VIT_B1: Componente = ["Vitamina B1 (tiamina)", "vitamina-b1"];
const VIT_B2: Componente = ["Vitamina B2 (riboflavina)", "vitamina-b2"];
const VIT_B3: Componente = ["Vitamina B3 (niacina)", "vitamina-b3"];
const VIT_B5: Componente = ["Vitamina B5 (ácido pantotênico)", "vitamina-b5"];
const VIT_B6: Componente = ["Vitamina B6 (piridoxina)", "vitamina-b6"];
const BIOTINA: Componente = ["Biotina (vitamina B7)", "biotina"];
const VIT_C: Componente = ["Vitamina C", "vitamina-c"];
const VIT_E: Componente = ["Vitamina E", "vitamina-e"];
const VIT_D: Componente = ["Vitamina D", "vitamina-d3"];

function polivitaminico(
  nome: string,
  publico: string,
  minerais: Componente[],
  vitaminas: Componente[],
  contraindicacoes: string,
): DadosMeuProtocolo {
  return {
    nome,
    tipo: "oral",
    objetivo: `Polivitamínico modelo para ${publico}, a partir do caderno de fórmulas do Murilo Pereira, para você conferir e adaptar item a item.`,
    duracao: "A definir por você, com reavaliação",
    forma: "Oral",
    ativos: [
      ...minerais.map(([n, id, obs]) => item(MINERAIS, n, id, obs)),
      ...vitaminas.map(([n, id, obs]) => item(VITAMINAS, n, id, obs)),
    ],
    modo_uso:
      "Modelo editável: confira forma, dose e frequência de cada item para o paciente antes de usar — nada aqui é prescrição automática. Excipiente sem glúten/lactose citado no caderno entra na sua conferência com a farmácia.",
    descricao:
      "Modelo a partir do polivitamínico por público do caderno de fórmulas do Murilo Pereira, aprovado por você em 30/12/2026. Não é protocolo oficial e a fórmula/doses do caderno não foram copiadas como prescrição: cada item nasce com dose a conferir. Itens sem ficha oral estão marcados.",
    contraindicacoes,
  };
}

const BASE_MINERAIS: Componente[] = [
  SELENIO, ZINCO, COBRE, CROMO, VANADIO, MANGANES, CALCIO, MAGNESIO,
];
const BASE_VITAMINAS: Componente[] = [
  VIT_A, VIT_B12, VIT_B9, VIT_B1, VIT_B2, VIT_B3, VIT_B5, VIT_B6, BIOTINA,
];

export const MODELO_POLIVITAMINICO_ADULTO = polivitaminico(
  "Polivitamínico Adulto — modelo Murilo",
  "adultos",
  BASE_MINERAIS,
  BASE_VITAMINAS,
  "Revisar por você: conferir cada dose contra exames e medicamentos contínuos; vitamina A e selênio pedem cautela com dose alta e gestação; zinco e cobre precisam de equilíbrio entre si; cromo e vanádio pedem cautela em diabetes e uso de hipoglicemiantes.",
);

export const MODELO_POLIVITAMINICO_IDOSO = polivitaminico(
  "Polivitamínico Idoso — modelo Murilo",
  "idosos",
  [...BASE_MINERAIS, FERRO],
  [...BASE_VITAMINAS, VIT_C, VIT_E],
  "Revisar por você: ferro só com exame e indicação conferidos (ferritina/hemograma), nunca automático; vitamina E e demais itens pedem conferência com anticoagulantes e medicamentos contínuos; função renal e hepática entram na sua avaliação.",
);

export const MODELO_POLIVITAMINICO_CRIANCA = polivitaminico(
  "Polivitamínico Criança — modelo Murilo",
  "crianças",
  [SELENIO, ZINCO, COBRE, MANGANES, CALCIO, MAGNESIO, FERRO],
  [...BASE_VITAMINAS, VIT_C],
  "Revisar por você item a item para idade e peso antes de qualquer uso: alguns valores do caderno para criança se aproximam dos de adulto, então nada entra sem a sua conferência. Ferro só com exame e indicação; vitamina A e selênio pedem cautela redobrada em criança.",
);

export const MODELO_POLIVITAMINICO_GESTANTE = polivitaminico(
  "Polivitamínico Gestante — modelo Murilo",
  "gestantes",
  [SELENIO, ZINCO, COBRE, CROMO, MANGANES, CALCIO, MAGNESIO],
  BASE_VITAMINAS,
  "Revisar por você com o pré-natal: vitamina A em dose alta é contraindicada na gestação e a forma/dose declaradas no caderno precisam da sua conferência antes de qualquer uso; folato, ferro (ausente neste modelo), cálcio e demais itens entram conforme exames e orientação obstétrica. Nada aqui é prescrição automática.",
);

export const MODELO_VITAMIX = polivitaminico(
  "Polivitamínico Vitamix — modelo Murilo",
  "uso geral (mix de vitaminas padronizado do caderno)",
  [],
  [VIT_A, VIT_B1, VIT_B2, VIT_B3, VIT_B6, VIT_B9, VIT_B12, VIT_C, VIT_D, VIT_E, VIT_B5, BIOTINA],
  "Revisar por você: mix só de vitaminas, sem minerais; vitamina A e D pedem conferência de dose e exames, com cautela na gestação. Nada aqui é prescrição automática.",
);

export const MODELO_LIPODETOX: DadosMeuProtocolo = {
  nome: "Lipodetox — modelo Murilo",
  tipo: "oral",
  objetivo:
    "Modelo Lipodetox do caderno do Murilo Pereira (Morosil, Cacti-Nea e Altilix), com bloco opcional de lipólise declarado, para você conferir e adaptar.",
  duracao: "A definir por você, com reavaliação",
  forma: "Oral",
  ativos: [
    item(
      "Lipodetox",
      "Morosil",
      "morosil",
      "Indicação declarada pelo autor/fornecedor no caderno (redução de gordura abdominal), não evidência do sistema; ficha com conferência pendente na biblioteca. Dose a conferir e adaptar por você.",
    ),
    item(
      "Lipodetox",
      "Cacti-Nea (Cactin)",
      "cactin",
      "Indicação declarada pelo autor/fornecedor no caderno (drenagem e retenção de líquido), não evidência do sistema; ficha com conferência pendente na biblioteca. Dose a conferir e adaptar por você.",
    ),
    item(
      "Lipodetox",
      "Altilix",
      "altilix",
      "Indicação declarada pelo autor/fornecedor no caderno (detox/hepatoprotetor), não evidência do sistema. Dose a conferir e adaptar por você.",
    ),
    item(
      "Lipólise (bloco opcional declarado)",
      "Curcumina",
      "curcumina",
      "Fórmula de estímulo à lipólise declarada no caderno; bloco opcional, apagar se não for usar. Dose a conferir e adaptar por você.",
    ),
    item(
      "Lipólise (bloco opcional declarado)",
      "Resveratrol",
      "resveratrol",
      "Fórmula de estímulo à lipólise declarada no caderno; bloco opcional, apagar se não for usar. Dose a conferir e adaptar por você.",
    ),
    item(
      "Lipólise (bloco opcional declarado)",
      "EGCG (chá verde)",
      "cha-verde-extrato-seco",
      "Ficha do chá verde extrato seco na biblioteca; EGCG declarado no caderno e dose a conferir e adaptar por você. Bloco opcional, apagar se não for usar.",
    ),
    item(
      "Lipólise (bloco opcional declarado)",
      "Genisteína",
      "genisteina",
      "Ficha nova marcada na biblioteca, a revisar por você. Fórmula de lipólise declarada no caderno; bloco opcional, apagar se não for usar. Dose a conferir.",
    ),
    item(
      "Lipólise (bloco opcional declarado)",
      "Piperina",
      "piperina",
      "Fórmula de estímulo à lipólise declarada no caderno; bloco opcional, apagar se não for usar. Dose a conferir e adaptar por você.",
    ),
  ],
  modo_uso:
    "Modelo editável: confira dose, horário e tempo de cada item para o paciente antes de usar — nada aqui é prescrição automática. O bloco de lipólise é opcional e declarado no caderno; apague da sua cópia se não for usar.",
  descricao:
    "Modelo a partir do Lipodetox do caderno de fórmulas do Murilo Pereira, aprovado por você em 30/12/2026. Não é protocolo oficial e a fórmula/doses do caderno não foram copiadas como prescrição: cada item nasce com dose a conferir. As indicações são declaradas pelo autor/fornecedor, não evidência do sistema; a combinação entrou como sinergia declarada com fonte na ficha do Morosil.",
  contraindicacoes:
    "Revisar por você: cautela em gestação e amamentação; curcumina, resveratrol, EGCG e piperina pedem conferência com anticoagulantes e medicamentos contínuos (piperina altera absorção de medicamentos); chá verde/EGCG pede cautela hepática e com cafeína; genisteína pede cautela em histórico de câncer hormônio-dependente e terapia hormonal; emagrecimento não substitui plano alimentar e acompanhamento.",
};

export const MODELOS_MURILO_FORMULAS: {
  nome: string;
  resumo: string;
  modelo: DadosMeuProtocolo;
}[] = [
  {
    nome: MODELO_POLIVITAMINICO_ADULTO.nome,
    resumo:
      "Minerais e vitaminas do caderno do Murilo para adultos, ligados às fichas; cada dose entra na sua conferência, sem prescrição automática.",
    modelo: MODELO_POLIVITAMINICO_ADULTO,
  },
  {
    nome: MODELO_POLIVITAMINICO_IDOSO.nome,
    resumo:
      "Versão para idosos do caderno do Murilo, com ferro e vitaminas C/E a conferir contra exames; dose item a item por você.",
    modelo: MODELO_POLIVITAMINICO_IDOSO,
  },
  {
    nome: MODELO_POLIVITAMINICO_CRIANCA.nome,
    resumo:
      "Versão para crianças do caderno do Murilo, com alerta para conferir cada item por idade e peso antes de qualquer uso.",
    modelo: MODELO_POLIVITAMINICO_CRIANCA,
  },
  {
    nome: MODELO_POLIVITAMINICO_GESTANTE.nome,
    resumo:
      "Versão para gestantes do caderno do Murilo, com conferência obrigatória da vitamina A e do pré-natal antes de qualquer uso.",
    modelo: MODELO_POLIVITAMINICO_GESTANTE,
  },
  {
    nome: MODELO_VITAMIX.nome,
    resumo:
      "Mix de vitaminas padronizado do caderno do Murilo, só vitaminas e sem minerais; doses a conferir por você.",
    modelo: MODELO_VITAMIX,
  },
  {
    nome: MODELO_LIPODETOX.nome,
    resumo:
      "Morosil, Cacti-Nea e Altilix ligados às fichas, com bloco opcional de lipólise declarado; indicação do autor/fornecedor, dose a conferir.",
    modelo: MODELO_LIPODETOX,
  },
];

/** Cópia nova de um modelo, para salvar como Meu Protocolo dela. */
export function copiaModeloMuriloFormulas(
  modelo: DadosMeuProtocolo,
): DadosMeuProtocolo {
  return { ...modelo, ativos: modelo.ativos.map((a) => ({ ...a })) };
}
