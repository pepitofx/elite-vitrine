import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduto, getProdutos } from "@/lib/catalogo";
import { formatarPreco, textoParcelamento } from "@/lib/format";
import { OG_BASE, OG_IMAGEM_PADRAO } from "@/lib/site";
import { urlImagem } from "@/lib/imagem";
import { DetalheProduto } from "@/components/DetalheProduto";
import { CartaoProduto } from "@/components/CartaoProduto";
import { IconeVoltar } from "@/components/Icones";

export async function generateMetadata(props: PageProps<"/produto/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await getProduto(slug);
  if (!p) return { title: "Produto não encontrado" };
  const parcelas = textoParcelamento(p.preco_centavos);
  const descricao = [
    `${formatarPreco(p.preco_centavos)}${parcelas ? ` ${parcelas}` : ""}`,
    p.descricao?.replace(/\s+/g, " ").slice(0, 160),
  ]
    .filter(Boolean)
    .join(" · ");
  const url = `/produto/${p.slug}`;
  const foto = p.imagens[0]?.caminho;
  const imagens = foto ? [{ url: urlImagem(foto), alt: p.nome }] : [OG_IMAGEM_PADRAO];
  return {
    title: p.nome,
    description: descricao,
    alternates: { canonical: url },
    // Prévia com foto ao compartilhar o link no WhatsApp/Instagram
    openGraph: { ...OG_BASE, url, title: p.nome, description: descricao, images: imagens },
    twitter: { card: "summary_large_image", title: p.nome, description: descricao, images: imagens.map((i) => i.url) },
  };
}

export default async function PaginaProduto(props: PageProps<"/produto/[slug]">) {
  const { slug } = await props.params;
  const p = await getProduto(slug);
  if (!p) notFound();

  const relacionados = (await getProdutos())
    .filter((o) => o.id !== p.id && o.categoria?.id === p.categoria?.id)
    .slice(0, 4);

  return (
    <>
      <div className="mx-auto max-w-6xl px-4 py-3">
        <Link
          href={p.categoria ? `/produtos?categoria=${p.categoria.slug}` : "/produtos"}
          className="inline-flex items-center gap-1 text-sm text-cafe-claro hover:text-cafe"
        >
          <IconeVoltar className="size-4" /> {p.categoria?.nome ?? "Produtos"}
        </Link>
      </div>
      <DetalheProduto produto={p} />
      {relacionados.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-14">
          <h2 className="mb-4 font-serif font-semibold tracking-tight text-2xl">Você também pode gostar</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4">
            {relacionados.map((r) => (
              <CartaoProduto key={r.id} produto={r} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
