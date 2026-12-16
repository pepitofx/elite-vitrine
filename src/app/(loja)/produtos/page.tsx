import type { Metadata } from "next";
import { Suspense } from "react";
import { filtrarProdutos, getCategorias, getOpcoesFiltro, getProdutos } from "@/lib/catalogo";
import { BarraFiltros } from "@/components/BarraFiltros";
import { CartaoProduto } from "@/components/CartaoProduto";
import type { Filtros } from "@/lib/types";

export const metadata: Metadata = { title: "Produtos" };

const TITULOS: Record<string, string> = { lancamentos: "Lançamentos", promocoes: "Promoções", destaques: "Promoções" };

export default async function PaginaProdutos(props: PageProps<"/produtos">) {
  const sp = await props.searchParams;
  const texto = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const filtros: Filtros = {
    q: texto("q"),
    genero: texto("genero"),
    categoria: texto("categoria"),
    cor: texto("cor"),
    tamanho: texto("tamanho"),
  };
  const lista = texto("lista");

  const [todos, categorias, opcoes] = await Promise.all([getProdutos(), getCategorias(), getOpcoesFiltro()]);
  let produtos = filtrarProdutos(todos, filtros);
  if (lista === "lancamentos") produtos = produtos.filter((p) => p.lancamento);
  if (lista === "promocoes" || lista === "destaques") produtos = produtos.filter((p) => p.destaque);

  const titulo =
    (lista && TITULOS[lista]) ||
    categorias.find((c) => c.slug === filtros.categoria)?.nome ||
    (filtros.q ? `Busca: “${filtros.q}”` : "Todos os produtos");

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6">
      <h1 className="mb-4 font-serif font-semibold tracking-tight text-2xl md:text-3xl">{titulo}</h1>
      <Suspense>
        <BarraFiltros opcoes={{ categorias, ...opcoes }} total={produtos.length} />
      </Suspense>

      {produtos.length > 0 ? (
        <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 lg:grid-cols-4">
          {produtos.map((p, i) => (
            <CartaoProduto key={p.id} produto={p} prioridade={i < 4} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-dashed border-linha px-6 py-12 text-center">
          <p className="font-serif font-semibold text-2xl text-cafe">Nenhum produto encontrado</p>
          <p className="mt-2 text-sm text-cafe-claro">
            Tente tirar algum filtro, ou fale com a gente: podemos ter o que você procura na loja.
          </p>
        </div>
      )}
    </div>
  );
}
