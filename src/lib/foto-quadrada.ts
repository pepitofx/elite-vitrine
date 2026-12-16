// ---------------------------------------------------------------------
// Padrão das fotos da vitrine: quadrado 1:1, 1200 x 1200 px, em WebP.
// - Foto de estúdio com fundo liso (bordas de uma cor só): entra inteira e o
//   fundo liso é estendido até completar o quadrado (não corta o calçado).
// - Qualquer outra foto (no pé, ambiente, celular): preenche o quadrado
//   inteiro, centralizada, sem nenhuma faixa. "Ajustar enquadramento" refina.
// ---------------------------------------------------------------------

export const LADO_FOTO = 1200;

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

/** Deixa qualquer foto no padrão da vitrine: 1200 x 1200, sem faixas. */
export async function padronizarFoto(arquivo: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = LADO_FOTO;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    const fundo = fundoLiso(bitmap);
    // Fundo liso: cabe inteira (contain) e o fundo se estende. Senão: preenche tudo (cover).
    const k = fundo.liso
      ? LADO_FOTO / Math.max(bitmap.width, bitmap.height)
      : LADO_FOTO / Math.min(bitmap.width, bitmap.height);
    ctx.fillStyle = fundo.cor;
    ctx.fillRect(0, 0, LADO_FOTO, LADO_FOTO);
    const w = Math.round(bitmap.width * k);
    const h = Math.round(bitmap.height * k);
    ctx.drawImage(bitmap, Math.round((LADO_FOTO - w) / 2), Math.round((LADO_FOTO - h) / 2), w, h);
    return await canvasParaFoto(canvas);
  } finally {
    bitmap.close();
  }
}

export const extensaoFoto = (b: Blob) => (b.type === "image/webp" ? "webp" : b.type === "image/png" ? "png" : "jpg");
