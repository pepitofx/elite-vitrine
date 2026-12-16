"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { IconeBusca, IconeFechar } from "./Icones";

const ITENS = [
  { rotulo: "Tudo", href: "/produtos" },
  { rotulo: "Feminino", href: "/produtos?genero=feminino" },
  { rotulo: "Masculino", href: "/produtos?genero=masculino" },
  { rotulo: "Lançamentos", href: "/produtos?lista=lancamentos" },
  { rotulo: "Promoções", href: "/produtos?lista=promocoes" },
];

/** Barra editorial de descoberta: navegação em caixa alta + busca minimalista, em vidro fosco. */
export function BarraDescoberta({ className = "" }: { className?: string }) {
  const caminho = usePathname();
  const sp = useSearchParams();
  const router = useRouter();
  const [busca, setBusca] = useState(sp.get("q") ?? "");

  const ativo = (href: string) => {
    if (caminho !== "/produtos") return false;
    const alvo = new URL(href, "http://x").searchParams;
    const chaves = ["genero", "lista", "categoria", "q"];
    return chaves.every((k) => (alvo.get(k) ?? "") === (sp.get(k) ?? ""));
  };

  return (
    <div
      className={`rounded-2xl border border-cafe/12 bg-[#f7f1ea]/70 px-4 py-3 shadow-[0_10px_40px_-24px_rgba(51,43,41,0.45)] backdrop-blur-md md:flex md:items-center md:justify-between md:gap-6 md:px-6 ${className}`}
    >
      <nav aria-label="Navegar pela vitrine" className="sem-barra -mx-1 flex gap-5 overflow-x-auto px-1 pt-1 [mask-image:linear-gradient(to_right,#000_88%,transparent)] md:gap-7 md:[mask-image:none]">
        {ITENS.map((i) => (
          <Link
            key={i.rotulo}
            href={i.href}
            aria-current={ativo(i.href) ? "page" : undefined}
            className="link-editorial shrink-0 whitespace-nowrap text-[0.68rem] font-medium uppercase tracking-[0.15em] text-cafe hover:text-preto md:text-xs md:tracking-[0.18em]"
          >
            {i.rotulo}
          </Link>
        ))}
      </nav>

      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          const q = busca.trim();
          router.push(q ? `/produtos?q=${encodeURIComponent(q)}` : "/produtos");
        }}
        className="group mt-3 flex items-center gap-2 border-b border-cafe/25 pb-1.5 transition focus-within:border-cafe md:mt-0 md:w-72"
      >
        <IconeBusca className="size-4 shrink-0 text-cafe-claro transition group-focus-within:text-cafe" />
        <input
          name="q"
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar sandália, bolsa, mocassim..."
          aria-label="Buscar produtos"
          className="min-w-0 flex-1 bg-transparent py-1 text-[16px] text-preto outline-none placeholder:text-cafe-claro/70 md:text-sm [&::-webkit-search-cancel-button]:hidden"
        />
        {busca && (
          <button
            type="button"
            onClick={() => setBusca("")}
            aria-label="Limpar busca"
            className="grid size-6 place-items-center rounded-full text-cafe-claro hover:bg-cafe/5 hover:text-cafe"
          >
            <IconeFechar className="size-3.5" />
          </button>
        )}
      </form>
    </div>
  );
}
