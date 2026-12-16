import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/** Cliente do Supabase com a sessão de quem está logado no painel (respeita as regras RLS). */
export async function supabaseSessao() {
  const loja = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => loja.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => loja.set(name, value, options));
        } catch {
          // Chamado de um Server Component: o proxy já renova a sessão, pode ignorar.
        }
      },
    },
  });
}

/** Garante que há alguém logado; senão manda para o login. Devolve o cliente e o usuário. */
export async function exigirLogin() {
  const db = await supabaseSessao();
  const { data } = await db.auth.getUser();
  if (!data.user) redirect("/painel/login");
  return { db, usuario: data.user };
}
