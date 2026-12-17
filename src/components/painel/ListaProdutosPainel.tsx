"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import type { Produto } from "@/lib/types";
import { alternarAtivo } from "@/app/painel/acoes";
import { formatarPreco, normalizar } from "@/lib/format";
import { urlImagem } from "@/lib/imagem";
import { IconeBusca } from "@/components/Icones";

export function ListaProdutosPainel({ produtos }: { produtos: Produto[] }) {
  const [busca, setBusca] = useState("");
  const [pendente, iniciar] = useTransition();
  const termo = normalizar(busca);
  const lista = termo ? produtos.filter((p) => normalizar(`${p.nome} ${p.categoria?.nome ?? ""} ${p.marca?.nome ?? ""}`).includes(termo)) : produtos;

  return (
    <>
      <div className="mt-4 flex items-center gap-2 rounded-full border border-linha bg-white px-4">
        <IconeBusca className="size-5 text-cafe-claro" />
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder={`Buscar entre ${produtos.length} produtos`}
          className="min-w-0 flex-1 bg-transparent py-3 text-[16px] outline-none"
        />
      </div>

      <ul className={`mt-4 divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-white ${pendente ? "opacity-70" : ""}`}>
        {lista.map((p) => (
          <li key={p.id} className="flex items-center gap-3 p-3">
            <Link href={`/painel/produtos/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
              <img
                src={urlImagem(p.imagens[0]?.caminho)}
                alt=""
                className={`size-16 shrink-0 rounded-xl border border-linha bg-white object-cover ${p.ativo ? "" : "opacity-40 grayscale"}`}
              />
              <div className="min-w-0">
                <p className="truncate font-medium">{p.nome}</p>
                <p className="text-sm text-cafe">{formatarPreco(p.preco_centavos)}</p>
                <p className="truncate text-xs text-cafe-claro">
                  {[p.marca?.nome, p.categoria?.nome, p.lancamento && "Lançamento", p.destaque && "Promoção", `${p.imagens.length} foto(s)`]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </Link>
            <button
              type="button"
              role="switch"
              aria-checked={p.ativo}
              aria-label={p.ativo ? "Ativo na vitrine (tocar para esconder)" : "Escondido (tocar para mostrar)"}
              onClick={() => iniciar(async () => void (await alternarAtivo(p.id, !p.ativo)))}
              className={`flex shrink-0 flex-col items-center gap-1 text-[0.65rem] ${p.ativo ? "text-emerald-700" : "text-cafe-claro"}`}
            >
              <span className={`flex h-6 w-11 items-center rounded-full p-0.5 transition ${p.ativo ? "bg-emerald-600" : "bg-linha"}`}>
                <span className={`size-5 rounded-full bg-white shadow transition ${p.ativo ? "translate-x-5" : ""}`} />
              </span>
              {p.ativo ? "Na vitrine" : "Escondido"}
            </button>
          </li>
        ))}
        {lista.length === 0 && <li className="p-8 text-center text-cafe-claro">Nenhum produto encontrado.</li>}
      </ul>
    </>
  );
}
