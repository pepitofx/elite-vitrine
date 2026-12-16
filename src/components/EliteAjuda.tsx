"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { formatarPreco } from "@/lib/format";
import { urlImagem } from "@/lib/imagem";
import { BotaoContato } from "./Contato";
import { IconeSeta } from "./Icones";

type ProdutoIndicado = {
  slug: string;
  nome: string;
  preco_centavos: number;
  preco_antigo_centavos: number | null;
  foto: string | null;
};

type Fala = {
  papel: "cliente" | "elite";
  texto: string;
  opcoes?: string[];
  produtos?: ProdutoIndicado[];
  erro?: boolean;
};

const BOAS_VINDAS: Fala = {
  papel: "elite",
  texto: "Olá! Eu sou a Elite Ajuda. Vou te ajudar a encontrar o modelo ideal na nossa loja. O que você está procurando hoje?",
  opcoes: ["Calçado feminino", "Calçado masculino", "Bolsa", "Ainda não sei"],
};

export function EliteAjuda() {
  const [falas, setFalas] = useState<Fala[]>([BOAS_VINDAS]);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [falas, pensando]);

  async function enviar(mensagem: string) {
    const limpa = mensagem.trim();
    if (!limpa || pensando) return;
    if (limpa === "Recomeçar") {
      setFalas([BOAS_VINDAS]);
      return;
    }
    // Ao tentar de novo, a fala do cliente que falhou não se repete
    const base = falas.filter((f) => !f.erro);
    if (base.at(-1)?.papel === "cliente") base.pop();
    const historico: Fala[] = [...base, { papel: "cliente", texto: limpa }];
    setFalas(historico);
    setTexto("");
    setPensando(true);
    try {
      const resp = await fetch("/api/ajuda", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mensagens: historico.slice(-24).map((f) => ({
            papel: f.papel,
            texto: f.texto,
            produtos: f.produtos?.map((p) => p.slug),
          })),
        }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(json.erro ?? "Não consegui responder agora.");
      setFalas((fs) => [...fs, { papel: "elite", texto: json.mensagem, opcoes: json.opcoes, produtos: json.produtos }]);
    } catch (e) {
      setFalas((fs) => [
        ...fs,
        {
          papel: "elite",
          texto: e instanceof Error ? e.message : "Não consegui responder agora.",
          opcoes: [limpa],
          erro: true,
        },
      ]);
    } finally {
      setPensando(false);
    }
  }

  const ultima = falas.at(-1)!;

  return (
    <div className="mx-auto flex max-w-2xl flex-col px-4 pb-6 pt-6">
      <div className="mb-5 text-center">
        <p className="text-[0.7rem] uppercase tracking-[0.3em] text-cafe-claro">Assistente de compras</p>
        <h1 className="mt-1 font-serif text-4xl font-light">Elite Ajuda</h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-cafe-claro">
          Responda algumas perguntas e receba sugestões do nosso catálogo.
        </p>
      </div>

      <div className="space-y-4" aria-live="polite">
        {falas.map((f, i) => (
          <div key={i} className={f.papel === "cliente" ? "flex justify-end" : ""}>
            <div
              className={`max-w-[85%] rounded-3xl px-4 py-3 text-[15px] leading-relaxed ${
                f.papel === "cliente"
                  ? "rounded-br-md bg-cafe text-off"
                  : `rounded-bl-md border border-linha bg-white text-preto ${f.erro ? "text-red-800" : ""}`
              }`}
            >
              {f.texto}
            </div>

            {f.produtos && f.produtos.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {f.produtos.map((p) => (
                  <Link key={p.slug} href={`/produto/${p.slug}`} className="group block">
                    <div className="aspect-square overflow-hidden rounded-2xl border border-linha/60 bg-white">
                      <img src={urlImagem(p.foto)} alt={p.nome} className="size-full object-contain p-2" loading="lazy" />
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-snug">{p.nome}</p>
                    <p className="flex flex-wrap items-baseline gap-x-1.5">
                      {p.preco_antigo_centavos && p.preco_antigo_centavos > p.preco_centavos && (
                        <span className="text-[0.7rem] text-cafe-claro line-through">{formatarPreco(p.preco_antigo_centavos)}</span>
                      )}
                      <span className="text-sm font-semibold text-cafe">{formatarPreco(p.preco_centavos)}</span>
                    </p>
                    <span className="mt-0.5 inline-flex items-center text-xs text-cafe-claro group-hover:text-cafe">
                      Ver e verificar <IconeSeta className="size-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}

        {pensando && (
          <div className="inline-flex gap-1 rounded-3xl rounded-bl-md border border-linha bg-white px-4 py-4" aria-label="Elite Ajuda está escrevendo">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-2 animate-bounce rounded-full bg-areia" style={{ animationDelay: `${i * 150}ms` }} />
            ))}
          </div>
        )}

        {/* Respostas rápidas da última fala */}
        {!pensando && ultima.papel === "elite" && ultima.opcoes && ultima.opcoes.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {ultima.opcoes.map((o) => (
              <button
                key={o}
                type="button"
                onClick={() => enviar(o)}
                className="rounded-full border border-cafe bg-off px-4 py-2 text-sm text-cafe transition hover:bg-cafe hover:text-off"
              >
                {ultima.erro ? "Tentar de novo" : o}
              </button>
            ))}
            {ultima.erro && (
              <BotaoContato className="rounded-full border border-linha px-4 py-2 text-sm text-cafe-claro">
                Falar com a loja
              </BotaoContato>
            )}
          </div>
        )}
        <div ref={fim} className="scroll-mb-36" />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          enviar(texto);
        }}
        className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] mt-6 flex items-center gap-2 rounded-full border border-linha bg-white p-1.5 pl-4 shadow-lg shadow-cafe/5 md:bottom-6"
      >
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          maxLength={400}
          placeholder="Ou escreva aqui o que procura..."
          aria-label="Sua mensagem"
          className="min-w-0 flex-1 bg-transparent py-2 text-[16px] outline-none placeholder:text-cafe-claro/70"
        />
        <button disabled={pensando || !texto.trim()} className="rounded-full bg-cafe px-5 py-2.5 text-sm font-medium text-off disabled:opacity-50">
          Enviar
        </button>
      </form>
    </div>
  );
}
