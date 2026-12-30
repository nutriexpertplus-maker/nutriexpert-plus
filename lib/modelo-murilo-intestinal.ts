import type { DadosMeuProtocolo, ItemMeuProtocolo } from "./meus-protocolos";
import { normalizar } from "./texto";

/**
 * Protocolo de Modulação Intestinal do Murilo Pereira, aprovado pela
 * Lucimar em 30/12/2026 como Meu Protocolo MODELO editável (não
 * oficial). Síntese própria da estrutura em quatro blocos; doses e
 * posologia NÃO foram copiadas — cada item nasce com dose vazia para
 * ela conferir e adaptar. Ativo com ficha na biblioteca entra ligado
 * (ativo_id); comercial/sem ficha fica marcado na observação.
 * Intest Booster aparece duas vezes no documento, com doses
 * diferentes: as duas entradas ficam, com a divergência visível para
 * ela resolver. Registro em docs/murilo-modulacao-intestinal.md.
 */

export const NOME_MODELO_MURILO =
  "Modulação Intestinal Murilo Pereira";

const SEM_FICHA =
  "Sem ficha na biblioteca — item marcado para sua revisão; dose a conferir e adaptar por você.";
const COMERCIAL_SEM_FICHA =
  "Produto comercial sem ficha na biblioteca — marcado para sua revisão; dose a conferir e adaptar por você.";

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
      (ativo_id
        ? "Dose a conferir e adaptar por você."
        : SEM_FICHA),
  };
}

const B1 = "1 · Reduzir carga microbiana";
const B2 = "2 · Digestão e proteção gástrica";
const B3 = "3 · Reparar barreira e nutrir mucosa";
const B4 = "4 · Repovoar e alimentar a microbiota";

export const MODELO_MURILO_INTESTINAL: DadosMeuProtocolo = {
  nome: NOME_MODELO_MURILO,
  tipo: "oral",
  objetivo:
    "Modulação intestinal em quatro blocos: reduzir carga microbiana, digestão e proteção gástrica, reparar barreira e repovoar a microbiota.",
  duracao: "Ciclo em torno de 12 semanas, com reavaliação (a confirmar por você)",
  forma: "Oral",
  ativos: [
    item(B1, "Biointestil", null, COMERCIAL_SEM_FICHA),
    item(
      B1,
      "Berberina",
      "berberina",
      "No documento há esquema com pausa ao longo do ciclo; dose e esquema a conferir e adaptar por você.",
    ),
    item(B1, "Óleo de orégano (carvacrol)", "oleo-de-oregano-carvacrol"),
    item(B1, "Alho (Allium sativum)", null),
    item(B1, "Cranberry", "cranberry"),

    item(B2, "Betaína HCl", null),
    item(
      B2,
      "Pool de enzimas digestivas",
      null,
      "Enzimas citadas sem ficha própria na biblioteca — item marcado para sua revisão; dose a conferir e adaptar por você.",
    ),
    item(
      B2,
      "Tintura digestiva/protetora (guaçatonga, espinheira-santa, alecrim)",
      null,
    ),
    item(
      B2,
      "Fórmula digestiva (hortelã, camomila, gengibre)",
      null,
      "Camomila e gengibre têm ficha na biblioteca; a fórmula como item está sem ficha na biblioteca — marcada para sua revisão; dose a conferir e adaptar por você.",
    ),
    item(
      B2,
      "Stomazinc",
      null,
      "Produto comercial sem ficha na biblioteca — possível relação com zinco carnosina a confirmar, sem fundir; dose a conferir e adaptar por você.",
    ),

    item(B3, "Glutamina", "glutamina"),
    item(B3, "Silício orgânico", "silicio-organico"),
    item(B3, "Magnésio", "magnesio"),
    item(B3, "Arginina", "arginina"),
    item(B3, "Vitamina A", "vitamina-a"),
    item(B3, "Vitamina D3", "vitamina-d3"),
    item(B3, "Zinco quelado", "zinco-quelado"),
    item(B3, "Ômega 3", "omega-3"),
    item(B3, "Ganoderma", null),

    item(B4, "Microbiomex", null, COMERCIAL_SEM_FICHA),
    item(B4, "Intense", null, COMERCIAL_SEM_FICHA),
    item(
      B4,
      "Intest Booster",
      null,
      "DIVERGÊNCIA PARA VOCÊ RESOLVER: este produto aparece duas vezes no documento, com doses diferentes. Produto comercial sem ficha na biblioteca. Esta é a primeira entrada; confira qual vale antes de usar.",
    ),
    item(
      B4,
      "Intest Booster (segunda entrada no documento)",
      null,
      "DIVERGÊNCIA PARA VOCÊ RESOLVER: segunda entrada do mesmo produto, com dose diferente da primeira. Produto comercial sem ficha na biblioteca. Mantenha só a que você confirmar e apague a outra.",
    ),
    item(B4, "IBS Care", null, COMERCIAL_SEM_FICHA),
    item(B4, "Psyllium", "psyllium"),
    item(B4, "Inulina", "inulina"),
    item(B4, "FOS (fruto-oligossacarídeos)", null),
    item(B4, "Fibregum B", "fibregum-b"),
  ],
  modo_uso:
    "Modelo em quatro blocos para você adaptar por paciente: 1 reduzir carga microbiana; 2 digestão e proteção gástrica; 3 reparar barreira e nutrir mucosa; 4 repovoar e alimentar a microbiota. Doses, horários e tempos entram na sua conferência item a item — nada aqui é prescrição automática.",
  descricao:
    "Modelo a partir do protocolo de modulação intestinal do Murilo Pereira, aprovado por você como Meu Protocolo editável em 30/12/2026. Não é protocolo oficial. Itens comerciais sem ficha estão marcados; o Intest Booster duplicado ficou como divergência visível para você resolver.",
  contraindicacoes:
    "Revisar por você: antimicrobianos naturais e berberina pedem cautela com gestação, amamentação, anticoagulantes e medicamentos contínuos; óleo de orégano e alho podem irritar mucosa; betaína HCl não combina com úlcera/gastrite ativa nem inibidor de bomba de prótons sem avaliação; fibras pedem água e distância de medicamentos; probióticos pedem cautela em imunossupressão; vitamina A em dose alta é contraindicada na gestação.",
};

