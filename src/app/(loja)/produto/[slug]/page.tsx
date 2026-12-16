import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduto, getProdutos } from "@/lib/catalogo";
import { formatarPreco } from "@/lib/format";
import { urlImagem } from "@/lib/imagem";
import { DetalheProduto } from "@/components/DetalheProduto";
import { CartaoProduto } from "@/components/CartaoProduto";
import { IconeVoltar } from "@/components/Icones";

export async function generateMetadata(props: PageProps<"/produto/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const p = await getProduto(slug);
  if (!p) return { title: "Produto não encontrado" };
  const descricao = `${formatarPreco(p.preco_centavos)}${p.descricao ? ` · ${p.descricao}` : ""}`;
  return {
    title: p.nome,
    description: descricao,
    // Prévia com foto ao compartilhar o link no WhatsApp/Instagram
    openGraph: { title: p.nome, description: descricao, images: [urlImagem(p.imagens[0]?.caminho)] },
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
