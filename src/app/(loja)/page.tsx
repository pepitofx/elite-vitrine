import Link from "next/link";
import { getCategorias, getProdutos } from "@/lib/catalogo";
import { urlImagem } from "@/lib/imagem";
import { GENEROS } from "@/lib/types";
import { CartaoProduto } from "@/components/CartaoProduto";
import { IconeBusca, IconeSeta } from "@/components/Icones";

export default async function Home() {
  const [produtos, categorias] = await Promise.all([getProdutos(), getCategorias()]);
  const lancamentos = produtos.filter((p) => p.lancamento).slice(0, 10);
  const destaques = produtos.filter((p) => p.destaque).slice(0, 8);
  const categoriasComFoto = categorias
    .map((c) => ({ ...c, foto: produtos.find((p) => p.categoria?.slug === c.slug)?.imagens[0]?.caminho }))
    .filter((c) => c.foto);

  return (
    <>
      {/* Abertura + busca */}
      <section className="bg-preto text-off">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-9 md:pb-14 md:pt-16">
          <p className="text-[0.7rem] uppercase tracking-[0.35em] text-areia">Vitrine virtual</p>
          <h1 className="mt-3 max-w-xl font-serif text-4xl font-light leading-[1.05] md:text-6xl">
            Elegância em cada passo.
          </h1>
          <p className="mt-3 max-w-md text-sm text-areia md:text-base">
            Escolha o modelo, a cor e o tamanho. A nossa equipe confirma a disponibilidade pelo WhatsApp.
          </p>
          <form action="/produtos" className="mt-6 flex max-w-lg items-center gap-2 rounded-full bg-off p-1.5 pl-4">
            <IconeBusca className="size-5 shrink-0 text-cafe-claro" />
            <input
              name="q"
              type="search"
              placeholder="Buscar sandália, bolsa, mocassim..."
              aria-label="Buscar produtos"
              className="min-w-0 flex-1 bg-transparent py-2 text-[16px] text-preto outline-none placeholder:text-cafe-claro/70"
            />
            <button className="rounded-full bg-cafe px-5 py-2.5 text-sm font-medium text-off">Buscar</button>
          </form>
          <div className="mt-4 flex flex-wrap gap-2">
            {GENEROS.filter((g) => g.valor !== "unissex").map((g) => (
              <Link
                key={g.valor}
                href={`/produtos?genero=${g.valor}`}
                className="rounded-full border border-areia/40 px-4 py-2 text-sm hover:bg-off hover:text-preto"
              >
                {g.rotulo}
              </Link>
            ))}
            <Link
              href="/produtos"
              className="rounded-full border border-areia/40 px-4 py-2 text-sm hover:bg-off hover:text-preto"
            >
              Ver tudo
            </Link>
          </div>
        </div>
      </section>

      {produtos.length === 0 && (
        <p className="mx-auto max-w-6xl px-4 py-16 text-center text-cafe-claro">
          Em breve, novidades na nossa vitrine. Enquanto isso, fale com a gente pelo WhatsApp.
        </p>
      )}

      {/* Categorias */}
      {categoriasComFoto.length > 0 && (
        <section className="mx-auto max-w-6xl pt-8">
          <TituloSecao titulo="Categorias" />
          <div className="sem-barra flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
            {categoriasComFoto.map((c) => (
              <Link
                key={c.id}
                href={`/produtos?categoria=${c.slug}`}
                className="w-24 shrink-0 snap-start text-center md:w-32"
              >
                <div className="aspect-square overflow-hidden rounded-full border border-linha bg-creme">
                  <img src={urlImagem(c.foto)} alt="" className="size-full object-cover" loading="lazy" />
                </div>
                <p className="mt-2 text-xs text-cafe md:text-sm">{c.nome}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Lançamentos: carrossel horizontal */}
      {lancamentos.length > 0 && (
        <section className="mx-auto max-w-6xl pt-10">
          <TituloSecao titulo="Lançamentos" href="/produtos?lista=lancamentos" />
          <div className="sem-barra flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
            {lancamentos.map((p, i) => (
              <div key={p.id} className="w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-[22%]">
                <CartaoProduto produto={p} prioridade={i < 2} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Destaques: grade */}
      {destaques.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-10">
          <TituloSecao titulo="Destaques" href="/produtos?lista=destaques" semPadding />
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4">
            {destaques.map((p) => (
              <CartaoProduto key={p.id} produto={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function TituloSecao({ titulo, href, semPadding }: { titulo: string; href?: string; semPadding?: boolean }) {
  return (
    <div className={`mb-4 flex items-end justify-between ${semPadding ? "" : "px-4"}`}>
      <h2 className="font-serif text-3xl font-light text-preto">{titulo}</h2>
      {href && (
        <Link href={href} className="flex items-center text-sm text-cafe-claro hover:text-cafe">
          Ver todos <IconeSeta className="size-4" />
        </Link>
      )}
    </div>
  );
}
