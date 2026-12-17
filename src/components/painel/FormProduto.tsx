"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Categoria, Marca, Produto } from "@/lib/types";
import { GENEROS, TAMANHOS } from "@/lib/types";
import { excluirProduto, salvarProduto } from "@/app/painel/acoes";
import { formatarPreco, ordenarTamanhos } from "@/lib/format";
import { urlImagem } from "@/lib/imagem";
import { supabaseNavegador } from "@/lib/supabase-navegador";
import { comprimirFoto } from "@/lib/comprimir-foto";
import { extensaoFoto, padronizarFoto } from "@/lib/foto-quadrada";
import { IconeFechar, IconeRecorte, IconeVoltar } from "@/components/Icones";
import { Enquadrar } from "./Enquadrar";

const MAX_FOTOS = 5;

/** Libera da memória as prévias de uma foto nova. */
function liberarFoto(f: Foto) {
  if (f.arquivo) URL.revokeObjectURL(f.preview);
  if (f.original) URL.revokeObjectURL(f.original);
}

const PALETA: { nome: string; hex: string | null }[] = [
  { nome: "Preto", hex: "#1A1A1A" },
  { nome: "Branco", hex: "#F4F1EC" },
  { nome: "Off-white", hex: "#EDE6DA" },
  { nome: "Nude", hex: "#D9B99B" },
  { nome: "Bege", hex: "#CDB79E" },
  { nome: "Caramelo", hex: "#A0673A" },
  { nome: "Marrom", hex: "#5C3A21" },
  { nome: "Café", hex: "#3B2A20" },
  { nome: "Vinho", hex: "#6B1E2E" },
  { nome: "Vermelho", hex: "#B3261E" },
  { nome: "Rosa", hex: "#E8A5B5" },
  { nome: "Azul-marinho", hex: "#1F2A44" },
  { nome: "Azul", hex: "#3A6EA5" },
  { nome: "Verde", hex: "#3F6B4A" },
  { nome: "Cinza", hex: "#8C8C8C" },
  { nome: "Dourado", hex: "#C9A24A" },
  { nome: "Prata", hex: "#BFC3C7" },
  { nome: "Estampado", hex: null },
];

const SALTOS = [
  { valor: "alto", rotulo: "Alto" },
  { valor: "medio", rotulo: "Médio" },
  { valor: "baixo", rotulo: "Baixo" },
  { valor: "sem_salto", rotulo: "Sem salto" },
];

const OCASIOES = [
  { valor: "dia_a_dia", rotulo: "Dia a dia" },
  { valor: "trabalho", rotulo: "Trabalho" },
  { valor: "festa", rotulo: "Festa" },
  { valor: "esporte", rotulo: "Esporte" },
];

const NUMEROS = TAMANHOS.filter((t) => t !== "Único");

/** original = foto do jeito que veio (reduzida), usada em "Ajustar enquadramento" */
type Foto = { id: string; caminho?: string; arquivo?: Blob; preview: string; original?: string };
/** chave = id da cor no banco (cores novas já nascem com um id) */
type CorForm = { chave: string; nome: string; cor_hex: string | null; tamanhos: string[]; fotos: Foto[] };

const centavosDeTexto = (t: string) => {
  const d = t.replace(/\D/g, "").slice(0, 8);
  return d ? Number(d) : null;
};

