import { analisarNumero, avisoValorAbsurdo } from "@/lib/fase-b";
import { MARCADORES, buscarMarcador, type Marcador } from "@/lib/marcadores";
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
  /** Linhas com cara de resultado que não casaram com os 92. */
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
function aliasesDoMarcador(marcador: Marcador): string[] {
  const nomes = [marcador.nome, ...marcador.sinonimos];
  // Nome com parêntese explicativa também casa sem ela (ex.: HCM).
  const semParenteses = marcador.nome.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  if (semParenteses && semParenteses !== marcador.nome) nomes.push(semParenteses);
  return [...new Set(nomes.map((n) => n.trim()).filter((n) => n.length >= 2))].sort(
    (a, b) => b.length - a.length,
  );
}

type AliasIndexado = { marcador: Marcador; alias: string; aliasNorm: string };

const INDICE_ALIASES: AliasIndexado[] = MARCADORES.flatMap((marcador) =>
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
  const padroes = [
    /(?:data\s+(?:da\s+)?coleta|coletado\s+em|coleta|colhido\s+em|data\s+do\s+exame)\D{0,20}?(\d{2})\/(\d{2})\/(\d{4})/i,
    /(?:data\s+(?:da\s+)?coleta|coletado\s+em|coleta|colhido\s+em|data\s+do\s+exame)\D{0,20}?(\d{4})-(\d{2})-(\d{2})/i,
  ];
  const br = texto.match(padroes[0]);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  const iso = texto.match(padroes[1]);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  return null;
}

function laboratorioNoTexto(texto: string): string | null {
  const linha = texto
    .split("\n")
    .find((l) => /^\s*laborat[óo]rio\s*[:\-]/i.test(l));
  if (!linha) return null;
  const nome = linha.replace(/^\s*laborat[óo]rio\s*[:\-]\s*/i, "").trim();
  return nome ? nome.slice(0, 80) : null;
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
  const limpo = prefixo.trim();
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
        `(?:^|[^a-z0-9])(${escaparRegex(indexado.aliasNorm)})(?=$|[^a-z0-9])`,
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
      if (sinal) {
        observacoes.push(
          `Resultado impresso com sinal "${sinal}" no laudo: confira o limite antes de aceitar.`,
        );
      }
      if (fator !== 1 || !unidadeEquivalente(unidadeOrigem, marcador.unidade_padrao)) {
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
          unidade: marcador.unidade_padrao,
          referencia_laudo: referencia,
          observacoes: observacoes.length ? observacoes : undefined,
        },
      });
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
export async function extrairTextoPdf(arquivo: File): Promise<string> {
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
