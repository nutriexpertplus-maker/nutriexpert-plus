import { analisarNumero, avisoValorAbsurdo } from "@/lib/fase-b";
import { MARCADORES_RECONHECIVEIS_LAUDO, buscarMarcador, type Marcador } from "@/lib/marcadores";
import { normalizar } from "@/lib/texto";
import { LIMITE_CONFIANCA_BAIXA, type OrigemLaudo } from "@/lib/laudo-ocr";

/**
 * Fase 2 do relatório comparativo: leitura do PDF do laudo com
 * conferência obrigatória item a item.
 *
 * Segurança por desenho:
 * - a extração roda no navegador da proprietária (sem IA externa,
 *   sem enviar o arquivo a terceiros);
 * - nada extraído entra na análise sem ela aceitar item a item;
 * - marcador não reconhecido nunca é chutado: vai para a lista de
 *   não reconhecidos, para lançamento manual;
 * - foto e PDF escaneado são lidos por OCR local no navegador
 *   (lib/laudo-ocr.ts), alimentando o mesmo parser e a mesma
 *   conferência, com aviso de baixa confiança por item;
 * - o arquivo original não é guardado nesta fase (fica só na
 *   sessão de conferência); guardar no Supabase Storage privado é
 *   proposta registrada nos docs, aguardando aprovação dela.
 */

export type ItemExtraidoLaudo = {
  /** Identidade local do item na sessão de conferência. */
  id: string;
  marcador_id: string;
  /** Nome como apareceu no laudo (alias que casou). */
  nome_extraido: string;
  /** Linha do laudo de onde o item saiu, para conferência ao lado. */
  trecho: string;
  valor: number | null;
  valor_texto: string | null;
  unidade: string;
  /** Referência impressa no laudo, quando legível na mesma linha. */
  referencia_laudo: string | null;
  /** Confiança do OCR neste item (0–100); null/ausente fora do OCR. */
  confianca?: number | null;
  /** Conversão de unidade, sinal do resultado ou alerta de sanidade. */
  observacoes?: string[];
};

/** Menção a marcador que não virou item, com o motivo visível. */
export type MencaoDescartadaLaudo = {
  trecho: string;
  motivo: string;
  marcador_id?: string;
  nome_extraido?: string;
};

export type LaudoExtraido = {
  data_coleta: string | null;
  laboratorio: string | null;
  itens: ItemExtraidoLaudo[];
  /** Linhas com cara de resultado que não casaram com o banco. */
  nao_reconhecidos: string[];
  /** Notas, referências, duplicidades e menções sem estrutura de resultado. */
  descartados: MencaoDescartadaLaudo[];
};

/** Registro de auditoria extraído × confirmado, por análise. */
export type ItemAuditoriaLaudo = {
  marcador_id: string;
  nome_extraido: string;
  trecho: string;
  extraido: { valor: number | null; valor_texto: string | null; unidade: string };
  confirmado: { valor: number | null; valor_texto: string | null; unidade: string } | null;
  decisao: "aceito" | "aceito_corrigido" | "recusado";
  referencia_laudo: string | null;
  observacoes?: string[];
};

export type AuditoriaLaudoAnalise = {
  analise_id: string;
  arquivo_nome: string;
  arquivo_tamanho_bytes: number;
  /** Como o texto foi obtido; ausente em auditorias antigas (PDF). */
  origem?: OrigemLaudo;
  /** Páginas lidas no OCR (foto = 1). */
  paginas?: number;
  /** Confiança média do OCR (0–100), quando houver. */
  confianca_media?: number | null;
  confirmado_em: string;
  data_coleta_extraida: string | null;
  laboratorio_extraido: string | null;
  itens: ItemAuditoriaLaudo[];
  nao_reconhecidos: string[];
  descartados?: MencaoDescartadaLaudo[];
  observacao: string;
};

/**
 * Unidades reconhecidas depois do valor. A chave é a forma
 * normalizada (sem acento/caixa); o valor é a grafia exibida.
 * Só unidade imediatamente depois do número conta como unidade do
 * resultado — unidade solta numa nota ou numa faixa de referência
 * não transforma a menção em resultado.
 */
const UNIDADES: Record<string, string> = {
  "milhoes/mm3": "milhões/mm³",
  "milhoes/mm³": "milhões/mm³",
  "milhoes/ul": "milhões/mm³",
  "milh/mm3": "milhões/mm³",
  "milh/mm³": "milhões/mm³",
  "milhoes/mm": "milhões/mm³",
  "milh/mm": "milhões/mm³",
  "x10^6/ul": "milhões/mm³",
  "10^6/ul": "milhões/mm³",
  "mil/mm3": "mil/mm³",
  "mil/mm³": "mil/mm³",
  "mil/ul": "mil/mm³",
  "x10³/µl": "mil/mm³",
  "x103/ul": "mil/mm³",
  "10³/µl": "mil/mm³",
  "103/ul": "mil/mm³",
  "/mm3": "/mm³",
  "/mm³": "/mm³",
  "/ul": "/mm³",
  "/mn3": "/mm³",
  "/mn³": "/mm³",
  "mm3": "/mm³",
  "mm³": "/mm³",
  "/mm": "/mm³",
  "g/dl": "g/dL",
  "mg/dl": "mg/dL",
  "ug/dl": "µg/dL",
  "µg/dl": "µg/dL",
  "mcg/dl": "µg/dL",
  "ng/ml": "ng/mL",
  "pg/ml": "pg/mL",
  "ug/l": "µg/L",
  "µg/l": "µg/L",
  "mcg/l": "µg/L",
  "ng/l": "ng/L",
  "ng/dl": "ng/dL",
  "mg/l": "mg/L",
  "g/l": "g/L",
  "ui/l": "UI/L",
  "iu/l": "UI/L",
  "u/l": "U/L",
  "mui/l": "mUI/L",
  "µui/ml": "µUI/mL",
  "uui/ml": "µUI/mL",
  "mui/ml": "mUI/mL",
  "microui/ml": "µIU/mL",
  "microiu/ml": "µIU/mL",
  "pui/ml": "µIU/mL",
  "uiu/ml": "µIU/mL",
  "ui/ml": "UI/mL",
  "iu/ml": "UI/mL",
  "ku/l": "kU/L",
  "mmol/l": "mmol/L",
  "meq/l": "mEq/L",
  "nmol/l": "nmol/L",
  "pmol/l": "pmol/L",
  "umol/l": "µmol/L",
  "µmol/l": "µmol/L",
  "fl": "fL",
  "pg": "pg",
  "%": "%",
  "l/l": "L/L",
  "segundos": "segundos",
  "segundo": "segundos",
  "seg": "segundos",
  "s": "segundos",
  "ntu": "NTU",
  "ur/ml": "UR/mL",
  "ug/g": "µg/g",
  "µg/g": "µg/g",
  "mcg/g": "µg/g",
  "mg/kg": "mg/kg",
  "indice": "índice",
  "titulo": "título",
};

const ALIASES_UNIDADE = Object.keys(UNIDADES).sort((a, b) => b.length - a.length);

