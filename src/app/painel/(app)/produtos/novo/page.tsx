import { categoriasPainel } from "@/lib/painel-dados";
import { FormProduto } from "@/components/painel/FormProduto";

export default async function NovoProduto() {
  const categorias = await categoriasPainel();
  return <FormProduto categorias={categorias} produto={null} />;
}
