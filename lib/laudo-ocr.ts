/**
 * OCR local do laudo — foto (JPG/PNG/WebP) e PDF escaneado.
 *
 * Privacidade por desenho:
 * - o OCR (tesseract.js, Apache-2.0, português) roda no navegador
 *   dela, em Web Worker; a foto/PDF não é enviado a terceiros nem
 *   a IA externa;
 * - motor, worker e modelo de português são servidos do próprio
 *   domínio (/ocr), sem CDN: o navegador só conversa com o
 *   NutriExpert;
 * - as bibliotecas só são baixadas quando ela anexa foto ou PDF
 *   escaneado (import dinâmico), para não pesar nas outras telas;
 * - o texto lido alimenta o MESMO parser e a MESMA conferência
 *   item a item do PDF com texto: nada entra sem ela aceitar.
 */

export type OrigemLaudo = "pdf_texto" | "pdf_escaneado" | "foto";

export type PalavraOcr = { texto: string; confianca: number };

export type ResultadoOcr = {
  texto: string;
  paginas: number;
  /** Confiança média do OCR (0–100), quando a biblioteca fornece. */
  confianca_media: number | null;
  palavras: PalavraOcr[];
  /** Passadas de OCR feitas neste arquivo (leitura focada um a um). */
  passadas: number;
};

/** Abaixo disto a leitura é tratada como baixa confiança na tela. */
export const LIMITE_CONFIANCA_BAIXA = 70;

export function detectarTipoArquivo(arquivo: {
  name: string;
  type: string;
}): "pdf" | "imagem" | "outro" {
  const nome = arquivo.name.toLowerCase();
  if (arquivo.type === "application/pdf" || nome.endsWith(".pdf")) return "pdf";
  if (
    ["image/jpeg", "image/png", "image/webp"].includes(arquivo.type) ||
    /\.(jpe?g|png|webp)$/.test(nome)
  ) {
    return "imagem";
  }
  return "outro";
}

/**
 * Correções conservadoras de erros comuns de OCR, só onde o padrão
 * é inequívoco (unidades e separadores). Nunca mexe em número de
 * resultado: valor lido errado continua visível na conferência,
 * ao lado do trecho, para ela corrigir ou recusar.
 */
export function normalizarTextoOcr(texto: string): string {
  return texto
    .replace(/\b(mg|ng|pg|ug|µg|mcg|g)\/(?:d1|di|dI)\b/gi, "$1/dL")
    .replace(/\b(mg|ng|pg|ug|µg|mcg)\/(?:rnL|mi|mI|rni)\b/gi, "$1/mL")
    .replace(/\b(mg|ng|pg)\/rnl\b/gi, "$1/mL")
    .replace(/\bmUl\/L\b/g, "mUI/L")
    .replace(/\bµUl\/mL\b/g, "µUI/mL")
    .replace(/\buUl\/mL\b/g, "uUI/mL")
    .replace(/\/mm3\b/g, "/mm³")
    .replace(/[|]/g, " ")
    .replace(/[ \t]+/g, " ");
}

function normalizarPalavra(palavra: string): string {
  return palavra
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

/**
 * Confiança média das palavras do OCR que aparecem no trecho do
 * item. Sem palavra casada, devolve null — a tela não inventa
 * confiança.
 */
export function confiancaDoTrecho(
  palavras: PalavraOcr[],
  trecho: string,
): number | null {
  if (!palavras.length) return null;
  const doTrecho = new Set(
    trecho.split(/\s+/).map(normalizarPalavra).filter(Boolean),
  );
  const casadas = palavras.filter((p) => doTrecho.has(normalizarPalavra(p.texto)));
  if (!casadas.length) return null;
  const soma = casadas.reduce((total, p) => total + p.confianca, 0);
  return Math.round(soma / casadas.length);
}

export type ControleOcr = { cancelado: boolean };

export type ProgressoOcr = {
  /** Página atual (1-based) e total, quando conhecido. */
  pagina: number;
  totalPaginas: number;
  /** 0–100 dentro da página/etapa atual. */
  percentual: number;
  etapa: string;
};

type AoProgredir = (progresso: ProgressoOcr) => void;

const MAX_PAGINAS_PDF = 20;

async function criarWorkerOcr(aoProgredir: AoProgredir, pagina: () => [number, number]) {
  const Tesseract = (await import("tesseract.js")).default;
  const worker = await Tesseract.createWorker("por", undefined, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr",
    langPath: "/ocr/lang",
    logger: (mensagem) => {
      const [atual, total] = pagina();
      aoProgredir({
        pagina: atual,
        totalPaginas: total,
        percentual: Math.round((mensagem.progress ?? 0) * 100),
        etapa:
          mensagem.status === "recognizing text"
            ? "Lendo o texto"
            : "Preparando a leitura",
      });
    },
  });
  // Bloco uniforme + espaços entre colunas preservados: laudo é
  // tabela (nome, valor, unidade, referência), não texto corrido.
  await worker
    .setParameters({
      tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK,
      preserve_interword_spaces: "1",
    })
    .catch(() => undefined);
  return worker;
}