function escaparRegex(texto: string): string {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Aliases de cada marcador (nome + sinônimos), do mais longo ao curto. */
const ALIASES_EXTRAS_LAUDO: Record<string, string[]> = {
  hemacias: ["Hemácias", "Eemácias", "Bemácias"],
  hemoglobina: ["Hemoglobina"],
  hematocrito: ["Hematócrito", "Bematócrito"],
  hcm: ["H.C.M", "HCM"],
  chcm: ["C.H.C.M", "CHCM", "C.H.CeM"],
  vcm: ["V.C.M", "VCM"],
  rdw: ["R.D.W", "RDW", "RDM"],
  bastoes: ["Bastonetes", "Bastões"],
  segmentados: ["Segmentados"],
  linfocitos: ["Linfócitos típicos", "Linfócitos"],
  glicose: ["Glicose jejum", "Glicose de jejum"],
  "hemoglobina-glicada-a1c": [
    "Hemoglobina glicosilada",
    "Hemoglobina glicada",
    "HbA1C",
    "HbAIC",
    "HBAIC",
  ],
  "glicose-estimada-media": [
    "Glicemia média estimada",
    "GME",
    "CME",
  ],
  "colesterol-total": ["Colesterol total"],
  "hdl-colesterol": ["HDL - Colesterol", "HDL-Colesterol"],
  "colesterol-ldl": ["LDL - Colesterol", "LDL-Colesterol"],
  "colesterol-vldl": ["VLDL - Colesterol", "VLDL-Colesterol"],
  "colesterol-nao-hdl": ["Colesterol Não - HDL", "Colesterol não-HDL"],
  "ferro-serico": ["Ferroserico", "Ferro sérico"],
  "vitamina-b12": ["Vitamina B12", "Vitamina B#"],
  "vitamina-d3-25-hidroxi": [
    "25-Hidroxivitamina D",
    "#-Hidroxivitamina D",
    "-Hidroxivitamina D",
    "Hidroxivitamina D",
    "Vitamina D - 25 Hidroxi",
    "Vitamina D 25 Hidroxi",
  ],
  "t4-livre": ["Tiroxina Livre", "T4 Livre", "T# Livre"],
  "t3-total": ["T3 - Triiodotironina", "Triiodotironina"],
  "tsh-ultrassensivel": [
    "Hormônio Tireoestimulante Ultrassensível",
    "TSH Ultra Sensível",
    "TSH Ultrassensível",
  ],
};

function aliasesDoMarcador(marcador: Marcador): string[] {
  const nomes = [
    marcador.nome,
    ...marcador.sinonimos,
    ...(ALIASES_EXTRAS_LAUDO[marcador.id] ?? []),
  ];
  // Nome com parêntese explicativa também casa sem ela (ex.: HCM).
  const semParenteses = marcador.nome.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  if (semParenteses && semParenteses !== marcador.nome) nomes.push(semParenteses);
  return [...new Set(nomes.map((n) => n.trim()).filter((n) => n.length >= 2))].sort(
    (a, b) => b.length - a.length,
  );
}

type AliasIndexado = { marcador: Marcador; alias: string; aliasNorm: string };

const INDICE_ALIASES: AliasIndexado[] = MARCADORES_RECONHECIVEIS_LAUDO.flatMap((marcador) =>
  // Lote conferido do catálogo expandido: só nome/sinônimo longo e
  // específico entra no reconhecimento automático; nome curto ou
  // genérico continua manual, para não voltar falso positivo.
  marcador.situacao === "catalogo_expandido" &&
  [marcador.nome, ...marcador.sinonimos].every((nome) => normalizar(nome).length < 8)
    ? []
    :
  aliasesDoMarcador(marcador).map((alias) => ({
    marcador,
    alias,
    aliasNorm: normalizar(alias),
  })),
).sort((a, b) => b.aliasNorm.length - a.aliasNorm.length);

const RE_NUMERO = /-?\d{1,3}(?:\.\d{3})+(?:,\d+)?|-?\d+(?:[.,]\d+)?/;
const RE_NUMERO_ANCORADO = new RegExp(`^(${RE_NUMERO.source})`);
const RE_REFERENCIA_FAIXA =
  /(-?\d+(?:[.,]\d+)?)\s*(?:a|-|–|—|até)\s*(-?\d+(?:[.,]\d+)?)/i;
const RE_REFERENCIA_LIMITE = /([<>]=?|até|acima de|abaixo de)\s*(-?\d+(?:[.,]\d+)?)/i;
const RE_QUALITATIVO =
  /^(não reagente|nao reagente|negativo|positivo|reagente|ausente|presente|normal|alterado|indetectável|indetectavel)\b/i;

/** Unidade colada ao valor (só espaços/colunas entre os dois). */
function unidadeAposValor(resto: string): { unidade: string; consumido: number } | null {
  const inicio = resto.match(/^\s*\(?\s*/)?.[0].length ?? 0;
  const trecho = resto.slice(inicio);
  for (const alias of ALIASES_UNIDADE) {
    if (!trecho.startsWith(alias)) continue;
    const depois = trecho[alias.length] ?? "";
    // "12 soro" não é 12 segundos; "38 ng/mL" termina em fronteira.
    if (/[a-z0-9/]/.test(depois)) continue;
    return { unidade: UNIDADES[alias], consumido: inicio + alias.length };
  }
  return null;
}

function chaveUnidade(unidade: string): string {
  return normalizar(unidade)
    .replace(/µ/g, "u")
    .replace(/³/g, "3")
    .replace(/\s/g, "");
}

function unidadeEquivalente(a: string, b: string): boolean {
  return chaveUnidade(a) === chaveUnidade(b);
}

/**
 * Conversões conhecidas para a unidade padrão do marcador.
 * Devolve o fator multiplicador, ou null quando a unidade não é
 * compatível (ex.: hematócrito em ng/dL) — nesse caso a menção é
 * descartada com motivo, nunca vira item aceitável direto.
 */
function fatorConversao(marcador: Marcador, unidadeOrigem: string): number | null {
  const origem = chaveUnidade(unidadeOrigem);
  const destino = chaveUnidade(marcador.unidade_padrao);
  if (origem === destino) return 1;
  // Catálogo expandido ainda sem unidade padrão conferida: mantém
  // valor e unidade exatamente como impressos no laudo, sem
  // conversão inventada; a conferência item a item decide.
  if (marcador.unidade_padrao.startsWith("a confirmar")) return 1;

  // Conversões específicas por marcador (fatores consagrados).
  const especificas: Record<string, number> = {
    "vitamina-d3-25-hidroxi|nmol/l": 1 / 2.496,
    "testosterona|nmol/l": 28.84,
    "estradiol|pmol/l": 1 / 3.671,
    "cortisol-basal|nmol/l": 1 / 27.59,
    "vitamina-b12|pmol/l": 1.355,
    "acido-folico|nmol/l": 1 / 2.266,
    "glicose|mmol/l": 18.016,
    "glicose-estimada-media|mmol/l": 18.016,
    "colesterol-total|mmol/l": 38.67,
    "colesterol-ldl|mmol/l": 38.67,
    "colesterol-nao-hdl|mmol/l": 38.67,
    "colesterol-vldl|mmol/l": 38.67,
    "hdl-colesterol|mmol/l": 38.67,
    "triglicerideos|mmol/l": 88.57,
    "creatinina|umol/l": 1 / 88.4,
    "bilirrubina-total|umol/l": 1 / 17.1,
    "bilirrubina-direta|umol/l": 1 / 17.1,
    "bilirrubina-indireta|umol/l": 1 / 17.1,
    "acido-urico|umol/l": 1 / 59.48,
    "ferro-serico|umol/l": 5.585,
    "zinco|umol/l": 6.538,
    "calcio-soro|mmol/l": 4.008,
    "calcio-soro|meq/l": 2.004,
    "magnesio|mmol/l": 2.43,
    "magnesio|meq/l": 1.215,
    "homocisteina|mg/l": 7.397,
    "hemoglobina|mmol/l": 1.611,
  };
  const especifica = especificas[`${marcador.id}|${origem}`];
  if (especifica !== undefined) return especifica;

  // Concentração de massa: base ng/mL.
  const massa: Record<string, number> = {
    "pg/ml": 0.001,
    "ng/l": 0.001,
    "ng/ml": 1,
    "ug/l": 1,
    "ng/dl": 0.01,
    "ug/dl": 10,
    "mg/l": 1000,
    "mg/dl": 10000,
    "g/l": 1000000,
    "g/dl": 10000000,
  };
  if (massa[origem] !== undefined && massa[destino] !== undefined) {
    return massa[origem] / massa[destino];
  }

  // Concentração molar: base nmol/L.
  const molar: Record<string, number> = {
    "pmol/l": 0.001,
    "nmol/l": 1,
    "umol/l": 1000,
    "mmol/l": 1000000,
  };
  if (molar[origem] !== undefined && molar[destino] !== undefined) {
    return molar[origem] / molar[destino];
  }

  // Contagem de células: base /mm³.
  const contagem: Record<string, number> = {
    "/mm3": 1,
    "mil/mm3": 1000,
    "milhoes/mm3": 1000000,
  };
  if (contagem[origem] !== undefined && contagem[destino] !== undefined) {
    return contagem[origem] / contagem[destino];
  }

  const pares: Record<string, number> = {
    "ui/l>u/l": 1,
    "u/l>ui/l": 1,
    "mui/l>uiu/ml": 1,
    "ui/l>mui/ml": 1,
    "ui/l>uiu/ml": 1000,
    "uiu/ml>mui/ml": 0.001,
    "mui/ml>uiu/ml": 1000,
    "ui/ml>mui/ml": 1000,
    "mui/ml>ui/ml": 0.001,
    "ku/l>ui/ml": 1,
    "mg/kg>ug/g": 1,
    "l/l>%": 100,
    "%>l/l": 0.01,
    // Eletrólitos monovalentes dos 92 (sódio, potássio, cloretos).
    "mmol/l>meq/l": 1,
    "meq/l>mmol/l": 1,
  };
  return pares[`${origem}>${destino}`] ?? null;
}

function formatarConvertido(valor: number): string {
  return valor.toLocaleString("pt-BR", { maximumFractionDigits: 4 });
}

/**
 * Referência impressa só quando vem logo depois do resultado
 * (separador, parêntese ou rótulo de referência) — número solto
 * numa nota depois do resultado não vira referência.
 */
function referenciaAposResultado(resto: string, fator: number): string | null {
  const limpo = resto.replace(/^[\s)\]:;|]+/, "");
  const semRotulo = limpo.replace(
    /^(?:valores?\s+de\s+referencia|referencia|intervalo(?:\s+de\s+referencia)?|faixa(?:\s+de\s+referencia)?|normal|desejavel)\s*[:\-]?\s*/,
    "",
  );
  const candidato = semRotulo.replace(/^\(\s*/, "");
  const faixa = candidato.match(
    new RegExp(`^${RE_REFERENCIA_FAIXA.source}`, "i"),
  );
  if (faixa) {
    if (fator === 1) return `${faixa[1]} - ${faixa[2]}`;
    const min = analisarNumero(faixa[1]);
    const max = analisarNumero(faixa[2]);
    if (min === null || max === null) return `${faixa[1]} - ${faixa[2]}`;
    return `${formatarConvertido(min * fator)} - ${formatarConvertido(max * fator)}`;
  }
  const limite = candidato.match(
    new RegExp(`^${RE_REFERENCIA_LIMITE.source}`, "i"),
  );
  if (limite) {
    if (fator === 1) return `${limite[1]} ${limite[2]}`;
    const valor = analisarNumero(limite[2]);
    return valor === null
      ? `${limite[1]} ${limite[2]}`
      : `${limite[1]} ${formatarConvertido(valor * fator)}`;
  }
  return null;
}

function dataColetaNoTexto(texto: string): string | null {
  const rotulo =
    "(?:data\\s+(?:da\\s+)?coleta|coletado\\s+em|coleta|colhido\\s+em|data\\s+do\\s+exame)";
  const br = texto.match(
    new RegExp(`${rotulo}[^0-9]{0,24}?(\\d{2})\\/(\\d{2})\\/(\\d{4}|\\d{2})(?!\\d)`, "i"),
  );
  if (br) {
    const ano = br[3].length === 2 ? `20${br[3]}` : br[3];
    return `${ano}-${br[2]}-${br[1]}`;
  }
  const iso = texto.match(
    new RegExp(`${rotulo}[^0-9]{0,24}?(\\d{4})-(\\d{2})-(\\d{2})`, "i"),
  );
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  return null;
}

function laboratorioNoTexto(texto: string): string | null {
  const linha = texto
    .split("\n")
    .find((l) => /^\s*laborat[óo]rio\s*[:\-]/i.test(l));
  if (!linha) return null;
  const nome = linha.replace(/^\s*laborat[óo]rio\s*[:\-]\s*/i, "").trim();
  if (nome) return nome.slice(0, 80);
  return null;
}

type CandidatoLaudo = {
  item: ItemExtraidoLaudo;
  pontos: number;
  linha: number;
};

const RE_PREFIXO_RESULTADO =
  /^(?:[-•*]\s*)?(?:\d{1,3}[.)-]\s*)?(?:(?:exame|resultado|dosagem|marcador|analise|hemograma|serie vermelha|serie branca|plaquetas e coagulacao|coagulacao)\s*[:\-]?\s*)?$/;
