"use client";

import Link from "next/link";
import { useState } from "react";

type Lado = { rotulo: string; href: string; itens: { nome: string; href: string }[] };

const linkCategoria =
  "link-editorial shrink-0 whitespace-nowrap pt-1 text-[0.8rem] text-cafe-claro transition hover:text-preto";

/**
 * Categorias só em texto. No computador: FEMININO | MASCULINO lado a lado, separados por uma
 * linha fina vertical. No celular: abas FEMININO | MASCULINO e, abaixo, a linha rolável do lado escolhido.
 */
export function BarraCategorias({ feminino, masculino }: { feminino: Lado; masculino: Lado }) {
  const [aba, setAba] = useState<"f" | "m">(feminino.itens.length ? "f" : "m");
  const atual = aba === "f" ? feminino : masculino;
  if (!feminino.itens.length && !masculino.itens.length) return null;

  return (
    <nav aria-label="Categorias" className="mt-3 border-y border-cafe/10 py-4">
      {/* Computador */}
      <div className="hidden grid-cols-[1fr_auto_1fr] gap-8 md:grid">
        <div className="text-right">
          <Link href={feminino.href} className="text-xs font-semibold uppercase tracking-[0.2em] text-preto hover:text-cafe">
            {feminino.rotulo}
          </Link>
          <div className="mt-2 flex flex-wrap justify-end gap-x-6 gap-y-1">
            {feminino.itens.map((c) => (
              <Link key={c.href} href={c.href} className={linkCategoria}>
                {c.nome}
              </Link>
            ))}
          </div>
        </div>
        <span className="w-px self-stretch bg-cafe/20" aria-hidden />
        <div>
          <Link href={masculino.href} className="text-xs font-semibold uppercase tracking-[0.2em] text-preto hover:text-cafe">
            {masculino.rotulo}
          </Link>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
            {masculino.itens.map((c) => (
              <Link key={c.href} href={c.href} className={linkCategoria}>
                {c.nome}
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Celular */}
      <div className="md:hidden">
        <div role="tablist" className="flex items-center justify-center gap-5">
          {(["f", "m"] as const).map((k, i) => {
            const lado = k === "f" ? feminino : masculino;
            return (
              <div key={k} className="flex items-center gap-5">
                {i === 1 && <span className="h-4 w-px bg-cafe/25" aria-hidden />}
                <button
                  type="button"
                  role="tab"
                  aria-selected={aba === k}
                  onClick={() => setAba(k)}
                  disabled={!lado.itens.length}
                  className={`link-editorial text-xs font-semibold uppercase tracking-[0.2em] disabled:opacity-40 ${
                    aba === k ? "text-preto" : "text-cafe-claro"
                  }`}
                  aria-current={aba === k ? "page" : undefined}
                >
                  {lado.rotulo}
                </button>
              </div>
            );
          })}
        </div>
        <div className="sem-barra mt-3 flex gap-5 overflow-x-auto px-1 [mask-image:linear-gradient(to_right,#000_88%,transparent)]">
          <Link href={atual.href} className={`${linkCategoria} font-medium text-cafe`}>
            Ver tudo
          </Link>
          {atual.itens.map((c) => (
            <Link key={c.href} href={c.href} className={linkCategoria}>
              {c.nome}
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}
