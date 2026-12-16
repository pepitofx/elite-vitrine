"use client";

import { useEffect, useRef, useState } from "react";

const SAIDA = 1600; // a foto enquadrada sai quadrada, 1600 x 1600

/**
 * Cor predominante nas bordas da foto (fundo branco, bege, colorido...).
 * Usada para preencher as sobras quando a foto inteira não cobre o quadrado.
 */
function corDasBordas(img: HTMLImageElement): string {
  const lado = 64;
  const k = lado / Math.max(img.naturalWidth, img.naturalHeight);
  const w = Math.max(1, Math.round(img.naturalWidth * k));
  const h = Math.max(1, Math.round(img.naturalHeight * k));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const grupos = new Map<string, { n: number; r: number; g: number; b: number }>();
  const somar = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const chave = `${r >> 4},${g >> 4},${b >> 4}`; // agrupa tons parecidos
    const grupo = grupos.get(chave) ?? { n: 0, r: 0, g: 0, b: 0 };
    grupo.n++;
    grupo.r += r;
    grupo.g += g;
    grupo.b += b;
    grupos.set(chave, grupo);
  };
  for (let x = 0; x < w; x++) {
    somar(x, 0);
    somar(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    somar(0, y);
    somar(w - 1, y);
  }
  const maior = [...grupos.values()].sort((a, b) => b.n - a.n)[0];
  if (!maior) return "#ffffff";
  const hex = (v: number) => Math.round(v / maior.n).toString(16).padStart(2, "0");
  return `#${hex(maior.r)}${hex(maior.g)}${hex(maior.b)}`;
}

/**
 * Recorte quadrado opcional: arraste a foto com o dedo e use o zoom.
 * No zoom mínimo a foto inteira cabe no quadro; a sobra é pintada com a cor das bordas da própria foto.
 */
