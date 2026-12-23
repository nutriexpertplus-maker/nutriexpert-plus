// Copia os arquivos do OCR (tesseract.js) de node_modules para
// public/ocr, para serem servidos do próprio domínio — sem CDN,
// sem o navegador falar com terceiros ao ler foto/PDF escaneado.
// Roda em predev/prebuild; os arquivos copiados não vão para o Git
// (o modelo de português em public/ocr/lang vai, é dado de idioma).
import { copyFileSync, mkdirSync } from "node:fs";

const destino = new URL("../public/ocr/", import.meta.url).pathname;
mkdirSync(destino, { recursive: true });

const arquivos = [
  ["../node_modules/tesseract.js/dist/worker.min.js", "worker.min.js"],
  // Worker do pdf.js (renderiza página de PDF escaneado).
  ["../node_modules/pdfjs-dist/build/pdf.worker.min.mjs", "pdf.worker.min.mjs"],
  // Variantes LSTM do motor: o worker escolhe conforme o suporte
  // a SIMD do navegador; só uma é baixada por leitura.
  ["../node_modules/tesseract.js-core/tesseract-core-lstm.wasm.js", "tesseract-core-lstm.wasm.js"],
  ["../node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js", "tesseract-core-simd-lstm.wasm.js"],
  ["../node_modules/tesseract.js-core/tesseract-core-relaxedsimd-lstm.wasm.js", "tesseract-core-relaxedsimd-lstm.wasm.js"],
];

for (const [origem, nome] of arquivos) {
  copyFileSync(new URL(origem, import.meta.url).pathname, `${destino}${nome}`);
}
console.log("OCR local copiado para public/ocr (worker + motor).");
