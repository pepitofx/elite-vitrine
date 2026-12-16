"use client";

import { useTransition } from "react";
import { excluirSolicitacao, mudarStatus } from "@/app/painel/acoes";
import { linkWhatsApp, mascararTelefone } from "@/lib/format";
import { urlImagem } from "@/lib/imagem";
import { IconeWhatsApp } from "@/components/Icones";

export interface Solicitacao {
  id: string;
  criado_em: string;
  cliente_nome: string;
  cliente_telefone: string;
  produto_id: string | null;
  produto_nome: string;
  produto_foto: string | null;
  cor: string;
  tamanho: string;
  status: "pendente" | "em_atendimento" | "concluido";
}

const ROTULOS = { pendente: "Pendente", em_atendimento: "Em atendimento", concluido: "Concluído" };
const CORES = {
  pendente: "bg-amber-100 text-amber-900",
  em_atendimento: "bg-sky-100 text-sky-900",
  concluido: "bg-emerald-100 text-emerald-900",
};

const dataHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export function CartaoSolicitacao({ s }: { s: Solicitacao }) {
  const [pendente, iniciar] = useTransition();
  const primeiroNome = s.cliente_nome.split(" ")[0];
  const tamanho = s.tamanho === "Único" ? "tamanho único" : `tamanho ${s.tamanho}`;
  const mensagem =
    `Olá, ${primeiroNome}! Aqui é da Elite Calçados & Bolsas. ` +
    `Recebemos seu pedido para verificar a disponibilidade de: ${s.produto_nome}, cor ${s.cor}, ${tamanho}.`;

  const status = (novo: string) => iniciar(async () => void (await mudarStatus(s.id, novo)));

  return (
    <article className={`rounded-2xl border border-linha bg-white p-4 transition ${pendente ? "opacity-60" : ""}`}>
      <div className="flex gap-3">
        <img src={urlImagem(s.produto_foto)} alt="" className="size-20 shrink-0 rounded-xl border border-linha bg-white object-contain p-1" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate font-medium">{s.cliente_nome}</p>
            <span className={`shrink-0 rounded-full px-2 py-0.5 text-[0.7rem] font-medium ${CORES[s.status]}`}>
              {ROTULOS[s.status]}
            </span>
          </div>
          <a href={`tel:${s.cliente_telefone}`} className="text-sm text-cafe underline-offset-2 hover:underline">
            {mascararTelefone(s.cliente_telefone)}
          </a>
          <p className="mt-1 truncate text-sm">{s.produto_nome}</p>
          <p className="text-sm text-cafe-claro">
            {s.cor} · {s.tamanho === "Único" ? "Tamanho único" : `Tam. ${s.tamanho}`}
          </p>
          <p className="mt-0.5 text-xs text-cafe-claro">{dataHora.format(new Date(s.criado_em))}</p>
        </div>
      </div>

      <a
        href={linkWhatsApp(s.cliente_telefone, mensagem)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => s.status === "pendente" && status("em_atendimento")}
        className="mt-3 flex items-center justify-center gap-2 rounded-full bg-[#1f8f4e] py-3 text-sm font-medium text-white"
      >
        <IconeWhatsApp /> Chamar no WhatsApp
      </a>

      <div className="mt-2 grid grid-cols-3 gap-1.5 text-xs">
        {(Object.keys(ROTULOS) as (keyof typeof ROTULOS)[]).map((k) => (
          <button
            key={k}
            type="button"
            disabled={pendente || s.status === k}
            onClick={() => status(k)}
            className={`rounded-full border py-2 ${
              s.status === k ? "border-cafe bg-cafe text-off" : "border-linha text-cafe hover:border-cafe"
            }`}
          >
            {ROTULOS[k]}
          </button>
        ))}
      </div>
      {s.status === "concluido" && (
        <button
          type="button"
          onClick={() => confirm("Excluir este pedido definitivamente?") && iniciar(async () => void (await excluirSolicitacao(s.id)))}
          className="mt-2 w-full text-center text-xs text-cafe-claro underline underline-offset-2"
        >
          Excluir pedido
        </button>
      )}
    </article>
  );
}
