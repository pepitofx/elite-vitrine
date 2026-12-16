// Tabela de medidas oficial da Elite (comprimento do pé em cm).

export type GeneroTabela = "feminino" | "masculino";

export const TABELA_MEDIDAS: Record<GeneroTabela, { tamanho: string; cm: number }[]> = {
  feminino: [
    { tamanho: "34", cm: 22.5 },
    { tamanho: "35", cm: 23 },
    { tamanho: "36", cm: 24 },
    { tamanho: "37", cm: 24.5 },
    { tamanho: "38", cm: 25 },
    { tamanho: "39", cm: 26 },
    { tamanho: "40", cm: 27 },
  ],
  masculino: [
    { tamanho: "37", cm: 24 },
    { tamanho: "38", cm: 26 },
    { tamanho: "39", cm: 26.5 },
    { tamanho: "40", cm: 27.5 },
    { tamanho: "41", cm: 28 },
    { tamanho: "42", cm: 28.5 },
    { tamanho: "43", cm: 29.5 },
    { tamanho: "44", cm: 30.5 },
    { tamanho: "45", cm: 32 },
  ],
};

export const PASSOS_MEDIR = [
  "Encoste o calcanhar na parede, com o pé sobre uma folha de papel.",
  "Faça um risco na ponta do dedo mais comprido.",
  "Meça com a régua da borda até o risco e compare na tabela. Entre dois números, escolha o maior.",
];

export const formatarCm = (cm: number) => `${cm.toLocaleString("pt-BR")} cm`;

/** Tamanho indicado para o pé: o primeiro número cuja medida cobre o pé (entre dois, fica o maior). */
export function sugerirTamanho(genero: GeneroTabela, cm: number): string | null {
  const linha = TABELA_MEDIDAS[genero].find((l) => cm <= l.cm + 0.001);
  return linha?.tamanho ?? null;
}

/** Texto das tabelas para as instruções da IA. */
export function tabelaParaTexto() {
  const linha = (g: GeneroTabela) => TABELA_MEDIDAS[g].map((l) => `${l.tamanho} = ${formatarCm(l.cm)}`).join("; ");
  return `Feminino: ${linha("feminino")}.\nMasculino: ${linha("masculino")}.`;
}