export function Enquadrar({
  src,
  aoCancelar,
  aoConcluir,
}: {
  src: string;
  aoCancelar: () => void;
  aoConcluir: (foto: Blob) => void;
}) {
  const quadro = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [lado, setLado] = useState(320);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [erro, setErro] = useState<string | null>(null);
  const [fundo, setFundo] = useState("#ffffff");
  const arrasto = useRef<{ id: number; x: number; y: number } | null>(null);
  const dedos = useRef(new Map<number, { x: number; y: number }>());
  const pinca = useRef<{ dist: number; zoom: number } | null>(null);
  const soltar = (id: number) => {
    dedos.current.delete(id);
    pinca.current = null;
    // Se sobrou um dedo, ele continua arrastando dali
    const resto = [...dedos.current.entries()][0];
    arrasto.current = resto ? { id: resto[0], x: resto[1].x - posAtualRef.current.x, y: resto[1].y - posAtualRef.current.y } : null;
  };
  const posAtualRef = useRef({ x: 0, y: 0 });

  // Carrega a foto (as já enviadas vêm do Supabase: baixamos para poder recortar)
  useEffect(() => {
    let url: string | null = null;
    let cancelado = false;
    (async () => {
      try {
        let origem = src;
        if (!src.startsWith("blob:")) {
          const resp = await fetch(src);
          if (!resp.ok) throw new Error();
          url = URL.createObjectURL(await resp.blob());
          origem = url;
        }
        const el = new Image();
        el.src = origem;
        await el.decode();
        if (cancelado) return;
        setImg(el);
        setFundo(corDasBordas(el));
        // Começa preenchendo o quadro (como um recorte normal)
        setZoom(Math.max(el.naturalWidth, el.naturalHeight) / Math.min(el.naturalWidth, el.naturalHeight));
      } catch {
        if (!cancelado) setErro("Não foi possível abrir a foto para enquadrar.");
      }
    })();
    return () => {
      cancelado = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [src]);

  useEffect(() => {
    const medir = () => quadro.current && setLado(quadro.current.clientWidth);
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);

  const escala = img ? (lado / Math.max(img.naturalWidth, img.naturalHeight)) * zoom : 1;
  const largura = img ? img.naturalWidth * escala : 0;
  const altura = img ? img.naturalHeight * escala : 0;
  const limitar = (p: { x: number; y: number }) => ({
    x: Math.max(-Math.abs(largura - lado) / 2, Math.min(Math.abs(largura - lado) / 2, p.x)),
    y: Math.max(-Math.abs(altura - lado) / 2, Math.min(Math.abs(altura - lado) / 2, p.y)),
  });
  const posAtual = limitar(pos);
  useEffect(() => {
    posAtualRef.current = posAtual;
  });

  function concluir() {
    if (!img) return;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SAIDA;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = fundo;
    ctx.fillRect(0, 0, SAIDA, SAIDA);
    const k = SAIDA / lado;
    ctx.drawImage(
      img,
      (lado / 2 + posAtual.x - largura / 2) * k,
      (lado / 2 + posAtual.y - altura / 2) * k,
      largura * k,
      altura * k,
    );
    canvas.toBlob((b) => (b ? aoConcluir(b) : setErro("Não foi possível gerar a foto.")), "image/jpeg", 0.85);
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-preto text-off" role="dialog" aria-label="Enquadrar foto">
      <div className="flex items-center justify-between px-4 py-3">
        <button type="button" onClick={aoCancelar} className="rounded-full px-3 py-2 text-sm">
          Manter original
        </button>
        <p className="text-sm font-medium">Enquadrar foto</p>
        <button
          type="button"
          onClick={concluir}
          disabled={!img}
          className="rounded-full bg-off px-4 py-2 text-sm font-medium text-cafe disabled:opacity-50"
        >
          Usar
        </button>
      </div>

      <div className="flex flex-1 items-center justify-center p-4">
        <div
          ref={quadro}
          className="relative aspect-square w-full max-w-[28rem] touch-none overflow-hidden rounded-lg"
          style={{ background: fundo }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            arrasto.current = { id: e.pointerId, x: e.clientX - posAtual.x, y: e.clientY - posAtual.y };
            pinca.current = null;
          }}
          onPointerMove={(e) => {
            if (!dedos.current.has(e.pointerId)) return;
            dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            // Dois dedos: pinça para zoom
            if (dedos.current.size >= 2) {
              const [p1, p2] = [...dedos.current.values()];
              const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
              if (pinca.current) setZoom(Math.min(5, Math.max(1, pinca.current.zoom * (dist / pinca.current.dist))));
              else pinca.current = { dist, zoom };
              return;
            }
            const a = arrasto.current;
            if (a && a.id === e.pointerId) setPos(limitar({ x: e.clientX - a.x, y: e.clientY - a.y }));
          }}
          onPointerUp={(e) => soltar(e.pointerId)}
          onPointerCancel={(e) => soltar(e.pointerId)}
          onWheel={(e) => setZoom((z) => Math.min(5, Math.max(1, z * (e.deltaY < 0 ? 1.08 : 1 / 1.08))))}
        >
          {img && (
            <img
              src={img.src}
              alt=""
              draggable={false}
              className="pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none"
              style={{
                width: largura,
                height: altura,
                transform: `translate(calc(-50% + ${posAtual.x}px), calc(-50% + ${posAtual.y}px))`,
              }}
            />
          )}
          {/* Linhas guia (terços) */}
          <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} className="border border-white/40" />
            ))}
          </div>
          {!img && !erro && <p className="absolute inset-0 grid place-items-center text-sm text-cafe">Carregando...</p>}
        </div>
      </div>

      <div className="mx-auto w-full max-w-[28rem] px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {erro && <p className="mb-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{erro}</p>}
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setZoom((z) => Math.max(1, z / 1.2))} className="size-10 rounded-full border border-off/40 text-xl" aria-label="Diminuir zoom">
            −
          </button>
          <input
            type="range"
            min={1}
            max={5}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            aria-label="Zoom"
            className="flex-1 accent-[#f4ebe1]"
          />
          <button type="button" onClick={() => setZoom((z) => Math.min(5, z * 1.2))} className="size-10 rounded-full border border-off/40 text-xl" aria-label="Aumentar zoom">
            +
          </button>
        </div>
        <p className="mt-3 text-center text-xs text-off/70">
          Arraste e use o zoom para centralizar. Diminuindo o zoom, a foto inteira aparece e a sobra ganha a cor do fundo da própria foto.
        </p>
      </div>
    </div>
  );
}