export function FormProduto({
  produto,
  categorias,
  marcas,
}: {
  produto: Produto | null;
  categorias: Categoria[];
  marcas: (Marca & { ativo: boolean })[];
}) {
  const router = useRouter();
  const [id] = useState(() => produto?.id ?? crypto.randomUUID());
  const [nome, setNome] = useState(produto?.nome ?? "");
  const [preco, setPreco] = useState<number | null>(produto?.preco_centavos ?? null);
  const [precoAntigo, setPrecoAntigo] = useState<number | null>(produto?.preco_antigo_centavos ?? null);
  const [descricao, setDescricao] = useState(produto?.descricao ?? "");
  const [genero, setGenero] = useState<string>(produto?.genero ?? "");
  const [categoriaId, setCategoriaId] = useState<string | null>(produto?.categoria?.id ?? null);
  const [marcaId, setMarcaId] = useState<string>(produto?.marca?.id ?? "");
  // Marcas ativas em ordem alfabética (+ a marca atual do produto, mesmo se foi desativada)
  const opcoesMarca = marcas.filter((m) => m.ativo || m.id === produto?.marca?.id);
  const [lancamento, setLancamento] = useState(produto?.lancamento ?? true);
  const [destaque, setDestaque] = useState(produto?.destaque ?? false);
  const [ativo, setAtivo] = useState(produto?.ativo ?? true);
  const [salto, setSalto] = useState<string | null>(produto?.tipo_salto ?? null);
  const [ocasioes, setOcasioes] = useState<string[]>(produto?.ocasioes ?? []);
  const [cores, setCores] = useState<CorForm[]>(
    () =>
      produto?.cores.map((c) => ({
        chave: c.id,
        nome: c.nome,
        cor_hex: c.cor_hex,
        tamanhos: c.tamanhos,
        fotos: c.imagens.map((i) => ({ id: i.id, caminho: i.caminho, preview: urlImagem(i.caminho) })),
      })) ?? [],
  );
  const [escolhendoCor, setEscolhendoCor] = useState(false);
  const [corLivre, setCorLivre] = useState("");
  const [preparandoFotos, setPreparandoFotos] = useState(false);
  // Enquadramento rápido: fotos cortadas ao subir entram numa fila e o editor abre sozinho;
  // o botão da miniatura reabre a qualquer momento. Cancelar mantém o enquadramento automático.
  const [fila, setFila] = useState<{ cor: string; foto: Foto }[]>([]);
  const enquadrando = fila[0] ?? null;
  const setEnquadrando = (item: { cor: string; foto: Foto } | null) => setFila(item ? [item] : (q) => q.slice(1));
  const [salvando, setSalvando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  // Libera a memória das prévias de fotos novas ao sair da tela
  const coresRef = useRef(cores);
  useEffect(() => {
    coresRef.current = cores;
  }, [cores]);
  useEffect(
    () => () => coresRef.current.forEach((c) => c.fotos.forEach(liberarFoto)),
    [],
  );

  const mudarFotos = (chave: string, mudar: (fotos: Foto[]) => Foto[]) =>
    setCores((cs) => cs.map((c) => (c.chave === chave ? { ...c, fotos: mudar(c.fotos) } : c)));

  async function adicionarFotos(chave: string, arquivos: FileList | null) {
    if (!arquivos?.length) return;
    const cor = cores.find((c) => c.chave === chave)!;
    const vagas = MAX_FOTOS - cor.fotos.length;
    const lista = [...arquivos].slice(0, vagas);
    if (arquivos.length > vagas) setErro(`Cada cor aceita no máximo ${MAX_FOTOS} fotos.`);
    setPreparandoFotos(true);
    const novas: Foto[] = [];
    const paraAjustar: Foto[] = [];
    for (const arq of lista) {
      try {
        // Padrão automático da vitrine: 4:5, 1080 x 1350 (WebP)
        const original = await comprimirFoto(arq);
        const { foto: pronta, precisaAjuste } = await padronizarFoto(original);
        const foto: Foto = {
          id: crypto.randomUUID(),
          arquivo: pronta,
          preview: URL.createObjectURL(pronta),
          original: URL.createObjectURL(original),
        };
        novas.push(foto);
        if (precisaAjuste) paraAjustar.push(foto);
      } catch {
        setErro("Uma das fotos não pôde ser lida. Tente outra.");
      }
    }
    mudarFotos(chave, (f) => [...f, ...novas].slice(0, MAX_FOTOS));
    setFila((q) => [...q, ...paraAjustar.map((foto) => ({ cor: chave, foto }))]);
    setPreparandoFotos(false);
  }

  function moverFoto(chave: string, i: number, para: number) {
    mudarFotos(chave, (f) => {
      const n = [...f];
      const [item] = n.splice(i, 1);
      n.splice(para, 0, item);
      return n;
    });
  }

  function removerFoto(chave: string, foto: Foto) {
    liberarFoto(foto);
    mudarFotos(chave, (f) => f.filter((x) => x.id !== foto.id));
  }

  // A foto enquadrada substitui a original (a antiga é apagada ao salvar)
  function concluirEnquadramento(blob: Blob) {
    if (!enquadrando) return;
    const { cor, foto } = enquadrando;
    if (foto.arquivo) URL.revokeObjectURL(foto.preview);
    // Mantém a foto original para poder ajustar de novo
    const nova: Foto = { id: crypto.randomUUID(), arquivo: blob, preview: URL.createObjectURL(blob), original: foto.original };
    mudarFotos(cor, (f) => f.map((x) => (x.id === foto.id ? nova : x)));
    setEnquadrando(null);
  }

  function tornarPrincipal(chave: string) {
    setCores((cs) => [...cs.filter((c) => c.chave === chave), ...cs.filter((c) => c.chave !== chave)]);
  }

  function removerCor(c: CorForm) {
    if (c.fotos.length && !confirm(`Remover a cor "${c.nome}" e as fotos dela?`)) return;
    c.fotos.forEach(liberarFoto);
    setCores((cs) => cs.filter((x) => x.chave !== c.chave));
  }

  function adicionarCor(nomeCor: string, hex: string | null) {
    const limpo = nomeCor.trim();
    if (!limpo) return;
    if (cores.some((c) => c.nome.toLowerCase() === limpo.toLowerCase())) {
      setErro(`A cor "${limpo}" já foi adicionada.`);
      return;
    }
    // A nova cor já vem com os tamanhos da cor anterior, para agilizar
    const tamanhos = cores.at(-1)?.tamanhos ?? [];
    setCores((cs) => [...cs, { chave: crypto.randomUUID(), nome: limpo, cor_hex: hex, tamanhos, fotos: [] }]);
    setEscolhendoCor(false);
    setCorLivre("");
    setErro(null);
  }

  const atualizarCor = (chave: string, mud: Partial<CorForm>) =>
    setCores((cs) => cs.map((c) => (c.chave === chave ? { ...c, ...mud } : c)));

  function alternarTamanho(chave: string, t: string) {
    const c = cores.find((x) => x.chave === chave)!;
    const tem = c.tamanhos.includes(t);
    let novos = tem ? c.tamanhos.filter((x) => x !== t) : [...c.tamanhos, t];
    // "Único" não combina com numeração
    if (!tem) novos = t === "Único" ? ["Único"] : novos.filter((x) => x !== "Único");
    atualizarCor(chave, { tamanhos: ordenarTamanhos(novos) });
  }

  async function salvar() {
    setErro(null);
    if (!nome.trim()) return setErro("Digite o nome do produto.");
    if (!preco) return setErro("Digite o preço.");
    if (!genero) return setErro("Escolha o gênero.");
    if (cores.length === 0) return setErro("Adicione pelo menos uma cor.");
    const semTamanho = cores.find((c) => c.tamanhos.length === 0);
    if (semTamanho) return setErro(`Marque os tamanhos da cor "${semTamanho.nome}".`);

    try {
      // 1) Envia as fotos novas para o Storage
      const db = supabaseNavegador();
      const total = cores.reduce((n, c) => n + c.fotos.filter((f) => !f.caminho).length, 0);
      let enviadas = 0;
      const caminhos = new Map<string, string>();
      for (const c of cores)
        for (const f of c.fotos) {
          if (f.caminho) continue;
          setSalvando(`Enviando foto ${++enviadas} de ${total}...`);
          const caminho = `${id}/${f.id}.${extensaoFoto(f.arquivo!)}`;
          const { error } = await db.storage
            .from("produtos")
            .upload(caminho, f.arquivo!, { contentType: f.arquivo!.type || "image/jpeg", cacheControl: "31536000", upsert: false });
          if (error && !error.message.includes("exists")) throw new Error("Falha ao enviar uma foto. Verifique a internet.");
          caminhos.set(f.id, caminho);
        }
      // As fotos já enviadas viram "existentes" (se der erro depois, não sobem de novo)
      const coresEnviadas = cores.map((c) => ({
        ...c,
        fotos: c.fotos.map((f) => ({ ...f, caminho: f.caminho ?? caminhos.get(f.id) })),
      }));
      setCores(coresEnviadas);

      // 2) Grava o produto, as fotos, as cores e os tamanhos
      setSalvando("Salvando produto...");
      const r = await salvarProduto({
        id,
        novo: !produto,
        nome,
        descricao,
        preco_centavos: preco,
        preco_antigo_centavos: precoAntigo || null,
        genero,
        categoria_id: categoriaId,
        marca_id: marcaId || null,
        lancamento,
        destaque,
        ativo,
        tipo_salto: salto,
        ocasioes,
        cores: coresEnviadas.map((c) => ({
          id: c.chave,
          nome: c.nome,
          cor_hex: c.cor_hex,
          tamanhos: c.tamanhos,
          imagens: c.fotos.map((f) => ({ id: f.id, caminho: f.caminho! })),
        })),
      });
      if (!r.ok) throw new Error(r.erro);
      router.push("/painel/produtos");
      router.refresh();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível salvar.");
      setSalvando(null);
    }
  }

  async function excluir() {
    if (!produto || !confirm(`Excluir "${produto.nome}" e todas as fotos? Isso não pode ser desfeito.`)) return;
    setSalvando("Excluindo...");
    const r = await excluirProduto(produto.id);
    if (!r.ok) {
      setErro(r.erro);
      setSalvando(null);
      return;
    }
    router.push("/painel/produtos");
    router.refresh();
  }

  return (
    <div className="pb-28 md:pb-24">
      <Link href="/painel/produtos" className="inline-flex items-center gap-1 text-sm text-cafe-claro">
        <IconeVoltar className="size-4" /> Produtos
      </Link>
      <h1 className="mt-1 font-serif font-semibold tracking-tight text-2xl">{produto ? "Editar produto" : "Novo produto"}</h1>

      {/* Dados principais */}
      <Secao titulo="Produto">
        <Campo rotulo="Nome">
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={120}
            placeholder="Ex.: Sandália Salto Bloco Verona"
            className="campo"
          />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Preço">
            <input
              value={preco ? formatarPreco(preco) : ""}
              onChange={(e) => setPreco(centavosDeTexto(e.target.value))}
              inputMode="numeric"
              placeholder="R$ 0,00"
              className="campo"
            />
          </Campo>
          <Campo rotulo="Preço antigo (opcional)">
            <input
              value={precoAntigo ? formatarPreco(precoAntigo) : ""}
              onChange={(e) => {
                const valor = centavosDeTexto(e.target.value);
                // Preço antigo preenchido = promoção (dá para desmarcar depois)
                if (!precoAntigo && valor) setDestaque(true);
                if (precoAntigo && !valor) setDestaque(false);
                setPrecoAntigo(valor);
              }}
              inputMode="numeric"
              placeholder="De R$..."
              className="campo"
            />
          </Campo>
        </div>
        <Campo rotulo="Descrição (opcional)">
          <textarea
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Material, altura do salto, conforto..."
            className="campo resize-y"
          />
        </Campo>
        <Campo rotulo="Gênero">
          <Chips opcoes={GENEROS.map((g) => ({ valor: g.valor, rotulo: g.rotulo }))} valor={genero} aoMudar={(v) => setGenero(v ?? "")} />
        </Campo>
        <Campo rotulo="Marca">
          <select value={marcaId} onChange={(e) => setMarcaId(e.target.value)} className="campo">
            <option value="">Sem marca</option>
            {opcoesMarca.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
                {m.ativo ? "" : " (desativada)"}
              </option>
            ))}
          </select>
          {marcas.length === 0 && (
            <span className="mt-1 block text-xs text-cafe-claro">Cadastre as marcas em Ajustes &gt; Marcas.</span>
          )}
        </Campo>
        <Campo rotulo="Categoria">
          <Chips
            opcoes={categorias.map((c) => ({ valor: c.id, rotulo: c.nome }))}
            valor={categoriaId}
            aoMudar={setCategoriaId}
            desmarcavel
          />
        </Campo>
      </Secao>

      {/* Vitrine */}
      <Secao titulo="Na vitrine">
        <div className="divide-y divide-linha rounded-2xl border border-linha bg-white">
          <Interruptor rotulo="Ativo" dica="Desligado, o produto some da vitrine" valor={ativo} aoMudar={setAtivo} />
          <Interruptor rotulo="Lançamento" dica="Aparece na seção Lançamentos" valor={lancamento} aoMudar={setLancamento} />
          <Interruptor rotulo="Promoção" dica="Aparece na seção Promoções (liga sozinho com preço antigo)" valor={destaque} aoMudar={setDestaque} />
        </div>
      </Secao>

      {/* Cores e tamanhos */}
      <Secao titulo="Cores, fotos e tamanhos" dica="Cada cor tem as suas fotos (até 5). A cor principal aparece primeiro na vitrine.">
        <div className="space-y-3">
          {cores.map((c, ci) => (
            <div key={c.chave} className={`rounded-2xl border bg-white p-3 ${ci === 0 ? "border-cafe" : "border-linha"}`}>
              <div className="flex items-center gap-2">
                <span className="size-7 shrink-0 rounded-full border border-linha" style={{ background: c.cor_hex ?? "conic-gradient(#b3261e,#c9a24a,#3f6b4a,#3a6ea5,#b3261e)" }} />
                <input
                  value={c.nome}
                  onChange={(e) => atualizarCor(c.chave, { nome: e.target.value })}
                  aria-label="Nome da cor"
                  className="min-w-0 flex-1 rounded-lg px-2 py-1.5 text-[16px] font-medium outline-none focus:bg-creme"
                />
                <button
                  type="button"
                  onClick={() => removerCor(c)}
                  className="rounded-full px-3 py-1.5 text-xs text-cafe-claro hover:bg-creme"
                >
                  Remover
                </button>
              </div>
              {ci === 0 ? (
                <p className="mt-1 text-xs font-medium uppercase tracking-wider text-cafe">★ Cor principal</p>
              ) : (
                <button type="button" onClick={() => tornarPrincipal(c.chave)} className="mt-1 text-xs text-cafe underline underline-offset-2">
                  Definir como cor principal
                </button>
              )}

              {/* Fotos desta cor */}
              <p className="mt-3 text-xs text-cafe-claro">
                Fotos de {c.nome || "esta cor"} ({c.fotos.length}/{MAX_FOTOS}). A primeira é a principal.
              </p>
              <div className="mt-1.5 grid grid-cols-3 gap-2 sm:grid-cols-5">
                {c.fotos.map((f, i) => (
                  <div key={f.id} className="relative aspect-[4/5] overflow-hidden rounded-xl border border-linha bg-white">
                    <img src={f.preview} alt={`Foto ${i + 1} de ${c.nome}`} className="size-full object-cover" />
                    {i === 0 && (
                      <span className="absolute left-1 top-1 rounded-full bg-cafe px-2 py-0.5 text-[0.6rem] font-medium uppercase text-off">
                        Principal
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => removerFoto(c.chave, f)}
                      aria-label="Remover foto"
                      className="absolute right-1 top-1 grid size-7 place-items-center rounded-full bg-preto/70 text-off"
                    >
                      <IconeFechar className="size-4" />
                    </button>
                    <div className="absolute inset-x-1 bottom-1 flex justify-between">
                      <BotaoFoto disabled={i === 0} onClick={() => moverFoto(c.chave, i, i - 1)} rotulo="Mover para a esquerda">‹</BotaoFoto>
                      <BotaoFoto onClick={() => setEnquadrando({ cor: c.chave, foto: f })} rotulo="Ajustar enquadramento">
                        <IconeRecorte className="size-4" />
                      </BotaoFoto>
                      <BotaoFoto disabled={i === c.fotos.length - 1} onClick={() => moverFoto(c.chave, i, i + 1)} rotulo="Mover para a direita">›</BotaoFoto>
                    </div>
                  </div>
                ))}
                {c.fotos.length < MAX_FOTOS && (
                  <label className="flex aspect-[4/5] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-areia text-center text-sm text-cafe">
                    <span className="text-3xl font-light leading-none">+</span>
                    {preparandoFotos ? "Preparando..." : "Foto"}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="sr-only"
                      onChange={(e) => {
                        adicionarFotos(c.chave, e.target.files);
                        e.target.value = "";
                      }}
                    />
                  </label>
                )}
              </div>

              <div className="mt-3 grid grid-cols-7 gap-1.5 sm:grid-cols-[repeat(13,minmax(0,1fr))]">
                {NUMEROS.map((t) => (
                  <ChipTamanho key={t} ativo={c.tamanhos.includes(t)} onClick={() => alternarTamanho(c.chave, t)}>
                    {t}
                  </ChipTamanho>
                ))}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                <ChipTamanho largo ativo={c.tamanhos.includes("Único")} onClick={() => alternarTamanho(c.chave, "Único")}>
                  Tamanho único (bolsas)
                </ChipTamanho>
                <BotaoAtalho onClick={() => atualizarCor(c.chave, { tamanhos: ["34", "35", "36", "37", "38", "39"] })}>34 a 39</BotaoAtalho>
                <BotaoAtalho onClick={() => atualizarCor(c.chave, { tamanhos: ["38", "39", "40", "41", "42", "43", "44"] })}>38 a 44</BotaoAtalho>
                <BotaoAtalho onClick={() => atualizarCor(c.chave, { tamanhos: [...NUMEROS] })}>Todos</BotaoAtalho>
                <BotaoAtalho onClick={() => atualizarCor(c.chave, { tamanhos: [] })}>Limpar</BotaoAtalho>
              </div>

            </div>
          ))}

          {escolhendoCor ? (
            <div className="rounded-2xl border border-cafe bg-white p-3">
              <p className="mb-2 text-sm font-medium">Escolha a cor</p>
              <div className="flex flex-wrap gap-1.5">
                {PALETA.filter((p) => !cores.some((c) => c.nome.toLowerCase() === p.nome.toLowerCase())).map((p) => (
                  <button
                    key={p.nome}
                    type="button"
                    onClick={() => adicionarCor(p.nome, p.hex)}
                    className="flex items-center gap-1.5 rounded-full border border-linha py-1.5 pl-1.5 pr-3 text-sm hover:border-cafe"
                  >
                    <span className="size-5 rounded-full border border-linha" style={{ background: p.hex ?? "conic-gradient(#b3261e,#c9a24a,#3f6b4a,#3a6ea5,#b3261e)" }} />
                    {p.nome}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  adicionarCor(corLivre, null);
                }}
                className="mt-3 flex gap-2"
              >
                <input
                  value={corLivre}
                  onChange={(e) => setCorLivre(e.target.value)}
                  placeholder="Outra cor (digite)"
                  className="campo flex-1"
                />
                <button className="rounded-full bg-cafe px-4 text-sm text-off">Adicionar</button>
              </form>
              <button type="button" onClick={() => setEscolhendoCor(false)} className="mt-2 text-xs text-cafe-claro underline">
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setEscolhendoCor(true)}
              className="w-full rounded-2xl border-2 border-dashed border-areia py-4 text-sm font-medium text-cafe"
            >
              + Adicionar cor
            </button>
          )}
        </div>
      </Secao>

      {/* Ajuda das recomendações */}
      <Secao titulo="Detalhes para o Elite Ajuda (opcional)" dica="Ajudam a assistente a recomendar o produto certo.">
        <Campo rotulo="Tipo de salto">
          <Chips opcoes={SALTOS} valor={salto} aoMudar={setSalto} desmarcavel />
        </Campo>
        <Campo rotulo="Ocasião">
          <div className="flex flex-wrap gap-2">
            {OCASIOES.map((o) => {
              const marcado = ocasioes.includes(o.valor);
              return (
                <button
                  key={o.valor}
                  type="button"
                  aria-pressed={marcado}
                  onClick={() => setOcasioes((l) => (marcado ? l.filter((x) => x !== o.valor) : [...l, o.valor]))}
                  className={`rounded-full border px-4 py-2 text-sm ${marcado ? "border-cafe bg-cafe text-off" : "border-linha bg-white"}`}
                >
                  {o.rotulo}
                </button>
              );
            })}
          </div>
        </Campo>
      </Secao>

      {produto && (
        <button type="button" onClick={excluir} className="mt-8 text-sm text-red-700 underline underline-offset-2">
          Excluir produto
        </button>
      )}

      {enquadrando && (
        <Enquadrar
          key={enquadrando.foto.id}
          src={enquadrando.foto.original ?? enquadrando.foto.preview}
          aoCancelar={() => setEnquadrando(null)}
          aoConcluir={concluirEnquadramento}
        />
      )}

      {/* Barra de salvar, sempre visível */}
      <div className="fixed inset-x-0 bottom-[calc(4.1rem+env(safe-area-inset-bottom))] z-20 border-t border-linha bg-off/95 px-4 py-3 backdrop-blur md:bottom-0">
        <div className="mx-auto max-w-5xl">
          {erro && <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{erro}</p>}
          <button
            type="button"
            onClick={salvar}
            disabled={!!salvando || preparandoFotos}
            className="w-full rounded-full bg-cafe py-3.5 font-medium text-off disabled:opacity-60 md:ml-auto md:block md:w-72"
          >
            {salvando ?? (produto ? "Salvar alterações" : "Cadastrar produto")}
          </button>
        </div>
      </div>
    </div>
  );
}

