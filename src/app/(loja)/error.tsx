"use client";

import { BotaoContato } from "@/components/Contato";

export default function Erro({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="font-serif font-semibold tracking-tight text-2xl">Não conseguimos carregar a vitrine agora</p>
      <p className="mt-3 text-cafe-claro">Tente de novo em instantes, ou fale direto com a nossa equipe.</p>
      <div className="mt-6 flex justify-center gap-3">
        <button onClick={() => retry()} className="rounded-full bg-cafe px-6 py-3 text-off">
          Tentar de novo
        </button>
        <BotaoContato className="rounded-full border border-cafe px-6 py-3 text-cafe">Fale conosco</BotaoContato>
      </div>
    </div>
  );
}
