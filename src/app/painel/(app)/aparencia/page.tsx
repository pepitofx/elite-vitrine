import { vitrinePainel } from "@/lib/painel-dados";
import { EditorAparencia } from "@/components/painel/Aparencia";

export default async function Aparencia() {
  const config = await vitrinePainel();

  return (
    <div className="space-y-2">
      <h1 className="font-serif text-2xl font-semibold tracking-tight">Aparência da vitrine</h1>
      <p className="text-sm text-cafe-claro">Ordem das seções da página inicial e o banner do topo.</p>
      {config ? (
        <EditorAparencia config={config} />
      ) : (
        <p className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Falta um passo no Supabase: rode o arquivo <strong>supabase/migration_aparencia.sql</strong> no SQL Editor e
          atualize esta página.
        </p>
      )}
    </div>
  );
}
