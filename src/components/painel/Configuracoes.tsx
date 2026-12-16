"use client";

import { useState, useTransition } from "react";
import type { Categoria, Unidade } from "@/lib/types";
import { moverCategoria, salvarCategoria, salvarPublicoCategoria, salvarUnidade } from "@/app/painel/acoes";
import { mascararTelefone } from "@/lib/format";

export function FormUnidade({ unidade: u }: { unidade: Unidade }) {
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const zap = u.whatsapp ? mascararTelefone(u.whatsapp.replace(/^55/, "")) : "";

  return (
    <form
      action={(form) =>
        iniciar(async () => {
          const r = await salvarUnidade(u.id, form);
          setAviso(r.ok ? { ok: true, texto: "Salvo!" } : { ok: false, texto: r.erro });
        })
      }
      className="space-y-3 rounded-2xl border border-linha bg-white p-4"
    >
      <p className="font-serif font-semibold text-xl">{u.nome}</p>
      <Rotulo texto="WhatsApp (com DDD)">
        <input name="whatsapp" defaultValue={zap} inputMode="tel" placeholder="(16) 99999-9999" className="campo" />
      </Rotulo>
      <Rotulo texto="Telefone fixo (opcional)">
        <input name="telefone" defaultValue={u.telefone ?? ""} inputMode="tel" className="campo" />
      </Rotulo>
      <Rotulo texto="Endereço (opcional)">
        <input name="endereco" defaultValue={u.endereco ?? ""} placeholder="Rua, número, bairro, cidade" className="campo" />
      </Rotulo>
      <Rotulo texto="Link do Google Maps (opcional)">
        <input name="link_mapa" defaultValue={u.link_mapa ?? ""} inputMode="url" placeholder="https://maps.app.goo.gl/..." className="campo" />
      </Rotulo>
      <div className="flex items-center gap-3">
        <button disabled={pendente} className="rounded-full bg-cafe px-6 py-2.5 text-sm font-medium text-off disabled:opacity-60">
          {pendente ? "Salvando..." : "Salvar"}
        </button>
        {aviso && <span className={`text-sm ${aviso.ok ? "text-emerald-700" : "text-red-700"}`}>{aviso.texto}</span>}
      </div>
    </form>
  );
}

function Rotulo({ texto, children }: { texto: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{texto}</span>
      {children}
    </label>
  );
}

export function ListaCategorias({ categorias }: { categorias: (Categoria & { ativo: boolean })[] }) {
  const [pendente, iniciar] = useTransition();
  const [nova, setNova] = useState("");
  const [erro, setErro] = useState<string | null>(null);

  const rodar = (fn: () => Promise<{ ok: boolean; erro?: string }>) =>
    iniciar(async () => {
      const r = await fn();
      setErro(r.ok ? null : (r.erro ?? "Erro"));
    });

  return (
    <div className={`mt-4 ${pendente ? "opacity-70" : ""}`}>
      <ul className="divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-white">
        {categorias.map((c, i) => (
          <LinhaCategoria
            key={c.id}
            categoria={c}
            primeira={i === 0}
            ultima={i === categorias.length - 1}
            aoSalvar={(nome, ativo) => rodar(() => salvarCategoria(c.id, nome, ativo))}
            aoMover={(d) => rodar(() => moverCategoria(c.id, d))}
            aoPublico={(p) => rodar(() => salvarPublicoCategoria(c.id, p))}
          />
        ))}
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          rodar(async () => {
            const r = await salvarCategoria(null, nova, true);
            if (r.ok) setNova("");
            return r;
          });
        }}
        className="mt-3 flex gap-2"
      >
        <input value={nova} onChange={(e) => setNova(e.target.value)} placeholder="Nova categoria" className="campo flex-1" />
        <button className="rounded-full bg-cafe px-5 text-sm font-medium text-off">Adicionar</button>
      </form>
      {erro && <p className="mt-2 text-sm text-red-700">{erro}</p>}
    </div>
  );
}

function LinhaCategoria({
  categoria: c,
  primeira,
  ultima,
  aoSalvar,
  aoMover,
  aoPublico,
}: {
  categoria: Categoria & { ativo: boolean };
  primeira: boolean;
  ultima: boolean;
  aoSalvar: (nome: string, ativo: boolean) => void;
  aoMover: (d: -1 | 1) => void;
  aoPublico: (p: string) => void;
}) {
  const [nome, setNome] = useState(c.nome);
  return (
    <li className="flex flex-wrap items-center gap-2 p-2">
      <div className="flex flex-col">
        <button type="button" disabled={primeira} onClick={() => aoMover(-1)} aria-label="Subir" className="px-2 text-cafe-claro disabled:opacity-20">
          ▲
        </button>
        <button type="button" disabled={ultima} onClick={() => aoMover(1)} aria-label="Descer" className="px-2 text-cafe-claro disabled:opacity-20">
          ▼
        </button>
      </div>
      <input
        value={nome}
        onChange={(e) => setNome(e.target.value)}
        onBlur={() => nome.trim() !== c.nome && aoSalvar(nome, c.ativo)}
        aria-label="Nome da categoria"
        className={`min-w-0 flex-1 rounded-lg px-2 py-2 text-[16px] outline-none focus:bg-creme ${c.ativo ? "" : "text-cafe-claro line-through"}`}
      />
      <button
        type="button"
        role="switch"
        aria-checked={c.ativo}
        onClick={() => aoSalvar(nome, !c.ativo)}
        className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${c.ativo ? "bg-emerald-100 text-emerald-900" : "bg-creme text-cafe-claro"}`}
      >
        {c.ativo ? "Visível" : "Oculta"}
      </button>
      <div className="flex w-full gap-1 pl-9" role="radiogroup" aria-label={`Onde ${c.nome} aparece`}>
        {(
          [
            ["feminino", "Feminino"],
            ["masculino", "Masculino"],
            ["ambos", "Ambos"],
          ] as const
        ).map(([valor, rotulo]) => (
          <button
            key={valor}
            type="button"
            role="radio"
            aria-checked={(c.publico ?? "ambos") === valor}
            onClick={() => aoPublico(valor)}
            className={`rounded-full border px-3 py-1 text-xs ${
              (c.publico ?? "ambos") === valor ? "border-cafe bg-cafe text-off" : "border-linha text-cafe-claro"
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>
    </li>
  );
}
