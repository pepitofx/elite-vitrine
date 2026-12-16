import { exigirLogin } from "@/lib/supabase-auth";
import { categoriasPainel } from "@/lib/painel-dados";
import { FormUnidade, ListaCategorias } from "@/components/painel/Configuracoes";
import type { Unidade } from "@/lib/types";

export default async function Configuracoes() {
  const { db, usuario } = await exigirLogin();
  const [{ data: unidades }, categorias] = await Promise.all([
    db.from("unidades").select("id, nome, whatsapp, telefone, endereco, link_mapa").order("ordem"),
    categoriasPainel(),
  ]);

  return (
    <div className="space-y-10">
      <section>
        <h1 className="font-serif font-semibold tracking-tight text-2xl">Ajustes</h1>
        <p className="mt-1 text-sm text-cafe-claro">Contato das lojas, mostrado no botão &quot;Entre em contato&quot; da vitrine.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {(unidades as Unidade[] | null)?.map((u) => <FormUnidade key={u.id} unidade={u} />)}
        </div>
      </section>

      <section>
        <h2 className="font-serif font-semibold text-2xl">Categorias</h2>
        <p className="mt-1 text-sm text-cafe-claro">
          Aparecem na vitrine nesta ordem. Escolha se cada uma aparece do lado FEMININO, MASCULINO ou nos dois. Uma categoria oculta some da vitrine, mas os produtos continuam cadastrados.
        </p>
        <ListaCategorias categorias={categorias} />
      </section>

      <p className="text-xs text-cafe-claro">Conectado como {usuario.email}</p>
    </div>
  );
}
