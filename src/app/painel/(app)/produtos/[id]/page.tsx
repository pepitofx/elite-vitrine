import { notFound } from "next/navigation";
import { categoriasPainel, produtoPainel } from "@/lib/painel-dados";
import { FormProduto } from "@/components/painel/FormProduto";

export default async function EditarProduto(props: PageProps<"/painel/produtos/[id]">) {
  const { id } = await props.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [produto, categorias] = await Promise.all([produtoPainel(id), categoriasPainel()]);
  if (!produto) notFound();
  return <FormProduto categorias={categorias} produto={produto} />;
}
