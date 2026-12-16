"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITENS = [
  { href: "/painel/atendimento", rotulo: "Atendimento", icone: "M4 6h16v10H8l-4 4z" },
  { href: "/painel/produtos", rotulo: "Produtos", icone: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8" },
  { href: "/painel/aparencia", rotulo: "Aparência", icone: "M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4" },
  {
    href: "/painel/configuracoes",
    rotulo: "Ajustes",
    icone: "M4 7h9M17 7h3M15 5v4M4 17h3M11 17h9M9 15v4",
  },
];

export function NavPainel({ pendentes, variante }: { pendentes: number; variante: "topo" | "base" }) {
  const caminho = usePathname();
  const ativo = (href: string) => caminho.startsWith(href);

  const badge = (href: string) =>
    href === "/painel/atendimento" && pendentes > 0 ? (
      <span className="absolute -right-2.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[0.7rem] font-semibold text-white">
        {pendentes > 99 ? "99+" : pendentes}
      </span>
    ) : null;

  if (variante === "topo")
    return (
      <nav className="hidden items-center gap-1 md:flex">
        {ITENS.map((i) => (
          <Link
            key={i.href}
            href={i.href}
            className={`relative rounded-full px-4 py-1.5 text-sm ${ativo(i.href) ? "bg-off text-preto" : "text-areia hover:text-off"}`}
          >
            {i.rotulo}
            {badge(i.href)}
          </Link>
        ))}
      </nav>
    );

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-linha bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      {ITENS.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          className={`flex flex-col items-center gap-0.5 py-2.5 text-[0.7rem] ${ativo(i.href) ? "text-cafe" : "text-cafe-claro/60"}`}
        >
          <span className="relative">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={ativo(i.href) ? 2 : 1.6} strokeLinejoin="round" className="size-6" aria-hidden>
              <path d={i.icone} />
            </svg>
            {badge(i.href)}
          </span>
          {i.rotulo}
        </Link>
      ))}
    </nav>
  );
}