function Secao({ titulo, dica, children }: { titulo: string; dica?: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-cafe">{titulo}</h2>
      {dica && <p className="mt-0.5 text-xs text-cafe-claro">{dica}</p>}
      <div className="mt-3 space-y-4">{children}</div>
    </section>
  );
}

function Campo({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{rotulo}</p>
      {children}
    </div>
  );
}

function Chips({
  opcoes,
  valor,
  aoMudar,
  desmarcavel,
}: {
  opcoes: { valor: string; rotulo: string }[];
  valor: string | null;
  aoMudar: (v: string | null) => void;
  desmarcavel?: boolean;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          aria-pressed={valor === o.valor}
          onClick={() => aoMudar(valor === o.valor && desmarcavel ? null : o.valor)}
          className={`rounded-full border px-4 py-2 text-sm ${valor === o.valor ? "border-cafe bg-cafe text-off" : "border-linha bg-white"}`}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  );
}

function Interruptor({ rotulo, dica, valor, aoMudar }: { rotulo: string; dica: string; valor: boolean; aoMudar: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={valor} onClick={() => aoMudar(!valor)} className="flex w-full items-center gap-3 p-3 text-left">
      <span className="flex-1">
        <span className="block text-sm font-medium">{rotulo}</span>
        <span className="block text-xs text-cafe-claro">{dica}</span>
      </span>
      <span className={`flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition ${valor ? "bg-cafe" : "bg-linha"}`}>
        <span className={`size-6 rounded-full bg-white shadow transition ${valor ? "translate-x-5" : ""}`} />
      </span>
    </button>
  );
}

function ChipTamanho({ ativo, onClick, largo, children }: { ativo: boolean; onClick: () => void; largo?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      className={`h-10 rounded-lg border text-sm ${largo ? "px-3" : ""} ${ativo ? "border-cafe bg-cafe text-off" : "border-linha bg-off"}`}
    >
      {children}
    </button>
  );
}

function BotaoAtalho({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="h-10 rounded-lg border border-dashed border-areia px-3 text-cafe-claro">
      {children}
    </button>
  );
}

function BotaoFoto({
  onClick,
  disabled,
  rotulo,
  largo,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  rotulo: string;
  largo?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={rotulo}
      className={`grid h-7 place-items-center rounded-full bg-off/90 text-base leading-none text-preto disabled:invisible ${largo ? "px-2.5 text-xs" : "w-7"}`}
    >
      {children}
    </button>
  );
}
