import Link from "next/link";
import { Suspense } from "react";
import { getCategorias, getProdutos, getVitrineConfig } from "@/lib/catalogo";
import { urlImagem } from "@/lib/imagem";
import { BarraCategorias } from "@/components/BarraCategorias";
import { CartaoProduto } from "@/components/CartaoProduto";
import { BotaoAjuda } from "@/components/Contato";
import { IconeSeta } from "@/components/Icones";
import { BarraDescoberta } from "@/components/BarraDescoberta";

export default async function Home() {
  const [produtos, categorias, config] = await Promise.all([getProdutos(), getCategorias(), getVitrineConfig()]);
  const lancamentos = produtos.filter((p) => p.lancamento).slice(0, 10);
  const promocoes = produtos.filter((p) => p.destaque).slice(0, 8);
  // Barra de categorias: cada categoria aparece no lado definido no painel (Feminino, Masculino ou Ambos),
  // desde que tenha algum produto ativo. Sem a configuração, decide pelos produtos cadastrados.
  const ladoDe = (g: "feminino" | "masculino") =>
    categorias
      .filter((c) => {
        const temProduto = produtos.some((p) => p.categoria?.slug === c.slug);
        if (!temProduto) return false;
        if (c.publico) return c.publico === g || c.publico === "ambos";
        return produtos.some((p) => p.categoria?.slug === c.slug && (p.genero === g || p.genero === "unissex"));
      })
      .map((c) => ({ nome: c.nome, href: `/produtos?genero=${g}&categoria=${c.slug}` }));

  const banner = config.banner_caminho
    ? { src: urlImagem(config.banner_caminho), w: config.banner_largura ?? 1536, h: config.banner_altura ?? 1024, celular: null }
    : { src: "/banner.jpg", w: 1536, h: 1024, celular: "/banner-800.jpg" };

  const secoes = {
    lancamentos: lancamentos.length > 0 && (
      <section key="lancamentos" className="mx-auto max-w-6xl pt-10">
        <TituloSecao sobretitulo="Novidades" titulo="Lançamentos" href="/produtos?lista=lancamentos" />
        <div className="sem-barra flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1">
          {lancamentos.map((p, i) => (
            <div key={p.id} className="w-[44%] shrink-0 snap-start sm:w-[30%] lg:w-[22%]">
              <CartaoProduto produto={p} prioridade={i < 2} />
            </div>
          ))}
        </div>
      </section>
    ),
    promocoes: promocoes.length > 0 && (
      <section key="promocoes" className="mx-auto max-w-6xl px-4 pt-10">
        <TituloSecao sobretitulo="Oportunidades" titulo="Promoções" href="/produtos?lista=promocoes" semPadding />
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4">
          {promocoes.map((p) => (
            <CartaoProduto key={p.id} produto={p} />
          ))}
        </div>
      </section>
    ),
    consultoria: <Consultoria key="consultoria" />,
  };

  return (
    <>
      {/* Banner inteiro, na proporção natural (nada cortado), dissolvendo suavemente nas bordas */}
      <section className="relative">
        <h1 className="sr-only">Elite Calçados &amp; Bolsas: vitrine virtual</h1>
        <picture className="banner-fusao mx-auto block max-w-[1180px]">
          {banner.celular && <source media="(max-width: 767px)" srcSet={banner.celular} />}
          <img
            src={banner.src}
            alt="Elite Calçados & Bolsas"
            width={banner.w}
            height={banner.h}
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

        {/* Categorias só em texto: FEMININO | MASCULINO */}
        <BarraCategorias
          feminino={{ rotulo: "Feminino", href: "/produtos?genero=feminino", itens: ladoDe("feminino") }}
          masculino={{ rotulo: "Masculino", href: "/produtos?genero=masculino", itens: ladoDe("masculino") }}
        />
      </section>

      {produtos.length === 0 && (
        <p className="mx-auto max-w-6xl px-4 py-16 text-center text-cafe-claro">
          Em breve, novidades na nossa vitrine. Enquanto isso, fale com a gente pelo WhatsApp.
        </p>
      )}

      {/* Seções na ordem escolhida no painel (Aparência) */}
      {config.secoes.filter((s) => s.visivel).map((s) => secoes[s.id])}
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

function Consultoria() {
  return (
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
  );
}