const RE_TERMO_NAO_RESULTADO =
  /^(?:referencia|intervalo|faixa|valores?|normal|desejavel|meta|trimestre|fase|idade|gestante|crianca|adulto|homem|mulher|masculino|feminino|metodo|tecnica|equipamento|reagente|nota|observacao|interpretacao|comentario|interferencia|interferem|suplementacao|deficiencia|excesso|risco|doenca|diabetes|aumento|reducao|elevacao|diminuicao)\b/;
const SIGLAS_HEMOGRAMA = new Set(["ht", "hb", "hct", "hgb"]);

function prefixoEhResultado(prefixo: string): boolean {
  const limpo = prefixo.trim().replace(/^[\s;,:|•·\-_=~]+/, "");
  if (RE_PREFIXO_RESULTADO.test(limpo)) return true;
  // Código do exame antes do nome (ex.: "LAB-123 Vitamina D ...").
  return /^[a-z0-9]{2,}[-/][a-z0-9/-]+\s*$/.test(limpo);
}

function contextoHemograma(linhasNorm: string[], indice: number): boolean {
  const inicio = Math.max(0, indice - 12);
  const fim = Math.min(linhasNorm.length, indice + 4);
  return linhasNorm
    .slice(inicio, fim)
    .some((linha) =>
      /\b(hemograma|hemacias|eritrocitos|leucocitos|plaquetas|serie vermelha|serie branca)\b/.test(
        linha,
      ),
    );
}

function valorPlausivelSigla(marcador: Marcador, valor: number): boolean {
  if (marcador.id === "hematocrito") return valor >= 10 && valor <= 75;
  if (marcador.id === "hemoglobina") return valor >= 3 && valor <= 25;
  const ref = marcador.referencia_relatorio;
  if (ref.min !== undefined && ref.max !== undefined) {
    return valor >= ref.min * 0.1 && valor <= ref.max * 5;
  }
  if (ref.max !== undefined) return valor >= 0 && valor <= ref.max * 10;
  return valor >= 0;
}

