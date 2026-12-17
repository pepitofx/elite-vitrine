import { marcasPainel, categoriasPainel } from "@/lib/painel-dados";
import { FormProduto } from "@/components/painel/FormProduto";

export default async function NovoProduto() {
  const [categorias, marcas] = await Promise.all([categoriasPainel(), marcasPainel()]);
  return <FormProduto categorias={categorias} marcas={marcas ?? []} produto={null} />;
}