/** Cópia nova do modelo, para salvar como Meu Protocolo dela. */
export function copiaModeloMurilo(): DadosMeuProtocolo {
  return {
    ...MODELO_MURILO_INTESTINAL,
    ativos: MODELO_MURILO_INTESTINAL.ativos.map((a) => ({ ...a })),
  };
}

const TERMOS_QUEIXA_INTESTINAL = [
  "intestino preso",
  "constipacao",
  "diarreia",
  "gases",
  "distensao",
  "inchaco abdominal",
  "dor abdominal",
  "colica",
  "refluxo",
  "azia",
  "disbiose",
  "candida",
  "sibo",
  "intestino irritavel",
  "fezes",
  "evacuacao",
];

/**
 * Linha de sugestão para o relatório: só quando há marcador
 * intestinal alterado ou queixa intestinal. Sem dose, sem
 * prescrição automática — quem decide e monta é ela.
 */
export function sugestaoMuriloRelatorio(entrada: {
  marcadoresAlterados: { id: string; nome: string; grupo: string }[];
  queixas?: string;
  habitosIntestino?: string;
  funcionamentoIntestinal?: string;
  detalheIntestino?: string;
}): string | null {
  const marcadorIntestinal = entrada.marcadoresAlterados.some(
    (m) =>
      normalizar(m.grupo).includes("intestino") ||
      /candida|helicobacter|calprotectina|indican|fungos|sangue-oculto/.test(m.id),
  );
  const textoQueixas = normalizar(
    [entrada.queixas, entrada.habitosIntestino, entrada.detalheIntestino]
      .filter(Boolean)
      .join(" "),
  );
  const queixaIntestinal =
    TERMOS_QUEIXA_INTESTINAL.some((termo) => textoQueixas.includes(termo)) ||
    (Boolean(entrada.funcionamentoIntestinal?.trim()) &&
      !normalizar(entrada.funcionamentoIntestinal ?? "").startsWith("diario"));
  if (!marcadorIntestinal && !queixaIntestinal) return null;
  return "- Avaliar protocolo de modulação intestinal (modelo Murilo, adaptado por você) — sugestão para sua avaliação, sem prescrição automática.";
}
