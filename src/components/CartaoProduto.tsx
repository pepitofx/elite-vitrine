import Link from "next/link";
import type { Produto } from "@/lib/types";
import { formatarPreco, textoParcelamento } from "@/lib/format";
import { urlImagem } from "@/lib/imagem";

export function CartaoProduto({ produto: p, prioridade = false }: { produto: Produto; prioridade?: boolean }) {
  const foto = p.imagens[0]?.caminho;
  const promo = !!p.preco_antigo_centavos && p.preco_antigo_centavos > p.preco_centavos;
  const desconto = promo ? Math.round((1 - p.preco_centavos / p.preco_antigo_centavos!) * 100) : 0;
  return (
    <Link href={`/produto/${p.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-white ring-1 ring-cafe/10 transition duration-500 group-hover:-translate-y-0.5 group-hover:shadow-[0_18px_40px_-22px_rgba(51,43,41,0.55)]">
        <img
          src={urlImagem(foto)}
          alt={p.nome}
          loading={prioridade ? "eager" : "lazy"}
          className="size-full object-cover transition duration-700 ease-out group-hover:scale-[1.04]"
        />
        {(p.lancamento || desconto > 0) && (
          <div className="absolute left-2.5 top-2.5 flex gap-1">
            {p.lancamento && (
              <span className="rounded-sm bg-off/90 px-1.5 py-0.5 text-[0.6rem] font-medium uppercase tracking-[0.16em] text-cafe backdrop-blur-sm">
                Novo
              </span>
            )}
            {desconto > 0 && (
              <span className="rounded-sm bg-cafe/90 px-1.5 py-0.5 text-[0.6rem] font-medium tracking-[0.08em] text-off backdrop-blur-sm">
                -{desconto}%
              </span>
            )}
          </div>
        )}
      </div>
      <div className="mt-3 px-0.5">
        {p.marca && (
          <p className="mb-0.5 truncate text-[0.62rem] font-medium uppercase tracking-[0.2em] text-cafe-claro">{p.marca.nome}</p>
        )}
        <p className="line-clamp-2 text-[0.82rem] leading-snug text-preto">{p.nome}</p>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
          <span className="text-sm font-semibold tracking-wide text-cafe">{formatarPreco(p.preco_centavos)}</span>
          {promo && (
            <span className="text-xs text-cafe-claro/80 line-through">{formatarPreco(p.preco_antigo_centavos!)}</span>
          )}
        </p>
        {textoParcelamento(p.preco_centavos) && (
          <p className="mt-0.5 text-[0.7rem] leading-snug text-cafe-claro">{textoParcelamento(p.preco_centavos)}</p>
        )}
        {p.cores.length > 1 && (
          <div className="mt-2 flex items-center gap-1.5" aria-label={`${p.cores.length} cores`}>
            {p.cores.slice(0, 5).map((c) => (
              <span
                key={c.id}
                title={c.nome}
                className="size-2.5 rounded-full ring-1 ring-cafe/20 ring-offset-1 ring-offset-off"
                style={{ background: c.cor_hex ?? "#ccc" }}
              />
            ))}
            {p.cores.length > 5 && <span className="text-[0.65rem] text-cafe-claro">+{p.cores.length - 5}</span>}
          </div>
        )}
      </div>
    </Link>
  );
}
