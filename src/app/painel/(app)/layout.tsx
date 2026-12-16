import type { Metadata } from "next";
import { exigirLogin } from "@/lib/supabase-auth";
import { NavPainel } from "@/components/painel/NavPainel";
import { sair } from "../acoes";

export const metadata: Metadata = { title: "Painel da loja", robots: { index: false } };

export default async function LayoutPainel({ children }: { children: React.ReactNode }) {
  const { db, usuario } = await exigirLogin();
  const { count } = await db
    .from("solicitacoes")
    .select("id", { count: "exact", head: true })
    .eq("status", "pendente");

  return (
    <div className="flex min-h-dvh flex-col bg-off pb-20 md:pb-0">
      <header className="sticky top-0 z-30 bg-preto text-off">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="" className="h-9 w-auto" />
            <span className="text-sm text-areia">Painel</span>
          </div>
          <NavPainel pendentes={count ?? 0} variante="topo" />
          <div className="flex items-center gap-3 text-sm">
            <a href="/" target="_blank" className="hidden text-areia hover:text-off sm:inline">
              Ver vitrine
            </a>
            <form action={sair}>
              <button className="rounded-full border border-areia/40 px-3 py-1.5 text-xs" title={usuario.email}>
                Sair
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5">{children}</main>
      <NavPainel pendentes={count ?? 0} variante="base" />
    </div>
  );
}
