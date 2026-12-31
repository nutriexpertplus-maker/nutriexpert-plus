/**
 * PDF do relatório gerado pelo próprio sistema (30/12/2026).
 *
 * Antes o "Baixar PDF" era a impressão do navegador, que carimbava
 * data, título, URL e página em cabeçalho/rodapé — a proprietária
 * rejeitou: quer o modelo limpo do caderno dela. Este gerador monta
 * um PDF A4 simples, sem cabeçalho/rodapé de navegador, sem URL e
 * sem página impressa: só marca, paciente, período, seções e tabela.
 */

export type LinhaPdfTabela = {
  nome: string;
  valores: string[];
  faixa: string;
  leitura: string;
  grupo?: string;
};

export type RelatorioPdf = {
  marca: string;
  contato?: string;
  titulo: string;
  paciente: string;
  contexto?: string;
  periodo: string;
  secoes: { titulo: string; texto: string }[];
  tabela?: {
    datas: string[];
    linhas: LinhaPdfTabela[];
  };
  assinaturaNome?: string;
  assinaturaRegistro?: string;
  assinaturaTexto?: string;
};

const LARGURA = 595.28; // A4 pt
const ALTURA = 841.89;
const MARGEM = 48;
const LARGURA_TEXTO = LARGURA - MARGEM * 2;

function escaparPdf(texto: string): string {
  return texto
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, (c) => {
      const mapa: Record<string, string> = {
        "–": "-", "—": "-", "→": "->", "·": ".", "µ": "u",
        "“": '"', "”": '"', "‘": "'", "’": "'", "•": "-",
        "✔": "", "🔸": "-",
      };
      return mapa[c] ?? "";
    });
}

function larguraAproximada(texto: string, tamanho: number, negrito = false): number {
  return texto.length * tamanho * (negrito ? 0.56 : 0.5);
}

