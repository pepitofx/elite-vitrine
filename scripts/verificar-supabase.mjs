// Confere a conexão com o Supabase e as regras de acesso. Uso: node --env-file=.env.local scripts/verificar-supabase.mjs
import { createClient } from "@supabase/supabase-js";
const u = process.env.NEXT_PUBLIC_SUPABASE_URL, pub = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, sec = process.env.SUPABASE_SECRET_KEY;
const o = { auth: { persistSession: false } };
const p = createClient(u, pub, o), a = createClient(u, sec, o);
const msg = (e) => `ERRO ${e.code ?? ""} ${e.message ?? ""} ${e.hint ?? ""} ${e.details ?? ""}`.trim();
for (const t of ["categorias", "produtos", "produto_imagens", "produto_cores", "cor_tamanhos", "unidades", "solicitacoes"]) {
  const r1 = await p.from(t).select("*").limit(50);
  const r2 = await a.from(t).select("*").limit(50);
  console.log(t.padEnd(16), "visitante:", r1.error ? msg(r1.error) : r1.data.length, "| servidor:", r2.error ? msg(r2.error) : r2.data.length);
}
const un = await p.from("unidades").select("nome, whatsapp");
console.log("unidades:", JSON.stringify(un.data));
const b = await a.storage.getBucket("produtos");
console.log("bucket fotos público:", b.error ? msg(b.error) : b.data.public);