function palavrasDaPagina(dados: {
  blocks?: { paragraphs: { lines: { words: { text: string; confidence: number }[] }[] }[] }[] | null;
}): PalavraOcr[] {
  const palavras: PalavraOcr[] = [];
  for (const bloco of dados.blocks ?? []) {
    for (const paragrafo of bloco.paragraphs ?? []) {
      for (const linha of paragrafo.lines ?? []) {
        for (const palavra of linha.words ?? []) {
          if (palavra.text?.trim()) {
            palavras.push({ texto: palavra.text, confianca: palavra.confidence });
          }
        }
      }
    }
  }
  return palavras;
}

/**
 * Pré-processamento leve para o OCR: tons de cinza, contraste
 * esticado pelos percentis da própria página e binarização suave
 * (empurra o muito escuro/claro, sem apagar o meio-tom de foto
 * com sombra). Roda no canvas, no aparelho dela.
 */
function preprocessarCanvas(canvas: HTMLCanvasElement, limiar: false | number = false) {
  const contexto = canvas.getContext("2d");
  if (!contexto) return;
  const imagem = contexto.getImageData(0, 0, canvas.width, canvas.height);
  const dados = imagem.data;
  const histograma = new Array<number>(256).fill(0);
  const cinzas = new Uint8ClampedArray(canvas.width * canvas.height);
  for (let i = 0, j = 0; i < dados.length; i += 4, j++) {
    const cinza = Math.round(
      0.299 * dados[i] + 0.587 * dados[i + 1] + 0.114 * dados[i + 2],
    );
    cinzas[j] = cinza;
    histograma[cinza]++;
  }
  const total = cinzas.length;
  let acumulado = 0;
  let piso = 0;
  let teto = 255;
  for (let tom = 0; tom < 256; tom++) {
    acumulado += histograma[tom];
    if (acumulado <= total * 0.02) piso = tom;
    if (acumulado <= total * 0.98) teto = tom;
  }
  const amplitude = Math.max(40, teto - piso);
  for (let i = 0, j = 0; i < dados.length; i += 4, j++) {
    let valor = ((cinzas[j] - piso) / amplitude) * 255;
    valor = Math.min(255, Math.max(0, valor));
    if (limiar) {
      // Segunda leitura binarizada: nos laudos escaneados dela, ela
      // recupera linhas do hemograma e títulos que a leitura suave
      // perde (e vice-versa) — os textos são juntados e o parser
      // fica com a linha de resultado mais completa de cada marcador.
      valor = valor < limiar ? 0 : 255;
    } else {
      // Binarização leve: só os extremos viram preto/branco puro.
      if (valor < 70) valor = Math.round(valor * 0.55);
      else if (valor > 185) valor = Math.round(255 - (255 - valor) * 0.55);
    }
    dados[i] = valor;
    dados[i + 1] = valor;
    dados[i + 2] = valor;
    dados[i + 3] = 255;
  }
  contexto.putImageData(imagem, 0, 0);
}

/** Prepara a foto num canvas: amplia foto pequena, limita a enorme. */
async function canvasDaImagem(arquivo: File): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(arquivo);
  const larguraAlvo = Math.min(3600, Math.max(2400, bitmap.width));
  const escala = Math.min(3, larguraAlvo / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  const contexto = canvas.getContext("2d");
  if (!contexto) throw new Error("Não foi possível preparar a foto para leitura.");
  contexto.imageSmoothingEnabled = true;
  contexto.imageSmoothingQuality = "high";
  contexto.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas;
}

function clonarCanvas(origem: HTMLCanvasElement): HTMLCanvasElement {
  const copia = document.createElement("canvas");
  copia.width = origem.width;
  copia.height = origem.height;
  copia.getContext("2d")?.drawImage(origem, 0, 0);
  return copia;
}

type WorkerOcr = Awaited<ReturnType<typeof criarWorkerOcr>>;

/**
 * Leitura focada num arquivo só (um exame por vez): duas passadas
 * sempre no escaneado/foto — suave + binarizada — e uma terceira
 * com outro contraste quando a confiança continua baixa. Os textos
 * são juntados; o parser deduplica por marcador e a conferência
 * item a item continua obrigatória.
 */
