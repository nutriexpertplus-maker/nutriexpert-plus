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
};

export type LaudoExtraido = {
  data_coleta: string | null;
  laboratorio: string | null;
  itens: ItemExtraidoLaudo[];
  /** Linhas com cara de resultado que não casaram com os 92. */
  nao_reconhecidos: string[];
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
  observacao: string;
};

const UNIDADES_CONHECIDAS = [
  "milhões/mm³", "milhoes/mm3", "mil/mm³", "mil/mm3", "/mm³", "/mm3",
  "g/dL", "mg/dL", "µg/dL", "ug/dL", "mcg/dL", "ng/mL", "pg/mL",
  "µg/L", "ug/L", "mcg/L", "ng/dL", "mg/L", "g/L", "UI/L", "U/L",
  "mUI/L", "µUI/mL", "uUI/mL", "mU/L", "mmol/L", "mEq/L", "nmol/L",
  "pmol/L", "fL", "pg", "%", "x10³/µL", "x10^3/uL", "10³/µL",
];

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
const RE_REFERENCIA_FAIXA =
  /(-?\d+(?:[.,]\d+)?)\s*(?:a|-|–|—|até)\s*(-?\d+(?:[.,]\d+)?)/i;
const RE_REFERENCIA_LIMITE = /([<>]=?|até|acima de|abaixo de)\s*(-?\d+(?:[.,]\d+)?)/i;
const RE_QUALITATIVO =
  /\b(negativo|positivo|reagente|não reagente|nao reagente|ausente|presente|normal|alterado|indetectável|indetectavel)\b/i;

function unidadeNaLinha(resto: string): string | null {
  const restoNorm = normalizar(resto);
  // Da mais longa para a curta: mUI/L antes de UI/L, ng/mL antes de g/L.
  const ordenadas = [...UNIDADES_CONHECIDAS].sort((a, b) => b.length - a.length);
  for (const unidade of ordenadas) {
    if (restoNorm.includes(normalizar(unidade))) return unidade;
  }
  return null;
}

function referenciaNaLinha(resto: string): string | null {
  const faixa = resto.match(RE_REFERENCIA_FAIXA);
  if (faixa) return `${faixa[1]} - ${faixa[2]}`;
  const limite = resto.match(RE_REFERENCIA_LIMITE);
  if (limite) return `${limite[1]} ${limite[2]}`;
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

/**
 * Parser genérico do texto do laudo: reconhece marcadores dos 92
 * pelos nomes/sinônimos, com valor, unidade e referência impressa
 * quando estão na mesma linha. Linha com cara de resultado que não
 * casa vai para não reconhecidos — nunca vira chute.
 */
export function analisarTextoLaudo(texto: string): LaudoExtraido {
  const linhas = texto
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const itens: ItemExtraidoLaudo[] = [];
  const naoReconhecidos: string[] = [];

  for (const linha of linhas) {
    const linhaNorm = normalizar(linha);
    let casou = false;
    for (const { marcador, alias, aliasNorm } of INDICE_ALIASES) {
      const re = new RegExp(
        `(?:^|[^a-z0-9])${escaparRegex(aliasNorm)}(?=$|[^a-z0-9])`,
      );
      const achado = linhaNorm.match(re);
      if (!achado || achado.index === undefined) continue;
      const fimAlias = achado.index + achado[0].length;
      const resto = linha.slice(Math.min(fimAlias, linha.length));
      const restoLimpo = resto.replace(/^[\s:\-–—=]+/, "");

      if (marcador.tipo_resultado === "quantitativo") {
        const numero = restoLimpo.match(RE_NUMERO);
        if (!numero || numero.index === undefined) continue;
        const depoisValor = restoLimpo.slice(numero.index + numero[0].length);
        itens.push({
          id: `${marcador.id}-${itens.length}`,
          marcador_id: marcador.id,
          nome_extraido: alias,
          trecho: linha,
          valor: analisarNumero(numero[0]),
          valor_texto: null,
          unidade: unidadeNaLinha(depoisValor) ?? marcador.unidade_padrao,
          referencia_laudo: referenciaNaLinha(depoisValor),
        });
      } else {
        const qualitativo = restoLimpo.match(RE_QUALITATIVO);
        if (!qualitativo) continue;
        itens.push({
          id: `${marcador.id}-${itens.length}`,
          marcador_id: marcador.id,
          nome_extraido: alias,
          trecho: linha,
          valor: null,
          valor_texto: qualitativo[0],
          unidade: marcador.unidade_padrao,
          referencia_laudo: null,
        });
      }
      casou = true;
      break;
    }
    if (casou) continue;
    // Cara de resultado sem marcador conhecido: número + unidade ou
    // faixa de referência, fora de cabeçalho/data/página.
    const pareceResultado =
      RE_NUMERO.test(linha) &&
      (unidadeNaLinha(linha) !== null || RE_REFERENCIA_FAIXA.test(linha)) &&
      !/^(p[áa]gina|data|coleta|laborat[óo]rio|paciente|m[ée]dico|solicitante|conv[êe]nio|protocolo|idade|sexo|nascimento)\b/i.test(
        linha,
      ) &&
      !/\d{2}\/\d{2}\/\d{4}/.test(linha);
    if (pareceResultado && naoReconhecidos.length < 60) {
      naoReconhecidos.push(linha);
    }
  }

  return {
    data_coleta: dataColetaNoTexto(texto),
    laboratorio: laboratorioNoTexto(texto),
    itens,
    nao_reconhecidos: naoReconhecidos,
  };
}

function unidadeEquivalente(a: string, b: string): boolean {
  const norm = (u: string) =>
    normalizar(u).replace(/µ/g, "u").replace(/³/g, "3").replace(/\s/g, "");
  return norm(a) === norm(b);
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
  const avisos: string[] = [];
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
      `Unidade do laudo (${unidadeEditada}) diferente da padrão do marcador (${marcador.unidade_padrao}): confira se o valor precisa de conversão antes de aceitar — o sistema não converte sozinho.`,
    );
  }
  if (valorEditado !== null) {
    const absurdo = avisoValorAbsurdo(marcador, valorEditado);
    if (absurdo) avisos.push(absurdo);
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
