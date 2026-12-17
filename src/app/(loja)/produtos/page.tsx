import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { filtrarProdutos, getCategorias, getOpcoesFiltro, getProdutos } from "@/lib/catalogo";
import { BarraFiltros } from "@/components/BarraFiltros";
import { CartaoProduto } from "@/components/CartaoProduto";
import { BotaoContato } from "@/components/Contato";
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
    marca: texto("marca"),
    cor: texto("cor"),
    tamanho: texto("tamanho"),
  };
  const lista = texto("lista");

  const [todos, categorias, opcoes] = await Promise.all([getProdutos(), getCategorias(), getOpcoesFiltro()]);
  let produtos = filtrarProdutos(todos, filtros);
  if (lista === "lancamentos") produtos = produtos.filter((p) => p.lancamento);
  if (lista === "promocoes" || lista === "destaques") produtos = produtos.filter((p) => p.destaque);

  // Categoria ainda sem nenhum produto (do gênero pedido): mensagem de "em breve"
  const categoriaAtual = categorias.find((c) => c.slug === filtros.categoria);
  const categoriaVazia =
    categoriaAtual &&
    !filtros.q && !filtros.marca && !filtros.cor && !filtros.tamanho && !lista &&
    !todos.some(
      (p) =>
        p.categoria?.slug === categoriaAtual.slug &&
        (!filtros.genero || p.genero === filtros.genero || p.genero === "unissex"),
    )
      ? categoriaAtual.nome
      : null;

  const titulo =
    (lista && TITULOS[lista]) ||
    categorias.find((c) => c.slug === filtros.categoria)?.nome ||
    opcoes.marcas.find((m) => m.slug === filtros.marca)?.nome ||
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
      ) : categoriaVazia ? (
        <div className="mt-10 border-y border-cafe/12 px-6 py-14 text-center">
          <p className="text-[0.65rem] font-medium uppercase tracking-[0.24em] text-cafe-claro">{categoriaVazia}</p>
          <p className="mx-auto mt-2 max-w-md text-xl font-semibold leading-snug tracking-tight text-preto md:text-2xl">
            Novidades chegando em breve nesta categoria!
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-cafe-claro">
            Fale com a nossa equipe no WhatsApp ou confira outros modelos.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-2 sm:flex-row">
            <BotaoContato className="w-full rounded-full bg-cafe px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-off hover:bg-preto sm:w-auto">
              Chamar no WhatsApp
            </BotaoContato>
            <Link
              href="/produtos"
              className="w-full rounded-full border border-cafe/40 px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-cafe hover:border-cafe sm:w-auto"
            >
              Ver todos os produtos
            </Link>
          </div>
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
