"use client";

import { useState } from "react";
import type { Produto } from "@/lib/types";
import { apenasDigitos, mascararTelefone } from "@/lib/format";
import { urlImagem } from "@/lib/imagem";
import { Folha } from "./Folha";
import { IconeCheck } from "./Icones";

type Estado = "editando" | "enviando" | "enviado";

export function FormDisponibilidade({
  aberto,
  aoFechar,
  produto,
  cor,
  tamanho,
  foto,
}: {
  foto?: string;
  aberto: boolean;
  aoFechar: () => void;
  produto: Produto;
  cor: string;
  tamanho: string;
}) {
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [estado, setEstado] = useState<Estado>("editando");
  const [erro, setErro] = useState<string | null>(null);

  function fechar() {
    aoFechar();
    if (estado === "enviado") setEstado("editando");
    setErro(null);
  }

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErro(null);
    const digitos = apenasDigitos(telefone);
    if (nome.trim().length < 2) return setErro("Digite o seu nome.");
    if (digitos.length < 10 || digitos.length > 11) return setErro("Digite o WhatsApp com DDD, ex.: (11) 98765-4321.");

    setEstado("enviando");
    try {
      const resp = await fetch("/api/solicitacoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          produto_id: produto.id,
          cor,
          tamanho,
          nome: nome.trim(),
          telefone: digitos,
          site: new FormData(e.currentTarget).get("site"),
        }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(json.erro ?? "Não foi possível enviar agora.");
      setEstado("enviado");
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Não foi possível enviar agora.");
      setEstado("editando");
    }
  }

  const tamanhoTexto = tamanho === "Único" ? "Tamanho único" : `Tamanho ${tamanho}`;

  return (
    <Folha aberta={aberto} aoFechar={fechar} titulo={estado === "enviado" ? "Pedido recebido!" : "Verificar disponibilidade"}>
      <div className="mb-5 flex items-center gap-3 rounded-2xl bg-creme p-3">
        <img
          src={urlImagem(foto ?? produto.imagens[0]?.caminho)}
          alt=""
          className="size-16 shrink-0 rounded-xl object-cover"
        />
        <div className="min-w-0 text-sm">
          <p className="truncate font-medium">{produto.nome}</p>
          <p className="text-cafe-claro">
            {cor} · {tamanhoTexto}
          </p>
        </div>
      </div>

      {estado === "enviado" ? (
        <div className="pb-2 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-cafe text-off">
            <IconeCheck className="size-7" />
          </div>
          <p className="mt-4 text-cafe">
            Obrigado, {nome.trim().split(" ")[0]}! A nossa equipe vai verificar e te chamar no WhatsApp{" "}
            <strong>{mascararTelefone(telefone)}</strong> em breve.
          </p>
          <button
            type="button"
            onClick={fechar}
            className="mt-6 w-full rounded-full border border-cafe py-3.5 font-medium text-cafe"
          >
            Continuar olhando
          </button>
        </div>
      ) : (
        <form onSubmit={enviar} className="space-y-4" noValidate>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Seu nome</span>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              autoComplete="name"
              maxLength={80}
              required
              className="w-full rounded-xl border border-linha bg-white px-4 py-3 text-[16px] outline-none focus:border-cafe"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">WhatsApp com DDD</span>
            <input
              value={telefone}
              onChange={(e) => setTelefone(mascararTelefone(e.target.value))}
              inputMode="tel"
              autoComplete="tel-national"
              placeholder="(11) 98765-4321"
              required
              className="w-full rounded-xl border border-linha bg-white px-4 py-3 text-[16px] outline-none focus:border-cafe"
            />
          </label>
          {/* Campo invisível contra robôs de spam */}
          <input name="site" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

          {erro && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{erro}</p>}

          <button
            disabled={estado === "enviando"}
            className="w-full rounded-full bg-cafe py-4 font-medium text-off disabled:opacity-60"
          >
            {estado === "enviando" ? "Enviando..." : "Enviar"}
          </button>
          <p className="text-center text-xs text-cafe-claro">
            Usaremos seu contato apenas para este atendimento.
          </p>
        </form>
      )}
    </Folha>
  );
}
