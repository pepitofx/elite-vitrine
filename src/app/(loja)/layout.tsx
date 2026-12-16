import { getUnidades } from "@/lib/catalogo";
import { ContatoProvider } from "@/components/Contato";
import { Cabecalho } from "@/components/Cabecalho";
import { Rodape } from "@/components/Rodape";

export default async function LayoutLoja({ children }: { children: React.ReactNode }) {
  // Se o banco falhar, o cabeçalho ainda aparece e a página mostra o aviso de erro (error.tsx).
  const unidades = await getUnidades().catch(() => []);
  return (
    <ContatoProvider unidades={unidades}>
      <Cabecalho />
      <main className="flex-1">{children}</main>
      <Rodape unidades={unidades} />
    </ContatoProvider>
  );
}
