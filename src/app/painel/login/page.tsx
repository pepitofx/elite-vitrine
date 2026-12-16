import type { Metadata } from "next";
import { FormLogin } from "./FormLogin";

export const metadata: Metadata = { title: "Painel da loja", robots: { index: false } };

export default function PaginaLogin() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-cafe px-5 py-10">
      <img src="/logo.png" alt="Elite Calçados & Bolsas" className="h-28 w-auto" />
      <div className="mt-8 w-full max-w-sm rounded-3xl bg-off p-6">
        <h1 className="font-serif font-semibold text-2xl">Painel da loja</h1>
        <p className="mt-1 text-sm text-cafe-claro">Entre com o e-mail e a senha da equipe.</p>
        <FormLogin />
      </div>
    </div>
  );
}
