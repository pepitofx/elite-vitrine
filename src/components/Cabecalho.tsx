import Link from "next/link";
import { Marca } from "./Marca";
import { BotaoContato } from "./Contato";
import { IconeBusca } from "./Icones";

export function Cabecalho() {
  return (
    <header className="sticky top-0 z-30 border-b border-linha bg-off/90 backdrop-blur">
      <div className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-4 px-4">
        <Marca />
        <nav className="hidden items-center gap-7 text-sm text-cafe md:flex">
          <Link href="/produtos?lista=lancamentos" className="hover:text-preto">Lançamentos</Link>
          <Link href="/produtos?lista=destaques" className="hover:text-preto">Destaques</Link>
          <Link href="/produtos" className="hover:text-preto">Todos os produtos</Link>
        </nav>
        <div className="flex items-center gap-1">
          <Link href="/produtos?buscar=1" className="rounded-full p-2.5 text-cafe hover:bg-creme" aria-label="Buscar produtos">
            <IconeBusca className="size-6" />
          </Link>
          <BotaoContato className="hidden rounded-full border border-cafe px-4 py-2 text-sm font-medium text-cafe hover:bg-cafe hover:text-off sm:block">
            Contato
          </BotaoContato>
        </div>
      </div>
    </header>
  );
}
