/**
 * Reduz a foto do celular (normalmente 3 a 8 MB) para no máximo 1600 px no lado maior,
 * em JPEG de boa qualidade (cerca de 200 a 400 KB). JPEG porque é o formato que o
 * WhatsApp e o Instagram mostram na prévia de links.
 */
export async function comprimirFoto(arquivo: Blob, ladoMaximo = 1600, qualidade = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, ladoMaximo / Math.max(bitmap.width, bitmap.height));
  const largura = Math.round(bitmap.width * escala);
  const altura = Math.round(bitmap.height * escala);
  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff"; // fundo branco para PNG com transparência
  ctx.fillRect(0, 0, largura, altura);
  ctx.drawImage(bitmap, 0, 0, largura, altura);
  bitmap.close();
  return new Promise((ok, falha) =>
    canvas.toBlob((b) => (b ? ok(b) : falha(new Error("Falha ao converter a foto"))), "image/jpeg", qualidade),
  );
}