/**
 * Parser do texto do laudo — só linha de RESULTADO vira item:
 * marcador no início da linha/estrutura, valor logo depois e
 * unidade compatível colada ao valor (ou conversão conhecida
 * declarada). Menção em nota interpretativa, texto corrido, linha
 * de referência/intervalo/trimestre/metodologia e unidade
 * incompatível são descartadas com motivo visível na conferência.
 * Havendo várias menções do mesmo marcador, fica a linha de
 * resultado mais completa; as outras aparecem como descartadas.
 */
export function analisarTextoLaudo(texto: string): LaudoExtraido {
  const linhasOriginais = texto
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const linhasNormOriginais = linhasOriginais.map((l) => normalizar(l));

  // Estrutura em duas linhas (coluna quebrada pelo OCR/PDF):
  // "Vitamina D" / "38 ng/mL 30 - 100" ou "Vitamina D 38" / "ng/mL".
  type LinhaEstruturada = { texto: string; indice: number; consumidas: number[] };
  const linhas: LinhaEstruturada[] = [];
  for (let i = 0; i < linhasOriginais.length; i++) {
    const atual = linhasOriginais[i];
    const proxima = linhasOriginais[i + 1];
    const atualNorm = linhasNormOriginais[i];
    const proximaNorm = proxima ? normalizar(proxima) : "";
    const marcadorSozinho =
      proxima &&
      !/\d/.test(atualNorm) &&
      INDICE_ALIASES.some(
        ({ aliasNorm }) =>
          atualNorm === aliasNorm ||
          atualNorm === `${aliasNorm}:` ||
          atualNorm === `${aliasNorm} resultado` ||
          atualNorm === `${aliasNorm} resultado:`,
      ) &&
      /^(?:[<>=≤≥]\s*)?-?\d/.test(proximaNorm);
    const unidadeNaProxima =
      proxima &&
      /-?\d(?:[.,]\d+)?\s*$/.test(atualNorm) &&
      unidadeAposValor(proximaNorm) !== null;
    if (marcadorSozinho || unidadeNaProxima) {
      linhas.push({ texto: `${atual} ${proxima}`, indice: i, consumidas: [i, i + 1] });
      i++;
    } else {
      linhas.push({ texto: atual, indice: i, consumidas: [i] });
    }
  }

  const candidatos: CandidatoLaudo[] = [];
  const descartados: MencaoDescartadaLaudo[] = [];
  const linhasComMencao = new Set<number>();

  function descartar(
    trecho: string,
    motivo: string,
    marcador: Marcador,
    alias: string,
    linha: number,
  ) {
    linhasComMencao.add(linha);
    if (
      descartados.length < 80 &&
      !descartados.some((d) => d.trecho === trecho && d.motivo === motivo)
    ) {
      descartados.push({
        trecho,
        motivo,
        marcador_id: marcador.id,
        nome_extraido: alias,
      });
    }
  }

  for (const { texto: linha, indice } of linhas) {
    const linhaNorm = normalizar(linha);

    // Todas as menções da linha; menção contida numa mais longa
    // (Hemoglobina dentro de Hemoglobina glicada) não concorre.
    type Ocorrencia = AliasIndexado & { inicio: number; fim: number };
    const ocorrencias: Ocorrencia[] = [];
    for (const indexado of INDICE_ALIASES) {
      const re = new RegExp(
        `(?:^|[^a-z0-9#])(${escaparRegex(indexado.aliasNorm)})(?=$|[^a-z0-9#])`,
        "g",
      );
      let achado: RegExpExecArray | null;
      while ((achado = re.exec(linhaNorm)) !== null) {
        const inicio = achado.index + achado[0].length - achado[1].length;
        ocorrencias.push({ ...indexado, inicio, fim: inicio + achado[1].length });
        if (re.lastIndex === achado.index) re.lastIndex++;
      }
    }
    const principais = ocorrencias
      .sort((a, b) => b.fim - b.inicio - (a.fim - a.inicio) || a.inicio - b.inicio)
      .filter(
        (ocorrencia, posicao, todas) =>
          !todas
            .slice(0, posicao)
            .some(
              (maior) =>
                ocorrencia.inicio >= maior.inicio && ocorrencia.fim <= maior.fim,
            ),
      )
      .sort((a, b) => a.inicio - b.inicio);

    for (const { marcador, alias, aliasNorm, inicio, fim } of principais) {
      if (marcador.tipo_resultado === "titulo") continue;
      const prefixo = linhaNorm.slice(0, inicio);
      let resto = linhaNorm.slice(fim).replace(/^[\s:\-–—=|]+/, "");
      // Parêntese explicativo logo após o nome: "Hemoglobina (Hb) 13,2".
      const parenteses = resto.match(/^\([^)]{1,40}\)\s*[:\-]?\s*/);
      if (parenteses && /^(?:resultado|valor|dosagem|[<>=≤≥-]?\s*\d|nao reagente|negativo|positivo|reagente|ausente|presente)/.test(resto.slice(parenteses[0].length))) {
        resto = resto.slice(parenteses[0].length);
      }
      // Descritor do próprio exame entre nome e valor:
      // "Vitamina D, 25-hidroxi: 38", "TSH ultrassensível 2,4".
      resto = resto.replace(
        /^(?:,?\s*(?:25[-\s]?oh|25[-\s]?hidroxi(?:vitamina\s*d)?|ultra[-\s]?sensivel|hba1c|a1c)\b\s*[:\-]?\s*)+/,
        "",
      );
      resto = resto.replace(
        /^(?:resultado|valor|dosagem|concentracao|nivel)\s*[:\-]?\s*/,
        "",
      );
      // Pontilhado de laudo ("Hemoglobina....... 13,2 g/dL"), que o
      // OCR costuma ler como letras soltas entre o nome e o valor.
      const temPontilhado = /\.{2,}|:{2,}/.test(linhaNorm.slice(fim));
      if (temPontilhado || contextoHemograma(linhasNormOriginais, indice)) {
        resto = resto.replace(
          /^[\s.:;|•·\-_=~?!«»'\"()\[\]]+(?:[a-z][a-z0-9]{0,23}[\s.:;|•·\-_=~?!«»'\"()\[\]]+){0,4}(?=[<>=≤≥]?\s*-?\d)/,
          "",
        );
      }
      const temNumeroOuUnidade =
        /\d/.test(resto) || RE_QUALITATIVO.test(resto) || unidadeAposValor(resto) !== null;

      if (!prefixoEhResultado(prefixo)) {
        if (temNumeroOuUnidade) {
          descartar(
            linha,
            "Menção em texto/nota, não no início de uma linha de resultado.",
            marcador,
            alias,
            indice,
          );
        }
        continue;
      }
      if (RE_TERMO_NAO_RESULTADO.test(resto)) {
        descartar(
          linha,
          "Linha de referência, nota ou metodologia — não é o resultado do exame.",
          marcador,
          alias,
          indice,
        );
        continue;
      }

      if (marcador.tipo_resultado !== "quantitativo") {
        const qualitativo = resto.match(RE_QUALITATIVO);
        if (!qualitativo) {
          if (temNumeroOuUnidade) {
            descartar(
              linha,
              "Sem resultado qualitativo logo depois do nome do exame.",
              marcador,
              alias,
              indice,
            );
          }
          continue;
        }
        linhasComMencao.add(indice);
        candidatos.push({
          linha: indice,
          pontos: 50 + Math.min(aliasNorm.length, 30),
          item: {
            id: marcador.id,
            marcador_id: marcador.id,
            nome_extraido: alias,
            trecho: linha,
            valor: null,
            valor_texto: qualitativo[0],
            unidade: marcador.unidade_padrao,
            referencia_laudo: null,
          },
        });
        continue;
      }

      const sinal = resto.match(/^[<>=≤≥]\s*/)?.[0].trim() ?? null;
      const restoNumero = sinal ? resto.slice(resto.indexOf(sinal) + sinal.length).trimStart() : resto;
      const numero = restoNumero.match(RE_NUMERO_ANCORADO);
      if (!numero) {
        if (temNumeroOuUnidade) {
          descartar(
            linha,
            "Sem valor logo depois do nome do exame — menção, não resultado.",
            marcador,
            alias,
            indice,
          );
        }
        continue;
      }
      const valorBruto = analisarNumero(numero[1]);
      const depoisValor = restoNumero.slice(numero[1].length);
      if (valorBruto === null || valorBruto < 0 || /^[ºª]/.test(depoisValor.trimStart())) {
        descartar(
          linha,
          "Número não é resultado (ordinal, trimestre, data ou valor inválido).",
          marcador,
          alias,
          indice,
        );
        continue;
      }
      // "Vitamina D 30 - 100 ng/mL" é faixa de referência, não resultado:
      // no resultado a unidade vem antes da faixa ("38 ng/mL 30 - 100").
      if (/^\s*(?:a|-|–|—|até)\s*-?\d/.test(depoisValor)) {
        descartar(
          linha,
          "Faixa de referência sem resultado antes dela.",
          marcador,
          alias,
          indice,
        );
        continue;
      }

      let unidadeLida = unidadeAposValor(depoisValor);
      let restoAposUnidade = unidadeLida
        ? depoisValor.slice(unidadeLida.consumido)
        : depoisValor;
      const semUnidade =
        marcador.unidade_padrao.includes("sem unidade") ||
        marcador.unidade_padrao === "índice" ||
        marcador.unidade_padrao === "título";
      if (!unidadeLida && !semUnidade) {
        // "Hemoglobina 13,2 (12,0 - 15,5 g/dL)": unidade na referência.
        const referenciaComUnidade = depoisValor.match(
          /^\s*\(\s*-?\d+(?:[.,]\d+)?\s*(?:a|-|–|—|até)\s*-?\d+(?:[.,]\d+)?\s+([a-zµ%][a-z0-9µ%/³^]*)\s*\)/,
        );
        const unidadeReferencia = referenciaComUnidade
          ? unidadeAposValor(referenciaComUnidade[1])
          : null;
        if (unidadeReferencia) {
          unidadeLida = unidadeReferencia;
          restoAposUnidade = depoisValor;
        }
      }
      let unidadeInferida = false;
      if (!unidadeLida && !semUnidade) {
        // Hemograma pontilhado: o OCR frequentemente perde a unidade
        // ("%" vira "$", "g/dL" vira "g", "fL" vira letras).
        // Só infere a unidade padrão com pontilhado/contexto de
        // hemograma, valor plausível e referência logo depois —
        // e a inferência vai declarada para ela conferir.
        const depoisLimpo = depoisValor.trimStart();
        const pareceReferenciaDepois =
          /^(?:[$%]|g\b|[a-z]{1,3}\b)?\s*(?:\(?\s*-?\d+(?:[.,]\d+)?\s*(?:a|-|–|—)\s*-?\d|#\s*-\s*#)/.test(
            depoisLimpo,
          ) ||
          /^[$%]/.test(depoisLimpo) ||
          // Hemograma pontilhado com colunas de referência depois:
          // unidade perdida no OCR, mas a estrutura da linha é clara.
          (temPontilhado &&
            contextoHemograma(linhasNormOriginais, indice) &&
            /^(?:[$%]|g\b|[a-z]{1,3}\b|-?\d)/.test(depoisLimpo));
        const plausivel =
          valorPlausivelSigla(marcador, valorBruto) &&
          !avisoValorAbsurdo(marcador, valorBruto);
        if (
          (temPontilhado || contextoHemograma(linhasNormOriginais, indice)) &&
          pareceReferenciaDepois &&
          plausivel
        ) {
          unidadeLida = { unidade: marcador.unidade_padrao, consumido: 0 };
          unidadeInferida = true;
        }
      }
      if (!unidadeLida && !semUnidade) {
        descartar(
          linha,
          "Sem unidade compatível logo depois do valor — confira e lance manualmente se for resultado.",
          marcador,
          alias,
          indice,
        );
        continue;
      }

      const unidadeOrigem = unidadeLida?.unidade ?? marcador.unidade_padrao;
      const fator = semUnidade && !unidadeLida ? 1 : fatorConversao(marcador, unidadeOrigem);
      if (fator === null) {
        descartar(
          linha,
          `Unidade incompatível com o marcador (${unidadeOrigem}; padrão ${marcador.unidade_padrao}) — não entrou como item aceitável.`,
          marcador,
          alias,
          indice,
        );
        continue;
      }
      const valor = valorBruto * fator;

      const siglaCurta = aliasNorm.length <= 3 || SIGLAS_HEMOGRAMA.has(aliasNorm);
      if (
        SIGLAS_HEMOGRAMA.has(aliasNorm) &&
        !contextoHemograma(linhasNormOriginais, indice)
      ) {
        descartar(
          linha,
          "Sigla curta sem contexto de hemograma por perto — confira e lance manualmente se for resultado.",
          marcador,
          alias,
          indice,
        );
        continue;
      }
      if (siglaCurta && !valorPlausivelSigla(marcador, valor)) {
        descartar(
          linha,
          "Valor implausível para esta sigla — provavelmente referência ou outra linha.",
          marcador,
          alias,
          indice,
        );
        continue;
      }
      if (
        marcador.unidade_padrao === "%" &&
        marcador.id !== "atividade-da-protrombina" &&
        valor > 100
      ) {
        descartar(
          linha,
          "Percentual acima de 100 — provavelmente não é o resultado deste marcador.",
          marcador,
          alias,
          indice,
        );
        continue;
      }

      const observacoes: string[] = [];
      if (unidadeInferida) {
        observacoes.push(
          `Unidade não lida com clareza nesta linha: assumida a padrão do marcador (${marcador.unidade_padrao}) só para conferência — confira na foto/laudo antes de aceitar.`,
        );
      }
      if (sinal) {
        observacoes.push(
          `Resultado impresso com sinal "${sinal}" no laudo: confira o limite antes de aceitar.`,
        );
      }
      if (marcador.unidade_padrao.startsWith("a confirmar")) {
        observacoes.push(
          `Marcador do catálogo expandido, ainda sem unidade padrão conferida: valor e unidade mantidos como impressos no laudo (${unidadeOrigem}) — confira antes de aceitar.`,
        );
      } else if (fator !== 1 || !unidadeEquivalente(unidadeOrigem, marcador.unidade_padrao)) {
        observacoes.push(
          `Unidade convertida de ${unidadeOrigem} para ${marcador.unidade_padrao}: ${formatarConvertido(valorBruto)} ${unidadeOrigem} = ${formatarConvertido(valor)} ${marcador.unidade_padrao}. Confira a conversão na conferência.`,
        );
      }
      const absurdo = avisoValorAbsurdo(marcador, valor);
      if (absurdo) observacoes.push(`Confira com atenção: ${absurdo}`);

      const referencia = referenciaAposResultado(restoAposUnidade, fator);
      const ref = marcador.referencia_relatorio;
      const dentroReferencia =
        ref.min !== undefined && ref.max !== undefined
          ? valor >= ref.min && valor <= ref.max
          : ref.max !== undefined
            ? valor <= ref.max
            : ref.min !== undefined
              ? valor >= ref.min
              : false;
      linhasComMencao.add(indice);
      candidatos.push({
        linha: indice,
        pontos:
          50 +
          Math.min(aliasNorm.length, 30) +
          (aliasNorm === normalizar(marcador.nome) ? 20 : 10) +
          (fator === 1 ? 20 : 10) +
          (referencia ? 10 : 0) +
          (dentroReferencia ? 10 : 0) -
          (absurdo ? 20 : 0) -
          (siglaCurta ? 10 : 0),
        item: {
          id: marcador.id,
          marcador_id: marcador.id,
          nome_extraido: alias,
          trecho: linha,
          valor,
          valor_texto: null,
          unidade: marcador.unidade_padrao.startsWith("a confirmar") ? unidadeOrigem : marcador.unidade_padrao,
          referencia_laudo: referencia,
          observacoes: observacoes.length ? observacoes : undefined,
        },
      });
    }
  }

  // Bloco de exame, padrão comum nos laudos dela: título do exame
  // numa linha, Material/Método no meio e "Resultado: valor unidade"
  // algumas linhas depois (ou "Resultado...... valor" pontilhado,
  // que o OCR lê com letras soltas). Só entra se o título for do lote reconhecível, as linhas do meio forem de material/método/coleta e o
  // resultado trouxer valor com unidade compatível (ou inferida e
  // declarada, como no hemograma). Nota/referência não vira bloco.
  const RE_ROTULO_RESULTADO =
    /^(?:[a-z]{1,3}\s+)?[^a-z0-9]*(?:resultado|tesultado|zesultado|hbsultado|resuitado)\b[\s.:;|•·\-_=~]*/;
  const RE_LINHA_MEIO_BLOCO =
    /^[^a-z0-9]*(?:material|metodo|setor|coleta|data|exame realizado|valores? de referencia|valor de referencia|idade|sexo|convenio|cadastro|emissao|paciente|medico|protocolo|unidade|automacao|obs|observacao|referencia|negativo|positivo|inferior|superior|adultos?|homem|homens|mulher|mulheres|prematuro|recem|crianca|criancas|todas as idades|limitrofe|alto|baixo|elevado|muito|intermediario|desejavel|normal|categoria de risco|de \d|formula)\b/;
  for (let posicao = 0; posicao < linhas.length; posicao++) {
    const titulo = linhas[posicao];
    const tituloNorm = normalizar(titulo.texto);
    const aliasTitulo = INDICE_ALIASES.find(({ aliasNorm }) => {
      if (!tituloNorm.startsWith(aliasNorm)) return false;
      const depois = tituloNorm[aliasNorm.length] ?? "";
      return !/[a-z0-9#]/.test(depois);
    });
    if (!aliasTitulo || aliasTitulo.marcador.tipo_resultado === "titulo") continue;
    const { marcador, alias, aliasNorm } = aliasTitulo;
    const restoTitulo = tituloNorm.slice(aliasNorm.length);
    // Título já com valor+unidade é linha de resultado comum (acima).
    if (/-?\d+(?:[.,]\d+)?\s*[a-zµ%][a-z0-9µ%/³]*/.test(restoTitulo)) continue;
    // Título dentro de nota/texto corrido não abre bloco.
    if (
      /\b(interferem|nota|observacao|interpretacao|metodo|referencia)\b/.test(restoTitulo) &&
      !/^(?:\s|:|-)/.test(restoTitulo)
    ) {
      continue;
    }
    for (let j = posicao + 1; j < Math.min(linhas.length, posicao + 8); j++) {
      const linhaMeio = linhas[j];
      const meioNorm = normalizar(linhaMeio.texto);
      let rotulo = meioNorm.match(RE_ROTULO_RESULTADO);
      // Perfil lipídico e afins: título + "Valores de Referência" e
      // o valor sozinho na coluna da esquerda, referência à direita
      // na mesma linha ("188 mg/dL Desejável inferior a ...").
      if (
        !rotulo &&
        marcador.tipo_resultado === "quantitativo" &&
        /valores? de referencia/.test(restoTitulo) &&
        /^[<>=≤≥]?\s*-?\d/.test(meioNorm)
      ) {
        rotulo = [""] as unknown as RegExpMatchArray;
      }
      if (!rotulo) {
        if (RE_LINHA_MEIO_BLOCO.test(meioNorm) || meioNorm.length <= 3) continue;
        // Outra linha qualquer (outro título, nota) fecha o bloco.
        break;
      }
      let resto = meioNorm.slice(rotulo[0].length);
      resto = resto.replace(
        /^[\s.:;|•·\-_=~?!«»'\"()\[\]]*(?:[a-z][a-z0-9]{0,23}[\s.:;|•·\-_=~?!«»'\"()\[\]]+){0,4}(?=[<>=≤≥]?\s*-?\d|nao reagente|negativo|positivo|reagente|ausente|presente)/,
        "",
      );
      // Repetição do nome/sigla depois do rótulo: "Resultado HbA1C: 5,7 %".
      resto = resto.replace(
        /^(?:hba1c|hbaic|gme|cme|resultado)\b\s*[:\-]?\s*/,
        "",
      );
      const trecho = `${titulo.texto} — ${linhaMeio.texto}`;
      if (marcador.tipo_resultado !== "quantitativo") {
        const qualitativo = resto.match(RE_QUALITATIVO);
        if (qualitativo) {
          linhasComMencao.add(titulo.indice);
          linhasComMencao.add(linhaMeio.indice);
          candidatos.push({
            linha: titulo.indice,
            pontos: 130,
            item: {
              id: marcador.id,
              marcador_id: marcador.id,
              nome_extraido: alias,
              trecho,
              valor: null,
              valor_texto: qualitativo[0],
              unidade: marcador.unidade_padrao,
              referencia_laudo: null,
            },
          });
        }
        break;
      }
      const sinal = resto.match(/^[<>=≤≥]\s*/)?.[0].trim() ?? null;
      const restoNumero = sinal
        ? resto.slice(resto.indexOf(sinal) + sinal.length).trimStart()
        : resto;
      const numero = restoNumero.match(RE_NUMERO_ANCORADO);
      if (!numero) break;
      const valorBruto = analisarNumero(numero[1]);
      if (valorBruto === null || valorBruto < 0) break;
      const depoisValor = restoNumero.slice(numero[1].length);
      if (/^\s*(?:a|-|–|—|até)\s*-?\d/.test(depoisValor)) break;
      let unidadeLida = unidadeAposValor(depoisValor);
      let unidadeInferida = false;
      const semUnidade =
        marcador.unidade_padrao.includes("sem unidade") ||
        marcador.unidade_padrao === "índice" ||
        marcador.unidade_padrao === "título";
      if (!unidadeLida && !semUnidade) {
        if (
          valorPlausivelSigla(marcador, valorBruto) &&
          !avisoValorAbsurdo(marcador, valorBruto)
        ) {
          unidadeLida = { unidade: marcador.unidade_padrao, consumido: 0 };
          unidadeInferida = true;
        } else {
          break;
        }
      }
      const unidadeOrigem = unidadeLida?.unidade ?? marcador.unidade_padrao;
      const fator =
        semUnidade && !unidadeLida ? 1 : fatorConversao(marcador, unidadeOrigem);
      if (fator === null) {
        descartar(
          trecho,
          `Unidade incompatível com o marcador (${unidadeOrigem}; padrão ${marcador.unidade_padrao}) — não entrou como item aceitável.`,
          marcador,
          alias,
          titulo.indice,
        );
        break;
      }
      const valor = valorBruto * fator;
      if (
        marcador.unidade_padrao === "%" &&
        marcador.id !== "atividade-da-protrombina" &&
        valor > 100
      ) {
        break;
      }
      const observacoes: string[] = [];
      if (unidadeInferida) {
        observacoes.push(
          `Unidade não lida com clareza neste bloco: assumida a padrão do marcador (${marcador.unidade_padrao}) só para conferência — confira no laudo antes de aceitar.`,
        );
      }
      if (sinal) {
        observacoes.push(
          `Resultado impresso com sinal "${sinal}" no laudo: confira o limite antes de aceitar.`,
        );
      }
      if (marcador.unidade_padrao.startsWith("a confirmar")) {
        observacoes.push(
          `Marcador do catálogo expandido, ainda sem unidade padrão conferida: valor e unidade mantidos como impressos no laudo (${unidadeOrigem}) — confira antes de aceitar.`,
        );
      } else if (fator !== 1 || !unidadeEquivalente(unidadeOrigem, marcador.unidade_padrao)) {
        observacoes.push(
          `Unidade convertida de ${unidadeOrigem} para ${marcador.unidade_padrao}: ${formatarConvertido(valorBruto)} ${unidadeOrigem} = ${formatarConvertido(valor)} ${marcador.unidade_padrao}. Confira a conversão na conferência.`,
        );
      }
      const absurdo = avisoValorAbsurdo(marcador, valor);
      if (absurdo) observacoes.push(`Confira com atenção: ${absurdo}`);
      const restoAposUnidade = unidadeLida
        ? depoisValor.slice(unidadeLida.consumido)
        : depoisValor;
      linhasComMencao.add(titulo.indice);
      linhasComMencao.add(linhaMeio.indice);
      candidatos.push({
        linha: titulo.indice,
        pontos: 130 + (unidadeInferida ? -15 : 0) - (absurdo ? 20 : 0),
        item: {
          id: marcador.id,
          marcador_id: marcador.id,
          nome_extraido: alias,
          trecho,
          valor,
          valor_texto: null,
          unidade: marcador.unidade_padrao.startsWith("a confirmar") ? unidadeOrigem : marcador.unidade_padrao,
          referencia_laudo: referenciaAposResultado(restoAposUnidade, fator),
          observacoes: observacoes.length ? observacoes : undefined,
        },
      });
      break;
    }
  }

  // Um item por marcador: fica a linha de resultado mais completa.
  const escolhidos = new Map<string, CandidatoLaudo>();
  for (const candidato of candidatos) {
    const atual = escolhidos.get(candidato.item.marcador_id);
    if (
      !atual ||
      candidato.pontos > atual.pontos ||
      (candidato.pontos === atual.pontos && candidato.linha < atual.linha)
    ) {
      escolhidos.set(candidato.item.marcador_id, candidato);
    }
  }
  for (const candidato of candidatos) {
    if (escolhidos.get(candidato.item.marcador_id) !== candidato) {
      descartar(
        candidato.item.trecho,
        "Outra menção do mesmo marcador; mantida a linha de resultado mais completa para conferência.",
        buscarMarcador(candidato.item.marcador_id) as Marcador,
        candidato.item.nome_extraido,
        candidato.linha,
      );
    }
  }
  const itens = [...escolhidos.values()]
    .sort((a, b) => a.linha - b.linha)
    .map((candidato, posicao) => ({
      ...candidato.item,
      id: `${candidato.item.marcador_id}-${posicao}`,
    }));

  const naoReconhecidos: string[] = [];
  for (const { texto: linha, indice } of linhas) {
    if (linhasComMencao.has(indice)) continue;
    const linhaNorm = normalizar(linha);
    if (
      /^(pagina|data|coleta|laboratorio|paciente|medico|solicitante|convenio|protocolo|idade|sexo|nascimento|nota|observacao|interpretacao|comentario|metodo|tecnica|referencia|intervalo|valores de referencia)\b/.test(
        linhaNorm,
      ) ||
      /\d{2}\/\d{2}\/\d{4}/.test(linha) ||
      RE_TERMO_NAO_RESULTADO.test(linhaNorm)
    ) {
      continue;
    }
    // Cara de resultado desconhecido: nome no início + valor + unidade.
    const pareceResultado =
      /^[a-z][a-z0-9 .()/-]{2,60}?\s+(?:[<>=≤≥]\s*)?-?\d+(?:[.,]\d+)?\s*[a-zµ%]/i.test(
        linhaNorm,
      ) &&
      (() => {
        const numero = linhaNorm.match(/\s-?\d+(?:[.,]\d+)?\s*/);
        return (
          numero !== null &&
          numero.index !== undefined &&
          unidadeAposValor(linhaNorm.slice(numero.index + numero[0].length)) !== null
        );
      })();
    if (pareceResultado && naoReconhecidos.length < 60) {
      naoReconhecidos.push(linha);
    }
  }

  return {
    data_coleta: dataColetaNoTexto(texto),
    laboratorio: laboratorioNoTexto(texto),
    itens,
    nao_reconhecidos: naoReconhecidos,
    descartados,
  };
}

/**
 * Avisos de conferência de um item extraído: unidade divergente da
 * padrão, valor absurdo, referência do laudo diferente da
 * cadastrada e duplicidade com o que já está lançado.
 */
export function avisosItemExtraido(
  item: ItemExtraidoLaudo,
  valorEditado: number | null,
  unidadeEditada: string,
  marcadoresJaLancados: string[],
): string[] {
  const marcador = buscarMarcador(item.marcador_id);
  if (!marcador) return [];
  const avisos: string[] = [...(item.observacoes ?? [])];
  if (
    item.confianca !== null &&
    item.confianca !== undefined &&
    item.confianca < LIMITE_CONFIANCA_BAIXA
  ) {
    avisos.push(
      `Leitura da foto com baixa confiança (${item.confianca}%): confira este valor dígito a dígito na foto antes de aceitar — foto torta, borrada ou com sombra pode trocar números.`,
    );
  }
  if (marcadoresJaLancados.includes(item.marcador_id)) {
    avisos.push(
      `${marcador.nome} já está lançado nesta análise: aceitar aqui não grava por cima — remova o lançamento anterior se quiser trocar pelo do laudo.`,
    );
  }
  if (!unidadeEquivalente(unidadeEditada, marcador.unidade_padrao)) {
    avisos.push(
      `Unidade editada (${unidadeEditada}) diferente da padrão do marcador (${marcador.unidade_padrao}): confira se o valor precisa de conversão antes de aceitar.`,
    );
  }
  if (valorEditado !== null) {
    const absurdo = avisoValorAbsurdo(marcador, valorEditado);
    if (absurdo && !avisos.some((aviso) => aviso.includes(absurdo))) {
      avisos.push(absurdo);
    }
  }
  if (item.referencia_laudo) {
    const ref = marcador.referencia_relatorio;
    const faixa = item.referencia_laudo.match(RE_REFERENCIA_FAIXA);
    if (
      faixa &&
      ref.min !== undefined &&
      ref.max !== undefined &&
      (analisarNumero(faixa[1]) !== ref.min || analisarNumero(faixa[2]) !== ref.max)
    ) {
      avisos.push(
        `Referência impressa no laudo (${item.referencia_laudo}) diferente da cadastrada (${ref.texto}, a confirmar): vale a do laudo para esta coleta; a cadastrada não é alterada sozinha.`,
      );
    }
  }
  return avisos;
}

/* ---------- Extração de texto do PDF no navegador ---------- */

function decodificarLiteralPdf(bruto: string): string {
  return bruto
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\([()\\])/g, "$1")
    .replace(/\\(\d{1,3})/g, (_, octal: string) =>
      String.fromCharCode(parseInt(octal, 8)),
    );
}

function decodificarHexPdf(hex: string): string {
  const limpo = hex.replace(/\s/g, "");
  const bytes: number[] = [];
  for (let i = 0; i + 1 < limpo.length; i += 2) {
    bytes.push(parseInt(limpo.slice(i, i + 2), 16));
  }
  // UTF-16BE com BOM, comum em PDFs gerados por sistemas de laudo.
  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    let texto = "";
    for (let i = 2; i + 1 < bytes.length; i += 2) {
      texto += String.fromCharCode((bytes[i] << 8) | bytes[i + 1]);
    }
    return texto;
  }
  return bytes.map((b) => String.fromCharCode(b)).join("");
}

function textoDoFluxoPdf(fluxo: string): string {
  const partes: string[] = [];
  const re =
    /\((?:\\.|[^()\\])*\)\s*Tj|\[(?:[^\]]*)\]\s*TJ|<([0-9A-Fa-f\s]+)>\s*Tj|\bT\*|\bTd\b|\bTD\b/g;
  let achado: RegExpExecArray | null;
  while ((achado = re.exec(fluxo)) !== null) {
    const trecho = achado[0];
    if (trecho === "T*" || trecho === "Td" || trecho === "TD") {
      partes.push("\n");
    } else if (achado[1] !== undefined) {
      partes.push(decodificarHexPdf(achado[1]));
    } else if (trecho.startsWith("[")) {
      const literais = trecho.match(/\((?:\\.|[^()\\])*\)/g) ?? [];
      partes.push(
        literais.map((l) => decodificarLiteralPdf(l.slice(1, -1))).join(""),
      );
      partes.push("\n");
    } else {
      partes.push(decodificarLiteralPdf(trecho.slice(1, trecho.lastIndexOf(")"))));
      partes.push("\n");
    }
  }
  return partes.join("");
}