function quebrar(texto: string, tamanho: number, largura: number, negrito = false): string[] {
  const palavras = texto.replace(/\*\*/g, "").split(/\s+/).filter(Boolean);
  if (!palavras.length) return [""];
  const linhas: string[] = [];
  let atual = "";
  for (const palavra of palavras) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (larguraAproximada(tentativa, tamanho, negrito) > largura && atual) {
      linhas.push(atual);
      atual = palavra;
    } else {
      atual = tentativa;
    }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

class MontadorPdf {
  paginas: string[][] = [[]];
  y = ALTURA - MARGEM;

  private pagina() {
    return this.paginas[this.paginas.length - 1];
  }

  novaPaginaSePreciso(altura: number) {
    if (this.y - altura < MARGEM) {
      this.paginas.push([]);
      this.y = ALTURA - MARGEM;
    }
  }

  texto(
    texto: string,
    opcoes: {
      tamanho?: number;
      negrito?: boolean;
      cor?: [number, number, number];
      x?: number;
      largura?: number;
      espacoDepois?: number;
      alturaLinha?: number;
    } = {},
  ) {
    const tamanho = opcoes.tamanho ?? 10;
    const alturaLinha = opcoes.alturaLinha ?? tamanho * 1.45;
    const x = opcoes.x ?? MARGEM;
    const largura = opcoes.largura ?? LARGURA_TEXTO - (x - MARGEM);
    const [r, g, b] = opcoes.cor ?? [0.14, 0.19, 0.16];
    for (const linha of quebrar(texto, tamanho, largura, opcoes.negrito)) {
      this.novaPaginaSePreciso(alturaLinha);
      this.y -= alturaLinha;
      this.pagina().push(
        `BT /${opcoes.negrito ? "F2" : "F1"} ${tamanho} Tf ${r} ${g} ${b} rg ${x.toFixed(1)} ${this.y.toFixed(1)} Td (${escaparPdf(linha)}) Tj ET`,
      );
    }
    this.y -= opcoes.espacoDepois ?? 0;
  }

  linhaHorizontal(cor: [number, number, number] = [0.1, 0.48, 0.3], espessura = 1.4) {
    this.novaPaginaSePreciso(10);
    this.y -= 6;
    this.pagina().push(
      `${cor[0]} ${cor[1]} ${cor[2]} RG ${espessura} w ${MARGEM} ${this.y.toFixed(1)} m ${LARGURA - MARGEM} ${this.y.toFixed(1)} l S`,
    );
    this.y -= 8;
  }

  retangulo(x: number, largura: number, altura: number, cor: [number, number, number]) {
    this.pagina().push(
      `${cor[0]} ${cor[1]} ${cor[2]} rg ${x.toFixed(1)} ${(this.y - altura).toFixed(1)} ${largura.toFixed(1)} ${altura.toFixed(1)} re f`,
    );
  }

  celula(
    texto: string,
    x: number,
    largura: number,
    opcoes: { negrito?: boolean; cor?: [number, number, number]; tamanho?: number } = {},
  ) {
    const tamanho = opcoes.tamanho ?? 7.6;
    const [r, g, b] = opcoes.cor ?? [0.14, 0.19, 0.16];
    const linhas = quebrar(texto, tamanho, largura - 6, opcoes.negrito).slice(0, 3);
    linhas.forEach((linha, indice) => {
      this.pagina().push(
        `BT /${opcoes.negrito ? "F2" : "F1"} ${tamanho} Tf ${r} ${g} ${b} rg ${(x + 3).toFixed(1)} ${(this.y - 11 - indice * 9.5).toFixed(1)} Td (${escaparPdf(linha)}) Tj ET`,
      );
    });
    return Math.max(16, linhas.length * 9.5 + 7);
  }

  paginaLinhaFina() {
    this.pagina().push(
      `0.88 0.92 0.89 RG 0.6 w ${MARGEM} ${this.y.toFixed(1)} m ${LARGURA - MARGEM} ${this.y.toFixed(1)} l S`,
    );
  }

  paginaLinhaAssinatura() {
    this.pagina().push(
      `0.62 0.7 0.65 RG 0.8 w ${MARGEM} ${this.y.toFixed(1)} m ${MARGEM + 240} ${this.y.toFixed(1)} l S`,
    );
    this.y -= 6;
  }
}

function montarConteudo(relatorio: RelatorioPdf): string[] {
  const pdf = new MontadorPdf();
  const verdeEscuro: [number, number, number] = [0.05, 0.24, 0.16];
  const verde: [number, number, number] = [0.1, 0.48, 0.3];
  const suave: [number, number, number] = [0.36, 0.43, 0.39];

  pdf.texto(relatorio.marca, { tamanho: 10, negrito: true, cor: verdeEscuro });
  if (relatorio.contato) pdf.texto(relatorio.contato, { tamanho: 8.5, cor: suave });
  pdf.y -= 8;
  pdf.texto("AVALIAÇÃO CLÍNICA E NUTRICIONAL INTEGRADA", {
    tamanho: 7.5, negrito: true, cor: verde, espacoDepois: 2,
  });
  pdf.texto(relatorio.titulo, { tamanho: 19, negrito: true, cor: verdeEscuro, alturaLinha: 24 });
  pdf.texto(
    `Paciente: ${relatorio.paciente}${relatorio.contexto ? ` · ${relatorio.contexto}` : ""}`,
    { tamanho: 10.5, espacoDepois: 1 },
  );
  pdf.texto(relatorio.periodo, { tamanho: 9.5, cor: suave });
  pdf.linhaHorizontal(verde, 2);
  pdf.y -= 4;

  const secoes = relatorio.secoes;
  secoes.forEach((secao, indice) => {
    pdf.novaPaginaSePreciso(46);
    pdf.y -= 8;
    pdf.texto(`${indice + 1}. ${secao.titulo}`, {
      tamanho: 12.5, negrito: true, cor: verdeEscuro, alturaLinha: 17, espacoDepois: 3,
    });
    for (const linhaBruta of secao.texto.split("\n")) {
      const linha = linhaBruta.trim();
      if (!linha) {
        pdf.y -= 4;
        continue;
      }
      if (linha.startsWith("- ")) {
        pdf.texto(`- ${linha.slice(2)}`, { tamanho: 9.6, x: MARGEM + 10, espacoDepois: 1.5 });
      } else if (/^\*\*.+\*\*$/.test(linha)) {
        pdf.texto(linha, { tamanho: 10, negrito: true, cor: verdeEscuro, espacoDepois: 1.5 });
      } else {
        pdf.texto(linha, { tamanho: 9.8, espacoDepois: 2 });
      }
    }
    // Tabela evolutiva logo depois do resumo (seção 1), como no modelo.
    if (indice === 0 && relatorio.tabela && relatorio.tabela.linhas.length) {
      pdf.y -= 8;
      pdf.texto("Evolução laboratorial comparativa", {
        tamanho: 12.5, negrito: true, cor: verdeEscuro, alturaLinha: 17, espacoDepois: 4,
      });
      const datas = relatorio.tabela.datas;
      // No máximo 4 datas por parte, faixa repetida: nada cortado.
      for (let inicio = 0; inicio < Math.max(datas.length, 1); inicio += 4) {
        const parte = datas.slice(inicio, inicio + 4);
        const colMarcador = 150;
        const colFaixa = 82;
        const colLeitura = 72;
        const colData = Math.max(
          52,
          (LARGURA_TEXTO - colMarcador - colFaixa - colLeitura) / Math.max(parte.length, 1),
        );
        const colunas = [
          { titulo: "Marcador", largura: colMarcador },
          ...parte.map((data) => ({ titulo: data, largura: colData })),
          { titulo: "Faixa", largura: colFaixa },
          { titulo: datas.length > 1 ? "Tendência" : "Leitura", largura: colLeitura },
        ];
        const cabecalho = () => {
          pdf.novaPaginaSePreciso(24);
          pdf.retangulo(MARGEM, LARGURA_TEXTO, 20, verdeEscuro);
          let x = MARGEM;
          for (const coluna of colunas) {
            pdf.celula(coluna.titulo, x, coluna.largura, {
              negrito: true, cor: [1, 1, 1], tamanho: 7.8,
            });
            x += coluna.largura;
          }
          pdf.y -= 20;
        };
        cabecalho();
        let grupoAtual = "";
        for (const linha of relatorio.tabela.linhas) {
          if (linha.grupo && linha.grupo !== grupoAtual) {
            grupoAtual = linha.grupo;
            pdf.novaPaginaSePreciso(34);
            pdf.retangulo(MARGEM, LARGURA_TEXTO, 16, [0.92, 0.96, 0.93]);
            pdf.celula(grupoAtual.toUpperCase(), MARGEM, LARGURA_TEXTO, {
              negrito: true, cor: verdeEscuro, tamanho: 7.4,
            });
            pdf.y -= 16;
          }
          const alturaEstimada = 26;
          if (pdf.y - alturaEstimada < MARGEM) {
            pdf.paginas.push([]);
            pdf.y = ALTURA - MARGEM;
            cabecalho();
          }
          const celulas = [
            linha.nome,
            ...parte.map((_, i) => linha.valores[inicio + i] ?? "—"),
            linha.faixa,
            linha.leitura,
          ];
          let x = MARGEM;
          let altura = 16;
          celulas.forEach((celula, i) => {
            altura = Math.max(
              altura,
              pdf.celula(celula, x, colunas[i].largura, {
                negrito: i === 0,
                tamanho: 7.6,
              }),
            );
            x += colunas[i].largura;
          });
          pdf.y -= altura;
          pdf.paginaLinhaFina();
        }
        pdf.y -= 8;
      }
    }
  });

  pdf.y -= 18;
  pdf.novaPaginaSePreciso(70);
  pdf.paginaLinhaAssinatura();
  if (relatorio.assinaturaNome) {
    pdf.texto(relatorio.assinaturaNome, { tamanho: 10, negrito: true, cor: verdeEscuro });
  }
  if (relatorio.assinaturaRegistro) {
    pdf.texto(relatorio.assinaturaRegistro, { tamanho: 9, cor: suave });
  }
  if (relatorio.assinaturaTexto) {
    pdf.texto(relatorio.assinaturaTexto, { tamanho: 9, cor: suave });
  }
  return pdf.paginas.map((linhas) => linhas.join("\n"));
}

/** Gera os bytes do PDF (WinAnsi, fontes padrão Helvetica). */
export function gerarPdfRelatorio(relatorio: RelatorioPdf): Uint8Array {
  const conteudos = montarConteudo(relatorio);
  const objetos: string[] = [];
  const adicionar = (conteudo: string) => {
    objetos.push(conteudo);
    return objetos.length;
  };
  // 1 catálogo, 2 páginas, 3/4 fontes; páginas e conteúdos depois.
  adicionar("");
  adicionar("");
  const fonteNormal = adicionar("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const fonteNegrito = adicionar("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  const idsPaginas: number[] = [];
  for (const conteudo of conteudos) {
    const idConteudo = adicionar(
      `<< /Length ${new TextEncoder().encode(conteudo).length} >>\nstream\n${conteudo}\nendstream`,
    );
    const idPagina = adicionar(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LARGURA} ${ALTURA}] /Resources << /Font << /F1 ${fonteNormal} 0 R /F2 ${fonteNegrito} 0 R >> >> /Contents ${idConteudo} 0 R >>`,
    );
    idsPaginas.push(idPagina);
  }
  objetos[0] = "<< /Type /Catalog /Pages 2 0 R >>";
  objetos[1] = `<< /Type /Pages /Kids [${idsPaginas.map((id) => `${id} 0 R`).join(" ")}] /Count ${idsPaginas.length} >>`;

  let pdf = "%PDF-1.4\n";
  const deslocamentos: number[] = [];
  const codificador = new TextEncoder();
  objetos.forEach((objeto, indice) => {
    deslocamentos.push(codificador.encode(pdf).length);
    pdf += `${indice + 1} 0 obj\n${objeto}\nendobj\n`;
  });
  const inicioXref = codificador.encode(pdf).length;
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  for (const deslocamento of deslocamentos) {
    pdf += `${String(deslocamento).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${inicioXref}\n%%EOF`;
  // WinAnsi: caracteres latinos viram o byte correspondente.
  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i++) bytes[i] = pdf.charCodeAt(i) & 0xff;
  return bytes;
}

/** Baixa o PDF no navegador, sem passar pela impressão. */
export function baixarPdfRelatorio(relatorio: RelatorioPdf, nomeArquivo: string) {
  const bytes = gerarPdfRelatorio(relatorio);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo.endsWith(".pdf") ? nomeArquivo : `${nomeArquivo}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
