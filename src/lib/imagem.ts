/** Converte o caminho salvo no banco em endereço da foto. Caminhos que começam com "/" são arquivos do próprio site (demonstração). */
export function urlImagem(caminho: string | null | undefined): string {
  if (!caminho) return "/placeholder.svg";
  if (caminho.startsWith("/") || caminho.startsWith("http")) return caminho;
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return `${base}/storage/v1/object/public/produtos/${caminho}`;
}
