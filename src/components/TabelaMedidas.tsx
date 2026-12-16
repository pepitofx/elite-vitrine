"use client";

import { useState } from "react";
import { PASSOS_MEDIR, TABELA_MEDIDAS, formatarCm, type GeneroTabela } from "@/lib/medidas";

/** Tabela de medidas com abas Feminino / Masculino e mini-tutorial de 3 passos. */
export function TabelaMedidas({
  genero = "feminino",
  destaque,
  compacta,
}: {
  genero?: GeneroTabela;
  /** tamanho a destacar (ex.: o sugerido pela medida do pé) */
  destaque?: string | null;
  /** versão menor, para dentro do chat */
  compacta?: boolean;
}) {
  const [aba, setAba] = useState<GeneroTabela>(genero);
  const linhas = TABELA_MEDIDAS[aba];
  const destacar = aba === genero ? destaque : null;

  return (
    <div className={compacta ? "text-[0.8rem]" : "text-sm"}>
      <div role="tablist" className="flex items-center justify-center gap-4">
        {(["feminino", "masculino"] as const).map((g, i) => (
          <div key={g} className="flex items-center gap-4">
            {i === 1 && <span className="h-3.5 w-px bg-cafe/25" aria-hidden />}
            <button
              type="button"
              role="tab"
              aria-selected={aba === g}
              onClick={() => setAba(g)}
              className={`link-editorial text-[0.7rem] font-semibold uppercase tracking-[0.18em] ${aba === g ? "text-preto" : "text-cafe-claro"}`}
              aria-current={aba === g ? "page" : undefined}
            >
              {g === "feminino" ? "Feminino" : "Masculino"}
            </button>
          </div>
        ))}
      </div>

      <table className="mt-3 w-full overflow-hidden rounded-xl bg-white/70 ring-1 ring-cafe/10">
        <thead>
          <tr className="text-[0.65rem] uppercase tracking-[0.16em] text-cafe-claro">
            <th className="py-2 pl-4 text-left font-medium">Tamanho</th>
            <th className="py-2 pr-4 text-right font-medium">Pé (cm)</th>
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => {
            const marcado = l.tamanho === destacar;
            return (
              <tr key={l.tamanho} className={`border-t border-cafe/8 ${marcado ? "bg-cafe text-off" : "text-preto"}`}>
                <td className={`pl-4 font-semibold ${compacta ? "py-1" : "py-1.5"}`}>
                  {l.tamanho}
                  {marcado && <span className="ml-2 text-[0.65rem] font-medium uppercase tracking-[0.14em]">indicado</span>}
                </td>
                <td className={`pr-4 text-right ${compacta ? "py-1" : "py-1.5"}`}>{formatarCm(l.cm)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="mt-4 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-preto">Como medir o pé</p>
      <ol className="mt-2 space-y-1.5">
        {PASSOS_MEDIR.map((passo, i) => (
          <li key={i} className="flex gap-2.5 leading-snug text-cafe-claro">
            <span className="grid size-5 shrink-0 place-items-center rounded-full bg-cafe text-[0.65rem] font-semibold text-off">
              {i + 1}
            </span>
            {passo}
          </li>
        ))}
      </ol>
    </div>
  );
}
