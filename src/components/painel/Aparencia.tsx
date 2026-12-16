"use client";

import { useRef, useState, useTransition } from "react";
import { salvarBanner, salvarSecoes } from "@/app/painel/acoes";
import { SECOES_HOME, type VitrineConfig } from "@/lib/types";
import { urlImagem } from "@/lib/imagem";
import { supabaseNavegador } from "@/lib/supabase-navegador";
import { canvasParaFoto } from "@/lib/foto-quadrada";

const LARGURA_BANNER = 1536; // banners maiores são reduzidos para esta largura

export function EditorAparencia({ config }: { config: VitrineConfig }) {
  return (
    <div className="space-y-10 pt-4">
      <OrdemSecoes inicial={config.secoes} />
      <TrocarBanner config={config} />
    </div>
  );
}

function OrdemSecoes({ inicial }: { inicial: VitrineConfig["secoes"] }) {
  const [secoes, setSecoes] = useState(inicial);
  const [pendente, iniciar] = useTransition();
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);

  function gravar(nova: VitrineConfig["secoes"]) {
    const anterior = secoes;
    setSecoes(nova);
    iniciar(async () => {
      const r = await salvarSecoes(nova);
      if (!r.ok) setSecoes(anterior);
      setAviso(r.ok ? { ok: true, texto: "Salvo! A vitrine já mostra a nova ordem." } : { ok: false, texto: r.erro });
    });
  }

  const mover = (i: number, d: -1 | 1) => {
    const n = [...secoes];
    [n[i], n[i + d]] = [n[i + d], n[i]];
    gravar(n);
  };

  return (
    <section>
      <h2 className="font-serif text-xl font-semibold">Seções da página inicial</h2>
      <p className="mt-1 text-sm text-cafe-claro">
        Use as setas para mudar a ordem. O banner, a busca e as categorias ficam sempre no topo.
      </p>
      <ul className={`mt-3 divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-white ${pendente ? "opacity-70" : ""}`}>
        {secoes.map((s, i) => (
          <li key={s.id} className="flex items-center gap-2 p-2">
            <div className="flex flex-col">
              <button type="button" disabled={i === 0 || pendente} onClick={() => mover(i, -1)} aria-label="Subir" className="px-2 text-cafe-claro disabled:opacity-20">
                ▲
              </button>
              <button type="button" disabled={i === secoes.length - 1 || pendente} onClick={() => mover(i, 1)} aria-label="Descer" className="px-2 text-cafe-claro disabled:opacity-20">
                ▼
              </button>
            </div>
            <span className="w-6 text-center text-sm text-cafe-claro">{i + 1}º</span>
            <span className={`flex-1 text-[15px] ${s.visivel ? "" : "text-cafe-claro line-through"}`}>
              {SECOES_HOME.find((x) => x.id === s.id)?.rotulo}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={s.visivel}
              disabled={pendente}
              onClick={() => gravar(secoes.map((x) => (x.id === s.id ? { ...x, visivel: !x.visivel } : x)))}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs ${s.visivel ? "bg-emerald-100 text-emerald-900" : "bg-creme text-cafe-claro"}`}
            >
              {s.visivel ? "Visível" : "Oculta"}
            </button>
          </li>
        ))}
      </ul>
      {aviso && <p className={`mt-2 text-sm ${aviso.ok ? "text-emerald-700" : "text-red-700"}`}>{aviso.texto}</p>}
    </section>
  );
}

function TrocarBanner({ config }: { config: VitrineConfig }) {
  const atual = config.banner_caminho ? urlImagem(config.banner_caminho) : "/banner.jpg";
  const [previa, setPrevia] = useState<{ url: string; blob: Blob; w: number; h: number } | null>(null);
  const [estado, setEstado] = useState<string | null>(null);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const entrada = useRef<HTMLInputElement>(null);

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return;
    setAviso(null);
    if (!/^image\/(jpeg|png|webp)$/.test(arquivo.type))
      return setAviso({ ok: false, texto: "Use uma imagem JPG, PNG ou WebP." });
    try {
      setEstado("Preparando a imagem...");
      const bm = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
      const k = Math.min(1, LARGURA_BANNER / bm.width);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bm.width * k);
      canvas.height = Math.round(bm.height * k);
      const ctx = canvas.getContext("2d")!;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(bm, 0, 0, canvas.width, canvas.height);
      bm.close();
      const blob = await canvasParaFoto(canvas, 0.85);
      if (previa) URL.revokeObjectURL(previa.url);
      setPrevia({ url: URL.createObjectURL(blob), blob, w: canvas.width, h: canvas.height });
      const proporcao = canvas.width / canvas.height;
      if (Math.abs(proporcao - 1.5) > 0.08)
        setAviso({
          ok: false,
          texto: `Atenção: esta imagem não está em 3:2 (está em ${canvas.width} × ${canvas.height}). Ela vai aparecer inteira, mas com outra altura.`,
        });
    } catch {
      setAviso({ ok: false, texto: "Não foi possível ler essa imagem. Tente outra." });
    } finally {
      setEstado(null);
    }
  }

  async function publicar() {
    if (!previa) return;
    try {
      setEstado("Enviando o banner...");
      const ext = previa.blob.type === "image/webp" ? "webp" : "jpg";
      const caminho = `vitrine/banner-${crypto.randomUUID()}.${ext}`;
      const { error } = await supabaseNavegador()
        .storage.from("produtos")
        .upload(caminho, previa.blob, { contentType: previa.blob.type, cacheControl: "31536000" });
      if (error) throw new Error("Falha ao enviar. Verifique a internet.");
      setEstado("Salvando...");
      const r = await salvarBanner({ caminho, largura: previa.w, altura: previa.h });
      if (!r.ok) throw new Error(r.erro);
      URL.revokeObjectURL(previa.url);
      setPrevia(null);
      setAviso({ ok: true, texto: "Banner novo publicado na vitrine!" });
    } catch (e) {
      setAviso({ ok: false, texto: e instanceof Error ? e.message : "Não foi possível salvar." });
    } finally {
      setEstado(null);
    }
  }

  async function voltarPadrao() {
    if (!confirm("Voltar para o banner padrão da Elite?")) return;
    setEstado("Salvando...");
    const r = await salvarBanner(null);
    setEstado(null);
    setAviso(r.ok ? { ok: true, texto: "A vitrine voltou a usar o banner padrão." } : { ok: false, texto: r.erro });
  }

  return (
    <section>
      <h2 className="font-serif text-xl font-semibold">Banner da página inicial</h2>
      <p className="mt-2 rounded-xl border border-cafe/20 bg-creme px-3 py-2 text-sm text-cafe">
        <strong>Dimensão recomendada: 1536 × 1024 px (proporção 3:2)</strong> — formatos JPG, PNG ou WebP. O banner aparece
        inteiro, sem cortes, com um degradê leve nas bordas.
      </p>

      <div className="mt-3 overflow-hidden rounded-2xl border border-linha bg-white">
        <p className="px-3 pt-2 text-xs font-medium uppercase tracking-[0.16em] text-cafe-claro">
          {previa ? "Pré-visualização (ainda não publicado)" : config.banner_caminho ? "Banner atual" : "Banner atual (padrão)"}
        </p>
        <img src={previa?.url ?? atual} alt="Banner da vitrine" className="mt-2 block h-auto w-full" />
      </div>

      <input
        ref={entrada}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          escolher(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="mt-3 flex flex-wrap gap-2">
        {previa ? (
          <>
            <button type="button" disabled={!!estado} onClick={publicar} className="rounded-full bg-cafe px-6 py-2.5 text-sm font-medium text-off disabled:opacity-60">
              Publicar este banner
            </button>
            <button
              type="button"
              disabled={!!estado}
              onClick={() => {
                URL.revokeObjectURL(previa.url);
                setPrevia(null);
                setAviso(null);
              }}
              className="rounded-full border border-linha px-5 py-2.5 text-sm"
            >
              Cancelar
            </button>
          </>
        ) : (
          <button type="button" disabled={!!estado} onClick={() => entrada.current?.click()} className="rounded-full bg-cafe px-6 py-2.5 text-sm font-medium text-off disabled:opacity-60">
            Escolher novo banner
          </button>
        )}
        {config.banner_caminho && !previa && (
          <button type="button" disabled={!!estado} onClick={voltarPadrao} className="rounded-full border border-linha px-5 py-2.5 text-sm">
            Voltar ao banner padrão
          </button>
        )}
      </div>
      {estado && <p className="mt-2 text-sm text-cafe-claro">{estado}</p>}
      {aviso && <p className={`mt-2 text-sm ${aviso.ok ? "text-emerald-700" : "text-amber-800"}`}>{aviso.texto}</p>}
    </section>
  );
}
