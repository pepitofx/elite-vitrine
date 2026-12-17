import type { Metadata } from "next";
import { OG_BASE, OG_IMAGEM_PADRAO } from "@/lib/site";
import Link from "next/link";
import { getProdutos } from "@/lib/catalogo";
import { lerSelecao } from "@/lib/selecao";
import { CartaoProduto } from "@/components/CartaoProduto";
import { BotaoAjuda } from "@/components/Contato";
import { IconeSeta } from "@/components/Icones";

export async function generateMetadata(props: PageProps<"/selecao">): Promise<Metadata> {
  const sp = await props.searchParams;
  const titulo = typeof sp.titulo === "string" && sp.titulo.trim() ? sp.titulo.slice(0, 90) : "Sua seleção Elite";
  const descricao = "Seleção de calçados e bolsas montada pela Elite Ajuda, assistente da Elite Calçados & Bolsas.";
  // Link compartilhável: a prévia mostra o título da seleção (sem canônico, cada seleção é única)
  return {
    title: titulo,
    description: descricao,
    openGraph: { ...OG_BASE, title: titulo, description: descricao, images: [OG_IMAGEM_PADRAO] },
  };
}

export default async function PaginaSelecao(props: PageProps<"/selecao">) {
  const sp = await props.searchParams;
  const s = lerSelecao(sp, await getProdutos());
  const exatos = s.produtos.slice(0, s.exatos);
  const parecidos = s.produtos.slice(s.exatos);

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6">
      <header className="rounded-3xl border border-linha bg-creme/60 p-5 md:flex md:items-center md:gap-6 md:p-7">
        <img
          src="/avatar-rosto.png"
          alt=""
          className="size-16 shrink-0 rounded-full border-2 border-cafe bg-creme md:size-20"
        />
        <div className="mt-3 flex-1 md:mt-0">
          <p className="text-xs uppercase tracking-[0.2em] text-cafe-claro">Sua seleção Elite</p>
          <h1 className="mt-1 font-serif font-semibold tracking-tight text-2xl leading-tight md:text-3xl">{s.titulo}</h1>
          {s.chips.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="O que você pediu">
              {s.chips.map((c) => (
                <li key={c} className="rounded-full border border-areia bg-off px-3 py-1 text-xs text-cafe">
                  {c}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row md:mt-0 md:flex-col">
          <BotaoAjuda className="rounded-full bg-cafe px-5 py-3 text-sm font-medium text-off hover:bg-preto">
            Ajustar ou fazer nova busca com a Assistente
          </BotaoAjuda>
          <Link
            href="/produtos"
            className="rounded-full border border-cafe px-5 py-3 text-center text-sm font-medium text-cafe hover:bg-cafe hover:text-off"
          >
            Ver catálogo completo
          </Link>
        </div>
      </header>

      {s.produtos.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-linha px-6 py-12 text-center">
          <p className="font-serif font-semibold text-2xl text-cafe">Esta seleção não está mais disponível</p>
          <p className="mt-2 text-sm text-cafe-claro">
            Os produtos podem ter saído do catálogo. Peça uma nova seleção para a assistente ou veja todos os produtos.
          </p>
        </div>
      ) : (
        <>
          <Grade
            titulo={parecidos.length ? "Exatamente como você pediu" : undefined}
            total={s.produtos.length}
            produtos={exatos}
          />
          {parecidos.length > 0 && (
            <Grade
              titulo={exatos.length ? "Sugestões parecidas" : "Opções parecidas com o que você pediu"}
              subtitulo="Mudam algum detalhe (como cor, salto ou ocasião), mas combinam com a sua busca."
              produtos={parecidos}
            />
          )}
        </>
      )}

      <Link
        href="/produtos"
        className="mx-auto mt-10 flex w-fit items-center gap-1 text-sm text-cafe underline-offset-4 hover:underline"
      >
        Ver catálogo completo <IconeSeta className="size-4" />
      </Link>
    </div>
  );
}

function Grade({
  titulo,
  subtitulo,
  total,
  produtos,
}: {
  titulo?: string;
  subtitulo?: string;
  total?: number;
  produtos: Awaited<ReturnType<typeof getProdutos>>;
}) {
  if (!produtos.length) return null;
  return (
    <section className="mt-7">
      {titulo ? (
        <>
          <h2 className="font-serif font-semibold text-xl md:text-2xl">{titulo}</h2>
          {subtitulo && <p className="mt-1 text-sm text-cafe-claro">{subtitulo}</p>}
        </>
      ) : (
        total && <p className="text-sm text-cafe-claro">{total === 1 ? "1 produto" : `${total} produtos`} separados para você</p>
      )}
      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-3 lg:grid-cols-4">
        {produtos.map((p, i) => (
          <CartaoProduto key={p.id} produto={p} prioridade={i < 4} />
        ))}
      </div>
    </section>
  );
}
