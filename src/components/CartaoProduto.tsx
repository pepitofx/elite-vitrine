import Link from "next/link";
import type { Produto } from "@/lib/types";
import { formatarPreco } from "@/lib/format";
import { urlImagem } from "@/lib/imagem";

export function CartaoProduto({ produto: p, prioridade = false }: { produto: Produto; prioridade?: boolean }) {
  const foto = p.imagens[0]?.caminho;
  const promo = p.preco_antigo_centavos && p.preco_antigo_centavos > p.preco_centavos;
  return (
    <Link href={`/produto/${p.slug}`} className="group block">
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-linha/60 bg-white">
        <img
          src={urlImagem(foto)}
          alt={p.nome}
          loading={prioridade ? "eager" : "lazy"}
          className="size-full object-contain p-3 transition duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {p.lancamento && (
            <span className="rounded-full bg-creme px-2.5 py-1 text-[0.65rem] font-medium uppercase tracking-wider text-cafe">
              Lançamento
            </span>
          )}
          {promo && (
            <span className="rounded-full bg-cafe px-2.5 py-1 text-[0.65rem] font-medium uppercase tracking-wider text-off">
              Promoção
            </span>
          )}
        </div>
      </div>
      <div className="mt-2.5 px-0.5">
        <p className="line-clamp-2 text-sm leading-snug text-preto">{p.nome}</p>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
          {promo && (
            <span className="text-xs text-cafe-claro line-through">{formatarPreco(p.preco_antigo_centavos!)}</span>
          )}
          <span className="font-semibold text-cafe">{formatarPreco(p.preco_centavos)}</span>
        </p>
        {p.cores.length > 1 && (
          <div className="mt-1.5 flex gap-1" aria-label={`${p.cores.length} cores`}>
            {p.cores.slice(0, 5).map((c) => (
              <span
                key={c.id}
                title={c.nome}
                className="size-3 rounded-full border border-linha"
                style={{ background: c.cor_hex ?? "#ccc" }}
              />
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
