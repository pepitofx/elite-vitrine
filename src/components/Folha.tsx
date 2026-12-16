"use client";

import { useEffect, useId, type ReactNode } from "react";
import { IconeFechar } from "./Icones";

/** Painel que sobe de baixo no celular e vira janela central no computador. */
export function Folha({
  aberta,
  aoFechar,
  titulo,
  children,
}: {
  aberta: boolean;
  aoFechar: () => void;
  titulo: string;
  children: ReactNode;
}) {
  const idTitulo = useId();

  useEffect(() => {
    if (!aberta) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && aoFechar();
    document.addEventListener("keydown", tecla);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tecla);
      document.body.style.overflow = overflow;
    };
  }, [aberta, aoFechar]);

  if (!aberta) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <button
        type="button"
        aria-label="Fechar"
        className="absolute inset-0 bg-preto/50 backdrop-blur-[2px]"
        onClick={aoFechar}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        className="relative max-h-[90dvh] w-full overflow-y-auto rounded-t-3xl bg-off px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-2xl md:max-w-md md:rounded-3xl md:pt-5"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-linha md:hidden" />
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id={idTitulo} className="font-serif font-semibold text-2xl text-cafe">
            {titulo}
          </h2>
          <button
            type="button"
            onClick={aoFechar}
            className="-mr-2 rounded-full p-2 text-cafe-claro hover:bg-creme"
            aria-label="Fechar"
          >
            <IconeFechar />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