async function reconhecerCanvas(
  worker: WorkerOcr,
  canvasBruto: HTMLCanvasElement,
  controle: ControleOcr,
): Promise<{
  texto: string;
  confianca: number | null;
  palavras: PalavraOcr[];
  passadas: number;
}> {
  const leituras: { texto: string; confianca: number | null; palavras: PalavraOcr[] }[] = [];
  const variantes: (false | number)[] = [false, 170];
  for (const variante of variantes) {
    const canvas = clonarCanvas(canvasBruto);
    preprocessarCanvas(canvas, variante);
    const leitura = await worker.recognize(canvas, {}, { text: true, blocks: true });
    if (controle.cancelado) throw new Error("Leitura cancelada.");
    leituras.push({
      texto: leitura.data.text ?? "",
      confianca:
        typeof leitura.data.confidence === "number"
          ? Math.round(leitura.data.confidence)
          : null,
      palavras: palavrasDaPagina(leitura.data),
    });
  }
  const melhor = Math.max(...leituras.map((l) => l.confianca ?? 0));
  if (melhor < 85) {
    const canvas = clonarCanvas(canvasBruto);
    preprocessarCanvas(canvas, 205);
    const leitura = await worker.recognize(canvas, {}, { text: true, blocks: true });
    if (controle.cancelado) throw new Error("Leitura cancelada.");
    leituras.push({
      texto: leitura.data.text ?? "",
      confianca:
        typeof leitura.data.confidence === "number"
          ? Math.round(leitura.data.confidence)
          : null,
      palavras: palavrasDaPagina(leitura.data),
    });
  }
  const confiancas = leituras
    .map((l) => l.confianca)
    .filter((c): c is number => c !== null);
  return {
    texto: leituras.map((l) => l.texto).join("\n"),
    confianca: confiancas.length
      ? Math.round(confiancas.reduce((a, b) => a + b, 0) / confiancas.length)
      : null,
    palavras: leituras.flatMap((l) => l.palavras),
    passadas: leituras.length,
  };
}

/** OCR de uma foto do laudo, no navegador. */
export async function ocrFoto(
  arquivo: File,
  aoProgredir: AoProgredir,
  controle: ControleOcr,
): Promise<ResultadoOcr> {
  const canvas = await canvasDaImagem(arquivo);
  const worker = await criarWorkerOcr(aoProgredir, () => [1, 1]);
  try {
    if (controle.cancelado) throw new Error("Leitura cancelada.");
    const leitura = await reconhecerCanvas(worker, canvas, controle);
    return {
      texto: normalizarTextoOcr(leitura.texto),
      paginas: 1,
      confianca_media: leitura.confianca,
      palavras: leitura.palavras,
      passadas: leitura.passadas,
    };
  } finally {
    await worker.terminate().catch(() => undefined);
  }
}

/**
 * OCR de PDF escaneado: cada página é desenhada como imagem no
 * navegador (pdf.js, Apache-2.0) e lida página a página, com
 * progresso e cancelamento entre páginas.
 */
export async function ocrPdfEscaneado(
  arquivo: File,
  aoProgredir: AoProgredir,
  controle: ControleOcr,
): Promise<ResultadoOcr> {
  const pdfjs = await import("pdfjs-dist");
  // Worker servido do próprio domínio (copiado no prebuild).
  pdfjs.GlobalWorkerOptions.workerSrc = "/ocr/pdf.worker.min.mjs";
  const dados = new Uint8Array(await arquivo.arrayBuffer());
  const tarefa = pdfjs.getDocument({ data: dados });
  const documento = await tarefa.promise;
  const total = Math.min(documento.numPages, MAX_PAGINAS_PDF);
  let paginaAtual = 1;
  const worker = await criarWorkerOcr(aoProgredir, () => [paginaAtual, total]);
  const textos: string[] = [];
  const palavras: PalavraOcr[] = [];
  const confiancas: number[] = [];
  let passadas = 0;
  try {
    for (let numero = 1; numero <= total; numero++) {
      if (controle.cancelado) throw new Error("Leitura cancelada.");
      paginaAtual = numero;
      aoProgredir({
        pagina: numero,
        totalPaginas: total,
        percentual: 0,
        etapa: "Preparando a página",
      });
      const pagina = await documento.getPage(numero);
      const viewport = pagina.getViewport({ scale: 3.2 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const contexto = canvas.getContext("2d");
      if (!contexto) throw new Error("Não foi possível preparar a página para leitura.");
      await pagina.render({ canvas, canvasContext: contexto, viewport }).promise;
      if (controle.cancelado) throw new Error("Leitura cancelada.");
      const leitura = await reconhecerCanvas(worker, canvas, controle);
      textos.push(leitura.texto);
      palavras.push(...leitura.palavras);
      if (leitura.confianca !== null) confiancas.push(leitura.confianca);
      passadas = Math.max(passadas, leitura.passadas);
    }
  } finally {
    await worker.terminate().catch(() => undefined);
    await tarefa.destroy().catch(() => undefined);
  }
  return {
    texto: normalizarTextoOcr(textos.join("\n")),
    paginas: total,
    confianca_media: confiancas.length
      ? Math.round(confiancas.reduce((a, b) => a + b, 0) / confiancas.length)
      : null,
    palavras,
    passadas,
  };
}
