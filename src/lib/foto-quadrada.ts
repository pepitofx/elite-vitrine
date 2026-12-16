// ---------------------------------------------------------------------
// Padrão das fotos da vitrine: retrato 4:5, 1080 x 1350 px, em WebP.
// - Foto de estúdio com fundo liso (bordas de uma cor só): entra inteira e o
//   fundo liso é estendido até completar o 4:5 (não corta o calçado).
// - Qualquer outra foto (no pé, ambiente, celular): preenche o 4:5 inteiro,
//   sem nenhuma faixa, com o foco um pouco abaixo do meio (o calçado costuma
//   ficar na parte de baixo). Ao subir, o painel abre o enquadramento rápido.
// ---------------------------------------------------------------------

export const FOTO_LARGURA = 1080;
export const FOTO_ALTURA = 1350;
/** Em fotos que são cortadas, o ponto da foto (de 0 a 1, de cima para baixo) que fica no centro do quadro. */
export const FOCO_VERTICAL = 0.65;

type Fonte = HTMLImageElement | ImageBitmap;
const largura = (f: Fonte) => ("naturalWidth" in f ? f.naturalWidth : f.width);
const altura = (f: Fonte) => ("naturalHeight" in f ? f.naturalHeight : f.height);

/** Cor predominante nas bordas da foto (fundo branco, bege, colorido...). */
export function corDasBordas(img: Fonte): string {
  const lado = 64;
  const k = lado / Math.max(largura(img), altura(img));
  const w = Math.max(1, Math.round(largura(img) * k));
  const h = Math.max(1, Math.round(altura(img) * k));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const grupos = new Map<string, { n: number; r: number; g: number; b: number }>();
  const somar = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const chave = `${r >> 4},${g >> 4},${b >> 4}`; // agrupa tons parecidos
    const grupo = grupos.get(chave) ?? { n: 0, r: 0, g: 0, b: 0 };
    grupo.n++;
    grupo.r += r;
    grupo.g += g;
    grupo.b += b;
    grupos.set(chave, grupo);
  };
  for (let x = 0; x < w; x++) {
    somar(x, 0);
    somar(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    somar(0, y);
    somar(w - 1, y);
  }
  const maior = [...grupos.values()].sort((a, b) => b.n - a.n)[0];
  if (!maior) return "#ffffff";
  const hex = (v: number) => Math.round(v / maior.n).toString(16).padStart(2, "0");
  return `#${hex(maior.r)}${hex(maior.g)}${hex(maior.b)}`;
}

/**
 * A borda da foto é um fundo liso? Olha a faixa de borda inteira: quase todos os
 * pontos precisam estar muito perto da cor média (fundo branco/cinza de catálogo).
 */
export function fundoLiso(img: Fonte): { liso: boolean; cor: string } {
  const lado = 96;
  const k = lado / Math.max(largura(img), altura(img));
  const w = Math.max(2, Math.round(largura(img) * k));
  const h = Math.max(2, Math.round(altura(img) * k));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const faixa = 3; // px de borda (na imagem reduzida)
  const pontos: [number, number, number][] = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (x >= faixa && x < w - faixa && y >= faixa && y < h - faixa) continue;
      const i = (y * w + x) * 4;
      pontos.push([data[i], data[i + 1], data[i + 2]]);
    }
  const media = [0, 1, 2].map((j) => pontos.reduce((s, p) => s + p[j], 0) / pontos.length);
  const perto = pontos.filter((p) => Math.hypot(p[0] - media[0], p[1] - media[1], p[2] - media[2]) < 18).length;
  const hex = (v: number) => Math.round(v).toString(16).padStart(2, "0");
  return { liso: perto / pontos.length > 0.95, cor: `#${hex(media[0])}${hex(media[1])}${hex(media[2])}` };
}

/** Exporta o canvas em WebP; se o navegador não gerar WebP (iPhones antigos), usa JPEG. */
export async function canvasParaFoto(canvas: HTMLCanvasElement, qualidade = 0.86): Promise<Blob> {
  const gerar = (tipo: string) =>
    new Promise<Blob | null>((ok) => canvas.toBlob((b) => ok(b), tipo, qualidade));
  const webp = await gerar("image/webp");
  if (webp?.type === "image/webp") return webp;
  const jpeg = await gerar("image/jpeg");
  if (!jpeg) throw new Error("Não foi possível gerar a foto.");
  return jpeg;
}

/** Deixa qualquer foto no padrão 4:5 da vitrine. precisaAjuste = a foto foi cortada (vale confirmar o enquadramento). */
export async function padronizarFoto(arquivo: Blob): Promise<{ foto: Blob; precisaAjuste: boolean }> {
  const bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  try {
    const canvas = document.createElement("canvas");
    canvas.width = FOTO_LARGURA;
    canvas.height = FOTO_ALTURA;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    const fundo = fundoLiso(bitmap);
    const kx = FOTO_LARGURA / bitmap.width;
    const ky = FOTO_ALTURA / bitmap.height;
    // Fundo liso: cabe inteira (contain) e o fundo se estende. Senão: preenche tudo (cover).
    const k = fundo.liso ? Math.min(kx, ky) : Math.max(kx, ky);
    const w = bitmap.width * k;
    const h = bitmap.height * k;
    ctx.fillStyle = fundo.cor;
    ctx.fillRect(0, 0, FOTO_LARGURA, FOTO_ALTURA);
    const x = (FOTO_LARGURA - w) / 2;
    // foco abaixo do meio quando sobra altura para cortar
    const y = h > FOTO_ALTURA ? Math.min(0, Math.max(FOTO_ALTURA - h, FOTO_ALTURA / 2 - FOCO_VERTICAL * h)) : (FOTO_ALTURA - h) / 2;
    ctx.drawImage(bitmap, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    const proporcao = bitmap.width / bitmap.height;
    const precisaAjuste = !fundo.liso && Math.abs(proporcao - FOTO_LARGURA / FOTO_ALTURA) > 0.02;
    return { foto: await canvasParaFoto(canvas), precisaAjuste };
  } finally {
    bitmap.close();
  }
}

export const extensaoFoto = (b: Blob) => (b.type === "image/webp" ? "webp" : b.type === "image/png" ? "png" : "jpg");
