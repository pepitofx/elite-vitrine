"use client";

import { useEffect, useRef, useState } from "react";
import { FOCO_VERTICAL, FOTO_ALTURA, FOTO_LARGURA, canvasParaFoto, corDasBordas } from "@/lib/foto-quadrada";

const PROPORCAO = FOTO_ALTURA / FOTO_LARGURA; // 4:5 (retrato)

/**
 * Enquadramento rápido no padrão da vitrine (4:5, 1080 x 1350): arraste a foto e use o zoom.
 * Abre preenchendo a moldura, com o foco um pouco abaixo do meio (onde costuma estar o calçado).
 * No zoom mínimo a foto inteira cabe na moldura; a sobra ganha a cor do fundo da própria foto.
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
  const [lado, setLado] = useState(320); // largura da moldura na tela
  const alto = lado * PROPORCAO;
  const posicionado = useRef(false);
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
        // Começa preenchendo a moldura (cover)
        const base = Math.min(1 / el.naturalWidth, PROPORCAO / el.naturalHeight);
        setZoom(Math.max(1 / el.naturalWidth, PROPORCAO / el.naturalHeight) / base);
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

  const escala = img ? Math.min(lado / img.naturalWidth, alto / img.naturalHeight) * zoom : 1;
  const largura = img ? img.naturalWidth * escala : 0;
  const altura = img ? img.naturalHeight * escala : 0;
  const limitar = (p: { x: number; y: number }) => ({
    x: Math.max(-Math.abs(largura - lado) / 2, Math.min(Math.abs(largura - lado) / 2, p.x)),
    y: Math.max(-Math.abs(altura - alto) / 2, Math.min(Math.abs(altura - alto) / 2, p.y)),
  });

  // Posição inicial: o ponto a 65% da altura da foto no centro da moldura
  useEffect(() => {
    if (!img || posicionado.current || altura <= alto) return;
    posicionado.current = true;
     
    setPos({ x: 0, y: altura / 2 - FOCO_VERTICAL * altura });
  }, [img, altura, alto]);
  const posAtual = limitar(pos);
  useEffect(() => {
    posAtualRef.current = posAtual;
  });

  function concluir() {
    if (!img) return;
    const canvas = document.createElement("canvas");
    canvas.width = FOTO_LARGURA;
    canvas.height = FOTO_ALTURA;
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = fundo;
    ctx.fillRect(0, 0, FOTO_LARGURA, FOTO_ALTURA);
    const k = FOTO_LARGURA / lado;
    ctx.drawImage(
      img,
      (lado / 2 + posAtual.x - largura / 2) * k,
      (alto / 2 + posAtual.y - altura / 2) * k,
      largura * k,
      altura * k,
    );
    canvasParaFoto(canvas).then(aoConcluir, () => setErro("Não foi possível gerar a foto."));
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-preto text-off" role="dialog" aria-label="Ajustar enquadramento">
      <div className="flex items-center justify-between px-4 py-3">
        <button type="button" onClick={aoCancelar} className="rounded-full px-3 py-2 text-sm">
          Cancelar
        </button>
        <p className="text-sm font-medium">Ajustar enquadramento</p>
        <button
          type="button"
          onClick={concluir}
          disabled={!img}
          className="rounded-full bg-off px-4 py-2 text-sm font-medium text-cafe disabled:opacity-50"
        >
          Usar foto
        </button>
      </div>

      <div className="flex flex-1 items-center justify-center p-4">
        <div
          ref={quadro}
          className="relative aspect-[4/5] w-full max-w-[min(26rem,calc((100dvh-15rem)*0.8))] touch-none overflow-hidden rounded-lg"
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

      <div className="mx-auto w-full max-w-[26rem] px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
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
          Arraste para posicionar o calçado e use o zoom. Diminuindo o zoom, a foto inteira aparece e a sobra ganha a cor do fundo. Cancelar mantém o ajuste automático.
        </p>
      </div>
    </div>
  );
}
