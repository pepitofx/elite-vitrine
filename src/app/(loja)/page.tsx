import Link from "next/link";
import { Suspense } from "react";
import { getCategorias, getProdutos } from "@/lib/catalogo";
import { CartaoProduto } from "@/components/CartaoProduto";
import { BotaoAjuda } from "@/components/Contato";
import { IconeSeta } from "@/components/Icones";
import { BarraDescoberta } from "@/components/BarraDescoberta";

export default async function Home() {
  const [produtos, categorias] = await Promise.all([getProdutos(), getCategorias()]);
  const lancamentos = produtos.filter((p) => p.lancamento).slice(0, 10);
  const promocoes = produtos.filter((p) => p.destaque).slice(0, 8);
  // Categorias que têm produto ativo, separadas por público (bolsas aparecem no feminino)
  const ehBolsa = (slug: string) => slug.includes("bolsa");
  const doGenero = (g: "feminino" | "masculino") =>
    categorias
      .filter((c) =>
        produtos.some(
          (p) =>
            p.categoria?.slug === c.slug &&
            (ehBolsa(c.slug) ? g === "feminino" : p.genero === g || p.genero === "unissex"),
        ),
      )
      .map((c) => ({
        nome: c.nome,
        href: ehBolsa(c.slug) ? `/produtos?categoria=${c.slug}` : `/produtos?genero=${g}&categoria=${c.slug}`,
      }));
  const linhasCategorias = [
    { rotulo: "Feminino", href: "/produtos?genero=feminino", itens: doGenero("feminino") },
    { rotulo: "Masculino", href: "/produtos?genero=masculino", itens: doGenero("masculino") },
  ].filter((l) => l.itens.length);

  return (
    <>
      {/* Banner inteiro, na proporção natural (nada cortado), dissolvendo suavemente nas bordas */}
      <section className="relative">
        <h1 className="sr-only">Elite Calçados &amp; Bolsas: vitrine virtual</h1>
        <picture className="banner-fusao mx-auto block max-w-[1180px]">
          <source media="(max-width: 767px)" srcSet="/banner-800.jpg" />
          <img
            src="/banner.jpg"
            alt="Mocassim, bolsa e sandália da Elite Calçados & Bolsas"
            width={1536}
            height={1024}
            fetchPriority="high"
            className="block h-auto w-full"
          />
        </picture>
      </section>

      {/* Barra editorial de descoberta, apoiada na transição do banner */}
      <section className="mx-auto mt-3 max-w-6xl px-4 md:mt-5">
        <Suspense>
          <BarraDescoberta />
        </Suspense>

        {/* Categorias só em texto, por público */}
        {linhasCategorias.length > 0 && (
          <nav aria-label="Categorias" className="mt-3 divide-y divide-cafe/10 border-y border-cafe/10">
            {linhasCategorias.map((l) => (
              <div key={l.rotulo} className="flex items-center gap-4 py-2.5 md:gap-6">
                <Link
                  href={l.href}
                  className="w-24 shrink-0 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-preto md:w-28"
                >
                  {l.rotulo}
                </Link>
                <div className="sem-barra flex min-w-0 flex-1 gap-5 overflow-x-auto [mask-image:linear-gradient(to_right,#000_90%,transparent)] md:gap-7 md:[mask-image:none]">
                  {l.itens.map((c) => (
                    <Link
                      key={c.href}
                      href={c.href}
                      className="link-editorial shrink-0 whitespace-nowrap pt-1 text-[0.8rem] text-cafe-claro hover:text-preto"
                    >
                      {c.nome}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        )}
      </section>

      {produtos.length === 0 && (
        <p className="mx-auto max-w-6xl px-4 py-16 text-center text-cafe-claro">
          Em breve, novidades na nossa vitrine. Enquanto isso, fale com a gente pelo WhatsApp.
        </p>
      )}

      {/* Lançamentos: carrossel horizontal */}
      {lancamentos.length > 0 && (
        <section className="mx-auto max-w-6xl pt-8">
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

      <section className="mx-auto max-w-6xl px-4 pt-10">
        {/* Consultoria Elite: chamada para a assistente */}
        <div className="flex items-center gap-4 border-y border-cafe/12 py-4 md:mt-6 md:gap-6 md:py-5">
          <img
            src="/avatar-rosto.png"
            alt=""
            width={64}
            height={64}
            className="size-12 shrink-0 rounded-full border border-cafe/20 object-cover md:size-14"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[0.65rem] font-medium uppercase tracking-[0.22em] text-cafe-claro">Consultoria Elite</p>
            <p className="text-base font-semibold leading-snug tracking-tight text-preto md:text-xl">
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
        <h2 className="font-serif text-2xl font-semibold leading-tight tracking-tight text-preto md:text-3xl">{titulo}</h2>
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
