import Link from "next/link";
import { produtosPainel } from "@/lib/painel-dados";
import { ListaProdutosPainel } from "@/components/painel/ListaProdutosPainel";

export default async function ProdutosPainel() {
  const produtos = await produtosPainel();
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-serif font-semibold tracking-tight text-2xl">Produtos</h1>
        <Link href="/painel/produtos/novo" className="rounded-full bg-cafe px-5 py-2.5 text-sm font-medium text-off">
          + Novo produto
        </Link>
      </div>
      <ListaProdutosPainel produtos={produtos} />
    </div>
  );
}
