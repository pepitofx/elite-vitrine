import Link from "next/link";
import { Suspense } from "react";
import { getCategorias, getProdutos } from "@/lib/catalogo";
import { urlImagem } from "@/lib/imagem";
import { CartaoProduto } from "@/components/CartaoProduto";
import { BotaoAjuda } from "@/components/Contato";
import { IconeSeta } from "@/components/Icones";
import { BarraDescoberta } from "@/components/BarraDescoberta";

export default async function Home() {
  const [produtos, categorias] = await Promise.all([getProdutos(), getCategorias()]);
  const lancamentos = produtos.filter((p) => p.lancamento).slice(0, 10);
  const promocoes = produtos.filter((p) => p.destaque).slice(0, 8);
  const categoriasComFoto = categorias
    .map((c) => ({ ...c, foto: produtos.find((p) => p.categoria?.slug === c.slug)?.imagens[0]?.caminho }))
    .filter((c) => c.foto);

  return (
    <>
      {/* Banner de ponta a ponta, que se dissolve no fundo da página */}
      <section className="relative">
        <h1 className="sr-only">Elite Calçados &amp; Bolsas: vitrine virtual</h1>
        <picture className="banner-fusao mx-auto block max-w-[1920px]">
          <source media="(max-width: 767px)" srcSet="/banner-800.jpg" />
          <img
            src="/banner.jpg"
            alt="Mocassim, bolsa e sandália da Elite Calçados & Bolsas"
            width={1536}
            height={1024}
            fetchPriority="high"
            className="aspect-[4/3] w-full object-cover object-[40%_38%] sm:aspect-[16/9] md:aspect-auto md:h-[min(68vh,620px)] md:object-[center_55%]"
          />
        </picture>
      </section>

      {/* Barra editorial de descoberta, apoiada na transição do banner */}
      <section className="relative z-10 mx-auto -mt-7 max-w-6xl px-4 md:-mt-16">
        <Suspense>
          <BarraDescoberta />
        </Suspense>

        {/* Consultoria Elite: chamada para a assistente */}
        <div className="mt-4 flex items-center gap-4 border-y border-cafe/12 py-4 md:mt-6 md:gap-6 md:py-5">
          <img
            src="/avatar-rosto.png"
            alt=""
            width={64}
            height={64}
            className="size-12 shrink-0 rounded-full border border-cafe/20 object-cover md:size-14"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[0.65rem] font-medium uppercase tracking-[0.22em] text-cafe-claro">Consultoria Elite</p>
            <p className="font-serif text-lg font-medium italic leading-snug text-preto md:text-2xl">
              Responda 3 perguntas e receba uma seleção feita para o seu estilo
            </p>
          </div>
          <BotaoAjuda
            iniciar="Quero ajuda com minha escolha"
            className="hidden shrink-0 rounded-full bg-cafe px-6 py-3 text-xs font-medium uppercase tracking-[0.16em] text-off transition hover:bg-preto sm:block"
          >
            Criar minha seleção
          </BotaoAjuda>
        </div>
        <BotaoAjuda
          iniciar="Quero ajuda com minha escolha"
          className="mt-3 w-full rounded-full bg-cafe py-3 text-xs font-medium uppercase tracking-[0.16em] text-off sm:hidden"
        >
          Criar minha seleção
        </BotaoAjuda>
      </section>

      {produtos.length === 0 && (
        <p className="mx-auto max-w-6xl px-4 py-16 text-center text-cafe-claro">
          Em breve, novidades na nossa vitrine. Enquanto isso, fale com a gente pelo WhatsApp.
        </p>
      )}

      {/* Categorias */}
      {categoriasComFoto.length > 0 && (
        <section className="mx-auto max-w-6xl pt-12">
          <TituloSecao titulo="Categorias" sobretitulo="Explore" />
          <div className="sem-barra flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 md:gap-4">
            {categoriasComFoto.map((c) => (
              <Link
                key={c.id}
                href={`/produtos?categoria=${c.slug}`}
                className="group w-[38%] shrink-0 snap-start sm:w-[24%] md:w-[18%] lg:w-[15%]"
              >
                <div className="aspect-[4/5] overflow-hidden rounded-xl border border-cafe/15 bg-white">
                  <img
                    src={urlImagem(c.foto)}
                    alt=""
                    className="size-full object-cover transition duration-700 ease-out group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                <p className="mt-2.5 text-center text-[0.68rem] font-medium uppercase tracking-[0.18em] text-cafe group-hover:text-preto">
                  {c.nome}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Lançamentos: carrossel horizontal */}
      {lancamentos.length > 0 && (
        <section className="mx-auto max-w-6xl pt-14">
          <TituloSecao sobretitulo="Novidades" titulo="Lançamentos" href="/produtos?lista=lancamentos" />
          <div className="sem-barra flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
            {lancamentos.map((p, i) => (
              <div key={p.id} className="w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-[22%]">
                <CartaoProduto produto={p} prioridade={i < 2} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Promoções: grade */}
      {promocoes.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-14">
          <TituloSecao sobretitulo="Oportunidades" titulo="Promoções" href="/produtos?lista=promocoes" semPadding />
          <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4">
            {promocoes.map((p) => (
              <CartaoProduto key={p.id} produto={p} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function TituloSecao({
  titulo,
  sobretitulo,
  href,
  semPadding,
}: {
  titulo: string;
  sobretitulo?: string;
  href?: string;
  semPadding?: boolean;
}) {
  return (
    <div className={`mb-5 flex items-end justify-between gap-4 ${semPadding ? "" : "px-4"}`}>
      <div>
        {sobretitulo && (
          <p className="text-[0.65rem] font-medium uppercase tracking-[0.24em] text-cafe-claro">{sobretitulo}</p>
        )}
        <h2 className="font-serif text-3xl font-medium leading-tight text-preto md:text-[2.6rem]">{titulo}</h2>
      </div>
      {href && (
        <Link
          href={href}
          className="link-editorial mb-1.5 flex shrink-0 items-center gap-1 text-[0.68rem] font-medium uppercase tracking-[0.18em] text-cafe"
        >
          Ver todos <IconeSeta className="size-3.5" />
        </Link>
      )}
    </div>
  );
}
