"use client";

import { useCallback, useRef, useState } from "react";
import type { Produto } from "@/lib/types";
import { formatarPreco, ordenarTamanhos, textoParcelamento } from "@/lib/format";
import { Folha } from "./Folha";
import { TabelaMedidas } from "./TabelaMedidas";
import { urlImagem } from "@/lib/imagem";
import { FormDisponibilidade } from "./FormDisponibilidade";

export function DetalheProduto({ produto: p }: { produto: Produto }) {
  // A cor principal já vem escolhida: a galeria mostra as fotos dela
  const corInicial = p.cores[0] ?? null;
  const [corId, setCorId] = useState<string | null>(corInicial?.id ?? null);
  const [tamanho, setTamanho] = useState<string | null>(corInicial?.tamanhos.length === 1 ? corInicial.tamanhos[0] : null);
  const [formAberto, setFormAberto] = useState(false);
  const [guiaAberto, setGuiaAberto] = useState(false);
  const [fotoAtual, setFotoAtual] = useState(0);
  const trilho = useRef<HTMLDivElement>(null);

  const cor = p.cores.find((c) => c.id === corId) ?? null;
  const todosTamanhos = ordenarTamanhos([...new Set(p.cores.flatMap((c) => c.tamanhos))]);
  const fotosDaCor = cor?.imagens.length ? cor.imagens : p.imagens;
  const imagens = fotosDaCor.length ? fotosDaCor : [{ id: "x", caminho: "", ordem: 0 }];
  const promo = p.preco_antigo_centavos && p.preco_antigo_centavos > p.preco_centavos;

  const irParaFoto = useCallback((i: number) => {
    const el = trilho.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
    setFotoAtual(i);
  }, []);

  function escolherCor(id: string) {
    const nova = p.cores.find((c) => c.id === id)!;
    setCorId(id);
    if (tamanho && !nova.tamanhos.includes(tamanho)) setTamanho(null);
    if (nova.tamanhos.length === 1) setTamanho(nova.tamanhos[0]);
    // A galeria troca para as fotos da cor: volta para a primeira
    trilho.current?.scrollTo({ left: 0 });
    setFotoAtual(0);
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-2 md:gap-10 md:px-4 md:pt-8" data-genero={p.genero}>
      {/* Galeria: deslize com o dedo no celular */}
      <div className="md:sticky md:top-24 md:self-start">
        <div className="relative">
          <div
            ref={trilho}
            onScroll={(e) => {
              const el = e.currentTarget;
              setFotoAtual(Math.round(el.scrollLeft / el.clientWidth));
            }}
            className="sem-barra flex aspect-[4/5] snap-x snap-mandatory overflow-x-auto bg-white md:rounded-3xl"
          >
            {imagens.map((img, i) => (
              <img
                key={img.id}
                src={urlImagem(img.caminho)}
                alt={`${p.nome}${cor ? ` ${cor.nome}` : ""}, foto ${i + 1} de ${imagens.length}`}
                loading={i === 0 ? "eager" : "lazy"}
                className="size-full shrink-0 snap-center object-cover"
              />
            ))}
          </div>
          {imagens.length > 1 && (
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden">
              {imagens.map((img, i) => (
                <span
                  key={img.id}
                  className={`h-1.5 rounded-full transition-all ${i === fotoAtual ? "w-5 bg-cafe" : "w-1.5 bg-cafe/30"}`}
                />
              ))}
            </div>
          )}
        </div>
        {imagens.length > 1 && (
          <div className="mt-3 hidden gap-2 px-4 md:flex md:px-0">
            {imagens.map((img, i) => (
              <button
                key={img.id}
                type="button"
                onClick={() => irParaFoto(i)}
                aria-label={`Ver foto ${i + 1}`}
                className={`aspect-[4/5] w-14 overflow-hidden rounded-xl border-2 bg-white ${
                  i === fotoAtual ? "border-cafe" : "border-transparent opacity-70"
                }`}
              >
                <img src={urlImagem(img.caminho)} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Informações e escolhas */}
      <div className="px-4 md:px-0">
        {(p.marca || p.categoria) && (
          <p className="text-xs uppercase tracking-[0.25em] text-cafe-claro">
            {p.marca && (
              <a href={`/produtos?marca=${p.marca.slug}`} className="font-semibold text-cafe hover:text-preto">
                {p.marca.nome}
              </a>
            )}
            {p.marca && p.categoria && <span className="mx-2 text-cafe/30">·</span>}
            {p.categoria?.nome}
          </p>
        )}
        <h1 className="mt-1 font-serif font-semibold tracking-tight text-2xl leading-tight md:text-3xl">{p.nome}</h1>
        <p className="mt-2 flex items-baseline gap-3">
          {promo && (
            <span className="text-cafe-claro line-through">{formatarPreco(p.preco_antigo_centavos!)}</span>
          )}
          <span className="text-2xl font-semibold text-cafe">{formatarPreco(p.preco_centavos)}</span>
        </p>
        {textoParcelamento(p.preco_centavos) && (
          <p className="mt-1 text-sm text-cafe-claro">{textoParcelamento(p.preco_centavos)}</p>
        )}

        {p.descricao && <p className="mt-4 whitespace-pre-line leading-relaxed text-cafe-claro">{p.descricao}</p>}

        <div className="mt-6">
          <p className="mb-2 text-sm">
            <span className="font-medium">Cor</span>
            {cor && <span className="text-cafe-claro">: {cor.nome}</span>}
          </p>
          <div className="flex flex-wrap gap-2">
            {p.cores.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={c.id === corId}
                onClick={() => escolherCor(c.id)}
                className={`flex items-center gap-2 rounded-full border py-2 pl-2 pr-4 text-sm transition ${
                  c.id === corId ? "border-cafe bg-cafe text-off" : "border-linha bg-white hover:border-cafe"
                }`}
              >
                <span className="size-5 rounded-full border border-linha" style={{ background: c.cor_hex ?? "#ccc" }} />
                {c.nome}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <p className="text-sm font-medium">Tamanho</p>
            {todosTamanhos.some((t) => t !== "Único") && (
              <button
                type="button"
                onClick={() => setGuiaAberto(true)}
                className="text-xs text-cafe-claro underline underline-offset-4 hover:text-preto"
              >
                Guia de medidas
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {todosTamanhos.map((t) => {
              const disponivel = !cor || cor.tamanhos.includes(t);
              const unico = t === "Único";
              return (
                <button
                  key={t}
                  type="button"
                  disabled={!disponivel}
                  aria-pressed={t === tamanho}
                  onClick={() => setTamanho(t === tamanho ? null : t)}
                  className={`h-12 rounded-xl border text-sm transition ${unico ? "px-4" : "w-12"} ${
                    t === tamanho
                      ? "border-cafe bg-cafe text-off"
                      : disponivel
                        ? "border-linha bg-white hover:border-cafe"
                        : "cursor-not-allowed border-linha text-cafe-claro/40 line-through"
                  }`}
                >
                  {unico ? "Tamanho único" : t}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-7">
          {cor && tamanho ? (
            <button
              type="button"
              onClick={() => setFormAberto(true)}
              className="w-full rounded-full bg-cafe py-4 text-base font-medium text-off shadow-lg shadow-cafe/20 transition hover:bg-preto"
            >
              Verificar disponibilidade
            </button>
          ) : (
            <p className="rounded-full bg-creme py-4 text-center text-sm text-cafe-claro">
              {!cor ? "Escolha a cor" : "Escolha o tamanho"} para verificar a disponibilidade
            </p>
          )}
          <p className="mt-3 text-center text-xs text-cafe-claro">
            Sem compromisso: a nossa equipe confirma pelo WhatsApp.
          </p>
        </div>
      </div>

      <Folha aberta={guiaAberto} aoFechar={() => setGuiaAberto(false)} titulo="Guia de medidas">
        <TabelaMedidas genero={p.genero === "masculino" ? "masculino" : "feminino"} />
      </Folha>

      {cor && tamanho && (
        <FormDisponibilidade
          aberto={formAberto}
          aoFechar={() => setFormAberto(false)}
          produto={p}
          cor={cor.nome}
          tamanho={tamanho}
          foto={imagens[0]?.caminho}
        />
      )}
    </div>
  );
}
