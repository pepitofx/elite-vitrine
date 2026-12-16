import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chavePublica = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const chaveSecreta = process.env.SUPABASE_SECRET_KEY;

/**
 * true quando o Supabase ainda não foi configurado no .env.local: o site usa produtos de demonstração.
 * Só vale no computador (npm run dev). No site publicado, faltar a configuração é erro: assim um
 * pedido de cliente nunca é "aceito" sem ser gravado.
 */
export const modoDemo = (!url || !chavePublica) && process.env.NODE_ENV !== "production";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };

/** Cliente com a chave pública: só enxerga o que as regras (RLS) liberam para visitantes. */
export function supabasePublico(): SupabaseClient {
  if (!url || !chavePublica) throw new Error("Supabase não configurado (.env.local)");
  return createClient(url, chavePublica, opcoes);
}

/** Cliente com a chave secreta: só no servidor, ignora as regras. Usado para gravar solicitações. */
export function supabaseAdmin(): SupabaseClient {
  if (!url || !chaveSecreta) throw new Error("Chave secreta do Supabase não configurada (.env.local)");
  return createClient(url, chaveSecreta, opcoes);
}