async function inflar(bytes: Uint8Array): Promise<string | null> {
  try {
    const fluxo = new Blob([bytes as BlobPart])
      .stream()
      .pipeThrough(new DecompressionStream("deflate"));
    const buffer = await new Response(fluxo).arrayBuffer();
    return new TextDecoder("latin1").decode(buffer);
  } catch {
    return null;
  }
}

/**
 * Extrai o texto de um PDF com texto selecionável, no navegador,
 * sem biblioteca externa e sem enviar o arquivo a ninguém.
 * PDF escaneado/foto não tem texto: devolve texto curto e a tela
 * declara a limitação, pedindo lançamento manual.
 */
async function extrairTextoPdfLegado(arquivo: File): Promise<string> {
  const buffer = await arquivo.arrayBuffer();
  const bruto = new TextDecoder("latin1").decode(buffer);
  if (!bruto.startsWith("%PDF")) {
    throw new Error("Este arquivo não parece ser um PDF. Anexe o PDF do laudo.");
  }
  const textos: string[] = [];
  const reFluxo = /stream\r?\n/g;
  let achado: RegExpExecArray | null;
  while ((achado = reFluxo.exec(bruto)) !== null) {
    const inicio = achado.index + achado[0].length;
    const fim = bruto.indexOf("endstream", inicio);
    if (fim < 0) break;
    const cabecalho = bruto.slice(Math.max(0, achado.index - 400), achado.index);
    const conteudo = bruto.slice(inicio, fim).replace(/\r?\n$/, "");
    let fluxoTexto: string | null = null;
    if (/FlateDecode/.test(cabecalho)) {
      const bytes = new Uint8Array(conteudo.length);
      for (let i = 0; i < conteudo.length; i++) bytes[i] = conteudo.charCodeAt(i) & 0xff;
      fluxoTexto = await inflar(bytes);
    } else if (!/Filter/.test(cabecalho)) {
      fluxoTexto = conteudo;
    }
    if (fluxoTexto && /\b(Tj|TJ)\b/.test(fluxoTexto)) {
      textos.push(textoDoFluxoPdf(fluxoTexto));
    }
    reFluxo.lastIndex = fim + "endstream".length;
  }
  return textos.join("\n");
}


