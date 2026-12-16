import Link from "next/link";
import { Marca } from "./Marca";
import { BotaoAjuda, BotaoContato } from "./Contato";
import { IconeBusca } from "./Icones";

const link = "link-editorial text-[0.7rem] font-medium uppercase tracking-[0.18em] text-cafe hover:text-preto";

export function Cabecalho() {
  return (
    <header className="sticky top-0 z-30 border-b border-cafe/10 bg-travertino/75 backdrop-blur-md">
      <div className="mx-auto flex h-[4.5rem] max-w-6xl items-center justify-between gap-4 px-4">
        <Marca />
        <nav className="hidden items-center gap-7 md:flex" aria-label="Principal">
          <Link href="/produtos?lista=lancamentos" className={link}>Lançamentos</Link>
          <Link href="/produtos?lista=promocoes" className={link}>Promoções</Link>
          <Link href="/produtos" className={link}>Todos os produtos</Link>
          <BotaoAjuda className={link}>Elite Ajuda</BotaoAjuda>
        </nav>
        <div className="flex items-center gap-1.5">
          <Link href="/produtos?buscar=1" className="rounded-full p-2.5 text-cafe hover:bg-cafe/5" aria-label="Buscar produtos">
            <IconeBusca className="size-5" />
          </Link>
          <BotaoContato className="hidden rounded-full border border-cafe px-4 py-2 text-[0.7rem] font-medium uppercase tracking-[0.16em] text-cafe transition hover:bg-cafe hover:text-off sm:block">
            Contato
          </BotaoContato>
        </div>
      </div>
    </header>
  );
}
