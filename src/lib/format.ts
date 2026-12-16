const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatarPreco(centavos: number): string {
  return brl.format(centavos / 100);
}

/** Remove acentos e deixa minúsculo, para buscas tolerantes ("sandalia" acha "Sandália"). */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

export function apenasDigitos(texto: string): string {
  return texto.replace(/\D/g, "");
}

/** Máscara de telefone brasileiro: (11) 98765-4321 */
export function mascararTelefone(texto: string): string {
  const d = apenasDigitos(texto).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** Link wa.me; aceita número com ou sem 55. */
export function linkWhatsApp(numero: string, mensagem?: string): string {
  let d = apenasDigitos(numero);
  if (d.length <= 11) d = `55${d}`;
  const texto = mensagem ? `?text=${encodeURIComponent(mensagem)}` : "";
  return `https://wa.me/${d}${texto}`;
}

/** Ordena tamanhos: "Único" primeiro, depois numérico. */
export function ordenarTamanhos(tamanhos: string[]): string[] {
  return [...tamanhos].sort((a, b) => {
    if (a === "Único") return -1;
    if (b === "Único") return 1;
    return Number(a) - Number(b);
  });
}

// ---------------------------------------------------------------- parcelamento
/** Regra da loja: até 5x sem juros, parcela mínima de R$ 50,00. */
export const PARCELAS_MAX = 5;
export const PARCELA_MINIMA_CENTAVOS = 5000;

/** Parcelamento do preço atual. null quando não dá 2x ou mais (abaixo de R$ 100,00). */
export function parcelamento(precoCentavos: number): { parcelas: number; valorCentavos: number } | null {
  const parcelas = Math.min(PARCELAS_MAX, Math.floor(precoCentavos / PARCELA_MINIMA_CENTAVOS));
  if (parcelas < 2) return null;
  return { parcelas, valorCentavos: Math.round(precoCentavos / parcelas) };
}

/** Ex.: "em até 5x de R$ 57,98 sem juros" (ou null). */
export function textoParcelamento(precoCentavos: number): string | null {
  const p = parcelamento(precoCentavos);
  return p ? `em até ${p.parcelas}x de ${formatarPreco(p.valorCentavos)} sem juros` : null;
}
