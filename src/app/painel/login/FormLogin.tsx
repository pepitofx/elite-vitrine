"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabaseNavegador } from "@/lib/supabase-navegador";

export function FormLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setEntrando(true);
    const { error } = await supabaseNavegador().auth.signInWithPassword({ email: email.trim(), password: senha });
    if (error) {
      setErro(error.message.includes("Invalid") ? "E-mail ou senha incorretos." : "Não foi possível entrar agora.");
      setEntrando(false);
      return;
    }
    router.replace("/painel");
    router.refresh();
  }

  return (
    <form onSubmit={entrar} className="mt-5 space-y-4">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">E-mail</span>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          inputMode="email"
          required
          className="w-full rounded-xl border border-linha bg-white px-4 py-3 text-[16px] outline-none focus:border-cafe"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Senha</span>
        <input
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          autoComplete="current-password"
          required
          className="w-full rounded-xl border border-linha bg-white px-4 py-3 text-[16px] outline-none focus:border-cafe"
        />
      </label>
      {erro && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{erro}</p>}
      <button disabled={entrando} className="w-full rounded-full bg-cafe py-3.5 font-medium text-off disabled:opacity-60">
        {entrando ? "Entrando..." : "Entrar"}
      </button>
    </form>
  );
}
