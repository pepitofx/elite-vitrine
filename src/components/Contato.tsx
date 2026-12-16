"use client";

import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import type { Unidade } from "@/lib/types";
import { linkWhatsApp, mascararTelefone } from "@/lib/format";
import { Folha } from "./Folha";
import { IconeLocal, IconeTelefone, IconeWhatsApp } from "./Icones";

const ContatoCtx = createContext<{ abrir: () => void; unidades: Unidade[] }>({ abrir: () => {}, unidades: [] });

export function useAbrirContato() {
  return useContext(ContatoCtx).abrir;
}

/** Lojas com WhatsApp cadastrado (ELITE I e ELITE II). */
export function useUnidades() {
  return useContext(ContatoCtx).unidades;
}

export function ContatoProvider({ unidades, children }: { unidades: Unidade[]; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const abrir = useCallback(() => setAberto(true), []);
  const fechar = useCallback(() => setAberto(false), []);
  const valor = useMemo(() => ({ abrir, unidades }), [abrir, unidades]);
  // Na Elite Ajuda o campo de mensagem ocupa a parte de baixo da tela
  const semFlutuante = usePathname() === "/ajuda";

  return (
    <ContatoCtx.Provider value={valor}>
      {children}

      {/* Botão flutuante (alto o bastante para não ficar sob selos no canto da tela) */}
      {!semFlutuante && (
      <button
        type="button"
        onClick={abrir}
        className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-4 z-40 flex items-center gap-2 rounded-full bg-cafe px-4 py-3 text-sm font-medium text-off shadow-lg shadow-cafe/30 transition hover:bg-preto md:bottom-20 md:right-6"
      >
        <IconeWhatsApp className="size-5" />
        Entre em contato
      </button>
      )}

      <Folha aberta={aberto} aoFechar={fechar} titulo="Fale com a Elite">
        <p className="mb-4 text-sm text-cafe-claro">Escolha a loja para falar com a nossa equipe.</p>
        <div className="space-y-3">
          {unidades.map((u) => (
            <CartaoUnidade key={u.id} unidade={u} />
          ))}
        </div>
      </Folha>
    </ContatoCtx.Provider>
  );
}

function CartaoUnidade({ unidade: u }: { unidade: Unidade }) {
  const mensagem = "Olá! Vim pela vitrine virtual da Elite e gostaria de atendimento.";
  return (
    <div className="rounded-2xl border border-linha bg-white p-4">
      <p className="font-serif text-xl font-light tracking-wide text-preto">{u.nome}</p>
      {u.endereco && (
        <p className="mt-1 flex items-start gap-1.5 text-sm text-cafe-claro">
          <IconeLocal className="mt-0.5 size-4 shrink-0" />
          {u.link_mapa ? (
            <a href={u.link_mapa} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {u.endereco}
            </a>
          ) : (
            u.endereco
          )}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        {u.whatsapp ? (
          <a
            href={linkWhatsApp(u.whatsapp, mensagem)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-cafe py-3 text-sm font-medium text-off hover:bg-preto"
          >
            <IconeWhatsApp /> WhatsApp
          </a>
        ) : (
          <p className="flex-1 rounded-full bg-creme py-3 text-center text-sm text-cafe-claro">
            WhatsApp em breve
          </p>
        )}
        {u.telefone && (
          <a
            href={`tel:${u.telefone.replace(/\D/g, "")}`}
            className="flex items-center justify-center gap-2 rounded-full border border-cafe px-4 py-3 text-sm font-medium text-cafe"
            aria-label={`Ligar para ${u.nome}: ${mascararTelefone(u.telefone)}`}
          >
            <IconeTelefone /> Ligar
          </a>
        )}
      </div>
    </div>
  );
}

export function BotaoContato({ className, children }: { className?: string; children: ReactNode }) {
  const abrir = useAbrirContato();
  return (
    <button type="button" onClick={abrir} className={className}>
      {children}
    </button>
  );
}
