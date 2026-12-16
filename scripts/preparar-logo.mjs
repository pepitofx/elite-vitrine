// Recorta o logo original: tira o fundo preto, deixa a "pedra" café com o texto,
// e gera logo.png (site) e os ícones. Uso: node scripts/preparar-logo.mjs "<arquivo original>"
import sharp from "sharp";
const origem = process.argv[2];
const { data, info } = await sharp(origem).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
let minX = info.width, minY = info.height, maxX = 0, maxY = 0;
const amostras = [];
for (let y = 0; y < info.height; y++)
  for (let x = 0; x < info.width; x++) {
    const i = (y * info.width + x) * 4;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const brilho = Math.max(r, g, b);
    // fundo preto (< 18) vira transparente; borda suave entre 18 e 40
    const alfa = brilho < 18 ? 0 : brilho < 40 ? Math.round(((brilho - 18) / 22) * 255) : 255;
    data[i + 3] = alfa;
    if (alfa > 0) {
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    if (x === Math.round(info.width * 0.3) && y > info.height * 0.6 && y < info.height * 0.7) amostras.push([r, g, b]);
  }
const recortado = sharp(data, { raw: info }).extract({ left: minX, top: minY, width: maxX - minX + 1, height: maxY - minY + 1 });
const png = await recortado.png().toBuffer();
await sharp(png).resize({ width: 480 }).png({ compressionLevel: 9 }).toFile("public/logo.png");
// ícone quadrado: logo centralizado num fundo café
const quadrado = await sharp(png).resize(440, 440, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: "#141110" } })
  .composite([{ input: quadrado, gravity: "center" }]).png().toFile("src/app/icon.png");
await sharp("src/app/icon.png").resize(180).png().toFile("src/app/apple-icon.png");
console.log("cor da pedra:", amostras[0], "recorte:", maxX - minX + 1, "x", maxY - minY + 1);