/**
 * Extrai o texto de um PDF com texto selecionável usando o pdf.js
 * (já usado no OCR), reconstruindo as linhas pelas coordenadas:
 * laudo é tabela (nome, valor, unidade, referência em colunas) e a
 * ordem crua dos fluxos do PDF embaralha as colunas. Roda no
 * navegador, sem enviar o arquivo a ninguém. Se o pdf.js falhar,
 * cai para o extrator simples acima.
 */
export async function extrairTextoPdf(arquivo: File): Promise<string> {
  try {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/ocr/pdf.worker.min.mjs";
    const dados = new Uint8Array(await arquivo.arrayBuffer());
    const tarefa = pdfjs.getDocument({ data: dados });
    const documento = await tarefa.promise;
    const paginas: string[] = [];
    try {
      for (let numero = 1; numero <= documento.numPages; numero++) {
        const pagina = await documento.getPage(numero);
        const conteudo = await pagina.getTextContent();
        type ItemTexto = { texto: string; x: number; y: number; largura: number };
        const itens: ItemTexto[] = [];
        for (const item of conteudo.items) {
          if (!("str" in item) || !item.str.trim()) continue;
          itens.push({
            texto: item.str,
            x: item.transform[4],
            y: item.transform[5],
            largura: item.width ?? 0,
          });
        }
        itens.sort((a, b) => b.y - a.y || a.x - b.x);
        const linhas: { y: number; itens: ItemTexto[] }[] = [];
        for (const item of itens) {
          const linha = linhas.find((l) => Math.abs(l.y - item.y) <= 2.5);
          if (linha) linha.itens.push(item);
          else linhas.push({ y: item.y, itens: [item] });
        }
        const textoPagina = linhas
          .map((linha) => {
            const ordenados = linha.itens.sort((a, b) => a.x - b.x);
            let texto = "";
            let fimAnterior: number | null = null;
            for (const item of ordenados) {
              if (fimAnterior !== null && item.x - fimAnterior > 4) texto += " ";
              texto += item.texto;
              fimAnterior = item.x + item.largura;
            }
            return texto.trim();
          })
          .filter(Boolean)
          .join("\n");
        paginas.push(textoPagina);
      }
    } finally {
      await tarefa.destroy().catch(() => undefined);
    }
    const texto = paginas.join("\n");
    if (texto.replace(/\s/g, "").length >= 40) return texto;
    return extrairTextoPdfLegado(arquivo);
  } catch {
    return extrairTextoPdfLegado(arquivo);
  }
}
