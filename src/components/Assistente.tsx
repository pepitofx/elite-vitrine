"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Unidade } from "@/lib/types";
import { formatarPreco, linkWhatsApp } from "@/lib/format";
import { urlImagem } from "@/lib/imagem";
import { IconeFechar, IconeLocal, IconeSeta, IconeWhatsApp } from "./Icones";
import { TabelaMedidas } from "./TabelaMedidas";
import type { GeneroTabela } from "@/lib/medidas";

// ---------------------------------------------------------------------
// Assistente flutuante: avatar no canto, balão de boas-vindas e janela de chat
// com duas portas de entrada: ajuda com a escolha (IA) e Fale com a Elite (WhatsApp).
// ---------------------------------------------------------------------

const AJUDA = "Quero ajuda com minha escolha";
const FALE = "Fale com a Elite";
const INICIO = "Voltar ao início";
const MEDIDAS = "Tabela de medidas";
const CHEGAR = "Como chegar";

/** Rota até a loja no Google Maps (abre o app no celular). */
const rotaMaps = (endereco: string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(endereco.replace(", CEP", ","))}`;
const CHAVE_BALAO = "elite-balao-fechado";
const CHAVE_CONVERSA = "elite-conversa";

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
  produtos?: ProdutoIndicado[]; // prévia (até 3)
  selecao?: { url: string; total: number; titulo: string; slugs: string[] }; // link /selecao com todos
  contato?: boolean; // mostra os WhatsApps das lojas
  medidas?: { genero: GeneroTabela; destaque: string | null }; // tabela de medidas visual
  enderecos?: boolean; // cartão "Como chegar" com as duas lojas
  erro?: boolean;
};

const BOAS_VINDAS: Fala = {
  papel: "elite",
  texto: "Olá! Eu sou a Elite Ajuda, assistente da Elite Calçados & Bolsas. Como posso te ajudar?",
  opcoes: [AJUDA, FALE, MEDIDAS, CHEGAR],
};

export function Assistente({
  unidades,
  aberto,
  setAberto,
  iniciar,
  aoIniciar,
}: {
  unidades: Unidade[];
  aberto: boolean;
  setAberto: (v: boolean) => void;
  iniciar?: string | null;
  aoIniciar?: () => void;
}) {
  const [balao, setBalao] = useState(false);
  const [falas, setFalas] = useState<Fala[]>([BOAS_VINDAS]);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const fim = useRef<HTMLDivElement>(null);
  const lojas = unidades.filter((u) => u.whatsapp);

  // A conversa continua ao trocar de página ou recarregar (só nesta aba)
  useEffect(() => {
    try {
      const salva = JSON.parse(sessionStorage.getItem(CHAVE_CONVERSA) ?? "null");
       
      if (Array.isArray(salva) && salva.length) setFalas(salva);
    } catch {}
  }, []);
  useEffect(() => {
    if (falas.length > 1) sessionStorage.setItem(CHAVE_CONVERSA, JSON.stringify(falas.slice(-30)));
    else sessionStorage.removeItem(CHAVE_CONVERSA);
  }, [falas]);

  // Balão "Olá! Precisa de ajuda?" sobe 1 segundo depois de abrir o site,
  // a não ser que o visitante já tenha fechado nesta sessão.
  useEffect(() => {
    if (sessionStorage.getItem(CHAVE_BALAO)) return;
    const t = setTimeout(() => setBalao(true), 1000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (aberto) fim.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [falas, pensando, aberto]);

  // Abriu o chat por qualquer botão: o balão de boas-vindas não volta nesta visita
  useEffect(() => {
    if (!aberto) return;
    sessionStorage.setItem(CHAVE_BALAO, "1");
     
    setBalao(false);
  }, [aberto]);

  function fecharBalao() {
    setBalao(false);
    sessionStorage.setItem(CHAVE_BALAO, "1");
  }

  function abrir() {
    fecharBalao();
    setAberto(true);
  }

  const recomecar = () => setFalas([BOAS_VINDAS]);

  async function enviar(mensagem: string) {
    const limpa = mensagem.trim();
    if (!limpa || pensando) return;
    if (limpa === INICIO || limpa === "Recomeçar") return recomecar();

    // Ao tentar de novo, a fala do cliente que falhou não se repete
    const base = falas.filter((f) => !f.erro);
    if (base.at(-1)?.papel === "cliente") base.pop();
    const historico: Fala[] = [...base, { papel: "cliente", texto: limpa }];
    setTexto("");

    // Respostas que não precisam do servidor
    if (limpa === FALE) {
      setFalas([
        ...historico,
        {
          papel: "elite",
          texto: lojas.length
            ? "Claro! Escolha a loja para falar com a nossa equipe pelo WhatsApp:"
            : "Nossos WhatsApps estão sendo atualizados. Volte em instantes!",
          contato: true,
          opcoes: [AJUDA, INICIO],
        },
      ]);
      return;
    }

    if (limpa === CHEGAR) {
      const comEndereco = unidades.some((u) => u.endereco);
      setFalas([
        ...historico,
        {
          papel: "elite",
          texto: comEndereco
            ? "Vai ser um prazer te receber! Nossas duas lojas ficam no Centro de Sertãozinho:"
            : "Nossos endereços estão sendo atualizados. Fale com a gente pelo WhatsApp!",
          enderecos: comEndereco,
          opcoes: [AJUDA, FALE, INICIO],
        },
      ]);
      return;
    }

    if (limpa === MEDIDAS) {
      // abre na aba do gênero do produto que o cliente está vendo, se der para saber
      const genero = (document.querySelector("[data-genero]") as HTMLElement | null)?.dataset.genero;
      setFalas([
        ...historico,
        {
          papel: "elite",
          texto: "Aqui está a nossa tabela de medidas. Se me disser quantos centímetros mede o seu pé, eu indico o número certo!",
          medidas: { genero: genero === "masculino" ? "masculino" : "feminino", destaque: null },
          opcoes: [AJUDA, FALE, INICIO],
        },
      ]);
      return;
    }

    setFalas(historico);
    setPensando(true);
    try {
      const resp = await fetch("/api/elite-ajuda", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mensagens: historico.slice(-24).map((f) => ({
            papel: f.papel,
            texto: f.texto,
            produtos: f.selecao?.slugs ?? f.produtos?.map((p) => p.slug),
          })),
        }),
      });
      const json = await resp.json().catch(() => ({}));
      if (!resp.ok) throw new Error(json.erro ?? "Não consegui responder agora.");
      setFalas((fs) => [...fs, { papel: "elite", texto: json.mensagem, opcoes: json.opcoes, produtos: json.produtos, selecao: json.selecao, medidas: json.medidas, enderecos: json.enderecos }]);
    } catch (e) {
      setFalas((fs) => [
        ...fs,
        { papel: "elite", texto: e instanceof Error ? e.message : "Não consegui responder agora.", opcoes: [limpa, FALE], erro: true },
      ]);
    } finally {
      setPensando(false);
    }
  }

  // Atalho "Criar minha seleção": abre o chat e já começa a triagem (se a conversa ainda não começou)
  const enviarRef = useRef(enviar);
  useEffect(() => {
    enviarRef.current = enviar;
  });
  useEffect(() => {
    if (!aberto || !iniciar) return;
    aoIniciar?.();
    if (falas.length === 1 || falas.at(-1)?.selecao) enviarRef.current(iniciar);
  }, [aberto, iniciar, aoIniciar, falas]);

  const ultima = falas.at(-1)!;

  return (
    <>
      {/* Avatar + balão (escondidos com o chat aberto) */}
      {!aberto && (
        <div className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] right-4 z-40 flex items-end gap-2 md:bottom-20 md:right-6">
          {balao && (
            <div className="relative mb-3 max-w-[13rem] animate-[subir_.35s_ease-out] rounded-2xl rounded-br-sm border border-linha bg-white py-2.5 pl-3.5 pr-8 text-sm text-preto shadow-lg shadow-cafe/10">
              <button type="button" onClick={abrir} className="text-left">
                Olá! Precisa de ajuda para escolher?
              </button>
              <button
                type="button"
                onClick={fecharBalao}
                aria-label="Fechar mensagem"
                className="absolute right-1.5 top-1.5 grid size-6 place-items-center rounded-full text-cafe-claro hover:bg-creme"
              >
                <IconeFechar className="size-3.5" />
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={abrir}
            aria-label="Abrir a Elite Ajuda"
            className="size-16 shrink-0 overflow-hidden rounded-full border-2 border-cafe bg-creme shadow-lg shadow-cafe/30 transition hover:scale-105"
          >
            <img src="/avatar-rosto.png" alt="" width={64} height={64} loading="eager" fetchPriority="high" className="size-full object-cover" />
          </button>
        </div>
      )}

      {/* Janela do chat */}
      {aberto && (
        <section
          role="dialog"
          aria-label="Elite Ajuda"
          className="fixed inset-x-0 bottom-0 z-50 flex h-[88dvh] flex-col overflow-hidden rounded-t-3xl border border-linha bg-off shadow-2xl shadow-cafe/30 md:inset-x-auto md:bottom-6 md:right-6 md:h-[min(40rem,calc(100dvh-3rem))] md:w-[24rem] md:rounded-3xl"
        >
          <header className="flex items-center gap-3 border-b border-linha bg-cafe px-4 py-3 text-off">
            <img src="/avatar-rosto.png" alt="" className="size-10 rounded-full border border-off/40 bg-creme" />
            <div className="flex-1 leading-tight">
              <p className="font-medium">Elite Ajuda</p>
              <p className="text-xs text-off/70">Assistente da Elite Calçados &amp; Bolsas</p>
            </div>
            <button type="button" onClick={recomecar} className="rounded-full px-2.5 py-1.5 text-xs text-off/80 hover:bg-off/10">
              Recomeçar
            </button>
            <button
              type="button"
              onClick={() => setAberto(false)}
              aria-label="Minimizar"
              className="grid size-8 place-items-center rounded-full text-xl leading-none hover:bg-off/10"
            >
              –
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4" aria-live="polite">
            {falas.map((f, i) => (
              <div key={i} className={f.papel === "cliente" ? "flex justify-end" : ""}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed ${
                    f.papel === "cliente"
                      ? "rounded-br-sm bg-cafe text-off"
                      : `rounded-bl-sm border border-linha bg-white ${f.erro ? "text-red-800" : "text-preto"}`
                  }`}
                >
                  {f.texto}
                </div>

                {f.contato && lojas.length > 0 && (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    {lojas.map((u) => (
                      <div key={u.id} className="flex flex-col gap-1.5">
                        <a
                          href={linkWhatsApp(u.whatsapp!, "Olá! Vim pela vitrine virtual da Elite e gostaria de atendimento.")}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-center gap-2 rounded-full bg-cafe py-3 text-sm font-medium text-off hover:bg-preto"
                        >
                          <IconeWhatsApp className="size-5" /> {u.nome}
                        </a>
                        {u.endereco && (
                          <a
                            href={u.link_mapa ?? undefined}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-start gap-1 px-1 text-[0.7rem] leading-snug text-cafe-claro hover:text-preto"
                          >
                            <IconeLocal className="mt-px size-3.5 shrink-0" />
                            {u.endereco.replace(/, CEP.*$/, "")}
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {f.enderecos && (
                  <div className="mt-2 space-y-2">
                    {unidades
                      .filter((u) => u.endereco)
                      .map((u) => (
                        <div key={u.id} className="rounded-2xl border border-linha bg-white p-3">
                          <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-preto">{u.nome}</p>
                          <p className="mt-1 flex items-start gap-1.5 text-[0.8rem] leading-snug text-cafe-claro">
                            <IconeLocal className="mt-0.5 size-4 shrink-0" />
                            {u.endereco}
                          </p>
                          <a
                            href={rotaMaps(u.endereco!)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2.5 flex items-center justify-center gap-2 rounded-full bg-cafe py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-off hover:bg-preto"
                          >
                            Abrir no Google Maps
                          </a>
                        </div>
                      ))}
                  </div>
                )}

                {f.medidas && (
                  <div className="mt-2 rounded-2xl border border-linha bg-off p-3">
                    <TabelaMedidas genero={f.medidas.genero} destaque={f.medidas.destaque} compacta />
                  </div>
                )}

                {f.produtos && f.produtos.length > 0 && (
                  <div className={`mt-2 grid gap-2 ${f.produtos.length >= 3 ? "grid-cols-3" : "grid-cols-2"}`}>
                    {f.produtos.map((p) => (
                      <Link
                        key={p.slug}
                        href={`/produto/${p.slug}`}
                        onClick={() => setAberto(false)}
                        className="group block overflow-hidden rounded-2xl border border-linha bg-white"
                      >
                        <div className="aspect-[4/5] overflow-hidden bg-white">
                          <img src={urlImagem(p.foto)} alt={p.nome} className="size-full object-cover" loading="lazy" />
                        </div>
                        <div className="p-1.5">
                          <p className="line-clamp-2 text-[0.7rem] leading-snug">{p.nome}</p>
                          <p className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5">
                            {p.preco_antigo_centavos && p.preco_antigo_centavos > p.preco_centavos && (
                              <span className="text-[0.6rem] text-cafe-claro line-through">{formatarPreco(p.preco_antigo_centavos)}</span>
                            )}
                            <span className="text-xs font-semibold text-cafe">{formatarPreco(p.preco_centavos)}</span>
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {f.selecao && (
                  <Link
                    href={f.selecao.url}
                    onClick={() => setAberto(false)}
                    className="mt-2 flex items-center justify-center gap-1.5 rounded-full bg-cafe px-4 py-3 text-center text-sm font-medium text-off shadow-md shadow-cafe/20 hover:bg-preto"
                  >
                    Abrir minha seleção completa ({f.selecao.total} {f.selecao.total === 1 ? "produto" : "produtos"})
                    <IconeSeta className="size-4 shrink-0" />
                  </Link>
                )}
              </div>
            ))}

            {pensando && (
              <div className="inline-flex gap-1 rounded-2xl rounded-bl-sm border border-linha bg-white px-4 py-3.5" aria-label="Elite Ajuda está escrevendo">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="size-2 animate-bounce rounded-full bg-areia" style={{ animationDelay: `${i * 150}ms` }} />
                ))}
              </div>
            )}

            {!pensando && ultima.papel === "elite" && ultima.opcoes && ultima.opcoes.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {ultima.opcoes.map((o, i) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => enviar(o)}
                    className="rounded-full border border-cafe bg-off px-3.5 py-2 text-sm text-cafe transition hover:bg-cafe hover:text-off"
                  >
                    {ultima.erro && i === 0 ? "Tentar de novo" : o}
                  </button>
                ))}
              </div>
            )}
            <div ref={fim} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              enviar(texto);
            }}
            className="flex items-center gap-2 border-t border-linha bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
          >
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              maxLength={400}
              placeholder="Escreva sua mensagem..."
              aria-label="Sua mensagem"
              className="min-w-0 flex-1 rounded-full bg-off px-4 py-2.5 text-[16px] outline-none placeholder:text-cafe-claro/70"
            />
            <button
              disabled={pensando || !texto.trim()}
              className="rounded-full bg-cafe px-4 py-2.5 text-sm font-medium text-off disabled:opacity-50"
            >
              Enviar
            </button>
          </form>
        </section>
      )}
    </>
  );
}
