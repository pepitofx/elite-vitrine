"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Categoria, Marca } from "@/lib/types";
import { GENEROS } from "@/lib/types";
import { Folha } from "./Folha";
import { IconeBusca, IconeFechar, IconeFiltro } from "./Icones";

type Opcoes = {
  categorias: Categoria[];
  marcas: Marca[];
  cores: { nome: string; hex: string | null }[];
  tamanhos: string[];
};

const CHAVES = ["genero", "categoria", "marca", "cor", "tamanho"] as const;

export function BarraFiltros({ opcoes, total }: { opcoes: Opcoes; total: number }) {
  const router = useRouter();
  const params = useSearchParams();
  const [pendente, iniciar] = useTransition();
  const [folhaAberta, setFolhaAberta] = useState(false);
  const [busca, setBusca] = useState(params.get("q") ?? "");
  const campoBusca = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (params.get("buscar")) campoBusca.current?.focus();
  }, [params]);

  function aplicar(mudancas: Record<string, string | null>) {
    const novo = new URLSearchParams(params.toString());
    novo.delete("buscar");
    for (const [k, v] of Object.entries(mudancas)) {
      if (v) novo.set(k, v);
      else novo.delete(k);
    }
    iniciar(() => router.replace(`/produtos${novo.size ? `?${novo}` : ""}`, { scroll: false }));
  }

  const alternar = (chave: string, valor: string) => aplicar({ [chave]: params.get(chave) === valor ? null : valor });

  const ativos = CHAVES.filter((k) => params.get(k)).map((k) => {
    const v = params.get(k)!;
    const rotulo =
      k === "genero"
        ? GENEROS.find((g) => g.valor === v)?.rotulo
        : k === "categoria"
          ? opcoes.categorias.find((c) => c.slug === v)?.nome
          : k === "marca"
            ? opcoes.marcas.find((m) => m.slug === v)?.nome
            : k === "tamanho"
            ? v === "Único" ? "Tamanho único" : `Tam. ${v}`
            : v;
    return { chave: k, rotulo: rotulo ?? v };
  });
  const qtdFiltrosFolha = ["categoria", "marca", "cor", "tamanho"].filter((k) => params.get(k)).length;

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          campoBusca.current?.blur();
          aplicar({ q: busca.trim() || null });
        }}
        className="flex items-center gap-2 rounded-full border border-linha bg-white p-1.5 pl-4"
      >
        <IconeBusca className="size-5 shrink-0 text-cafe-claro" />
        <input
          ref={campoBusca}
          type="search"
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value);
            if (!e.target.value && params.get("q")) aplicar({ q: null });
          }}
          placeholder="Buscar produtos"
          aria-label="Buscar produtos"
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent py-2 text-[16px] outline-none placeholder:text-cafe-claro/70"
        />
        <button className="rounded-full bg-cafe px-4 py-2 text-sm font-medium text-off">Buscar</button>
      </form>

      <div className="sem-barra -mx-4 flex gap-2 overflow-x-auto px-4">
        <button
          type="button"
          onClick={() => setFolhaAberta(true)}
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-cafe px-4 py-2 text-sm text-cafe"
        >
          <IconeFiltro className="size-4" /> Filtros
          {qtdFiltrosFolha > 0 && (
            <span className="grid size-5 place-items-center rounded-full bg-cafe text-[0.7rem] text-off">
              {qtdFiltrosFolha}
            </span>
          )}
        </button>
        {GENEROS.map((g) => (
          <Chip key={g.valor} ativo={params.get("genero") === g.valor} onClick={() => alternar("genero", g.valor)}>
            {g.rotulo}
          </Chip>
        ))}
        {opcoes.categorias.map((c) => (
          <Chip key={c.id} ativo={params.get("categoria") === c.slug} onClick={() => alternar("categoria", c.slug)}>
            {c.nome}
          </Chip>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className={`text-cafe-claro transition ${pendente ? "opacity-50" : ""}`}>
          {total} {total === 1 ? "produto" : "produtos"}
        </span>
        {ativos
          .filter((a) => a.chave !== "genero" && a.chave !== "categoria")
          .map((a) => (
            <button
              key={a.chave}
              type="button"
              onClick={() => aplicar({ [a.chave]: null })}
              className="flex items-center gap-1 rounded-full bg-creme px-3 py-1 text-cafe"
            >
              {a.rotulo} <IconeFechar className="size-3.5" />
            </button>
          ))}
        {(ativos.length > 0 || params.get("q") || params.get("lista")) && (
          <button
            type="button"
            onClick={() => {
              setBusca("");
              iniciar(() => router.replace("/produtos", { scroll: false }));
            }}
            className="text-cafe-claro underline underline-offset-2"
          >
            Limpar tudo
          </button>
        )}
      </div>

      <Folha aberta={folhaAberta} aoFechar={() => setFolhaAberta(false)} titulo="Filtros">
        <GrupoFiltro titulo="Categoria">
          {opcoes.categorias.map((c) => (
            <Chip key={c.id} ativo={params.get("categoria") === c.slug} onClick={() => alternar("categoria", c.slug)}>
              {c.nome}
            </Chip>
          ))}
        </GrupoFiltro>
        {opcoes.marcas.length > 0 && (
          <GrupoFiltro titulo="Marca">
            {opcoes.marcas.map((m) => (
              <Chip key={m.id} ativo={params.get("marca") === m.slug} onClick={() => alternar("marca", m.slug)}>
                {m.nome}
              </Chip>
            ))}
          </GrupoFiltro>
        )}
        <GrupoFiltro titulo="Cor">
          {opcoes.cores.map((c) => (
            <Chip key={c.nome} ativo={params.get("cor") === c.nome} onClick={() => alternar("cor", c.nome)}>
              <span className="size-3.5 rounded-full border border-linha" style={{ background: c.hex ?? "#ccc" }} />
              {c.nome}
            </Chip>
          ))}
        </GrupoFiltro>
        <GrupoFiltro titulo="Tamanho">
          {opcoes.tamanhos.map((t) => (
            <Chip key={t} ativo={params.get("tamanho") === t} onClick={() => alternar("tamanho", t)}>
              {t}
            </Chip>
          ))}
        </GrupoFiltro>
        <button
          type="button"
          onClick={() => setFolhaAberta(false)}
          className="mt-2 w-full rounded-full bg-cafe py-3.5 font-medium text-off"
        >
          Ver {total} {total === 1 ? "produto" : "produtos"}
        </button>
      </Folha>
    </div>
  );
}

function GrupoFiltro({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <fieldset className="mb-5">
      <legend className="mb-2 text-xs font-medium uppercase tracking-wider text-cafe-claro">{titulo}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

function Chip({ ativo, onClick, children }: { ativo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={`flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm transition ${
        ativo ? "border-cafe bg-cafe text-off" : "border-linha bg-white text-cafe hover:border-cafe"
      }`}
    >
      {children}
    </button>
  );
}
