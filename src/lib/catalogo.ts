import "server-only";
import { cache } from "react";
import dadosDemo from "./demo-dados.json";
import { modoDemo, supabasePublico } from "./supabase";
import { normalizar, ordenarTamanhos } from "./format";
import type { Categoria, Filtros, Genero, Produto, TipoSalto, Unidade } from "./types";

// ---------------------------------------------------------------------
// Leitura do catálogo. A loja tem algumas centenas de produtos no máximo,
// então buscamos o catálogo ativo inteiro e filtramos no servidor: fica
// simples, rápido e permite busca sem acento ("sandalia" acha "Sandália").
// ---------------------------------------------------------------------

export const SELECT_PRODUTO = `
  id, nome, slug, descricao, preco_centavos, preco_antigo_centavos, genero,
  lancamento, destaque, ativo, tipo_salto, ocasioes, criado_em,
  categoria:categorias ( id, nome, slug, ordem ),
  imagens:produto_imagens ( id, caminho, ordem ),
  cores:produto_cores ( id, nome, cor_hex, imagem_id, ordem, tamanhos:cor_tamanhos ( tamanho ) )
`;

export type LinhaProduto = Omit<Produto, "cores" | "categoria"> & {
  categoria: Categoria | Categoria[] | null;
  cores: (Omit<Produto["cores"][number], "tamanhos"> & { tamanhos: { tamanho: string }[] })[];
};

export function montarProduto(l: LinhaProduto): Produto {
  const categoria = Array.isArray(l.categoria) ? (l.categoria[0] ?? null) : l.categoria;
  return {
    ...l,
    categoria,
    imagens: [...l.imagens].sort((a, b) => a.ordem - b.ordem),
    cores: [...l.cores]
      .sort((a, b) => a.ordem - b.ordem)
      .map((c) => ({ ...c, tamanhos: ordenarTamanhos(c.tamanhos.map((t) => t.tamanho)) })),
  };
}

function catalogoDemo(): { produtos: Produto[]; categorias: Categoria[]; unidades: Unidade[] } {
  const categorias: Categoria[] = dadosDemo.categorias.map((c) => ({ id: `cat-${c.slug}`, ...c }));
  const agora = Date.now();
  const produtos: Produto[] = dadosDemo.produtos.map((p, i) => {
    const imagens = [
      ...p.cores.map((_, ci) => ({ id: `${p.slug}-img${ci}`, caminho: `/demo/${p.slug}-${ci + 1}.svg`, ordem: ci })),
      { id: `${p.slug}-detalhe`, caminho: `/demo/${p.slug}-detalhe.svg`, ordem: p.cores.length },
    ];
    return {
      id: `demo-${p.slug}`,
      nome: p.nome,
      slug: p.slug,
      descricao: p.descricao,
      preco_centavos: p.preco,
      preco_antigo_centavos: p.preco_antigo,
      genero: p.genero as Genero,
      categoria: categorias.find((c) => c.slug === p.categoria) ?? null,
      lancamento: p.lancamento,
      destaque: p.destaque,
      ativo: true,
      tipo_salto: p.tipo_salto as TipoSalto | null,
      ocasioes: p.ocasioes,
      criado_em: new Date(agora - i * 86_400_000).toISOString(),
      imagens,
      cores: p.cores.map((c, ci) => ({
        id: `${p.slug}-cor${ci}`,
        nome: c.nome,
        cor_hex: c.hex,
        imagem_id: imagens[ci].id,
        ordem: ci,
        tamanhos: c.tamanhos,
      })),
    };
  });
  const unidades: Unidade[] = [
    { id: "u1", nome: "ELITE I", whatsapp: "5516992791396", telefone: null, endereco: null, link_mapa: null },
    { id: "u2", nome: "ELITE II", whatsapp: "5516992277331", telefone: null, endereco: null, link_mapa: null },
  ];
  return { produtos, categorias, unidades };
}

export const getProdutos = cache(async (): Promise<Produto[]> => {
  if (modoDemo) return catalogoDemo().produtos;
  const { data, error } = await supabasePublico()
    .from("produtos")
    .select(SELECT_PRODUTO)
    .eq("ativo", true)
    .order("criado_em", { ascending: false });
  if (error) throw new Error(`Erro ao carregar produtos: ${error.message}`);
  return (data as unknown as LinhaProduto[]).map(montarProduto);
});

export const getCategorias = cache(async (): Promise<Categoria[]> => {
  if (modoDemo) return catalogoDemo().categorias;
  const { data, error } = await supabasePublico()
    .from("categorias")
    .select("id, nome, slug, ordem")
    .eq("ativo", true)
    .order("ordem");
  if (error) throw new Error(`Erro ao carregar categorias: ${error.message}`);
  return data;
});

export const getUnidades = cache(async (): Promise<Unidade[]> => {
  if (modoDemo) return catalogoDemo().unidades;
  const { data, error } = await supabasePublico()
    .from("unidades")
    .select("id, nome, whatsapp, telefone, endereco, link_mapa")
    .eq("ativo", true)
    .order("ordem");
  if (error) throw new Error(`Erro ao carregar unidades: ${error.message}`);
  return data;
});

export async function getProduto(slug: string): Promise<Produto | null> {
  const produtos = await getProdutos();
  return produtos.find((p) => p.slug === slug) ?? null;
}

/** Cores e tamanhos que existem no catálogo, para montar os filtros. */
export async function getOpcoesFiltro() {
  const produtos = await getProdutos();
  const cores = new Map<string, string | null>();
  const tamanhos = new Set<string>();
  for (const p of produtos)
    for (const c of p.cores) {
      if (!cores.has(c.nome)) cores.set(c.nome, c.cor_hex);
      c.tamanhos.forEach((t) => tamanhos.add(t));
    }
  return {
    cores: [...cores].map(([nome, hex]) => ({ nome, hex })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
    tamanhos: ordenarTamanhos([...tamanhos]),
  };
}

export function filtrarProdutos(produtos: Produto[], f: Filtros): Produto[] {
  const termos = f.q ? normalizar(f.q).split(/\s+/).filter(Boolean) : [];
  const cor = f.cor ? normalizar(f.cor) : null;
  return produtos.filter((p) => {
    if (f.genero && p.genero !== f.genero && !(p.genero === "unissex" && f.genero !== "unissex")) return false;
    if (f.categoria && p.categoria?.slug !== f.categoria) return false;
    const coresOk = p.cores.filter((c) => !cor || normalizar(c.nome) === cor);
    if (cor && coresOk.length === 0) return false;
    if (f.tamanho && !coresOk.some((c) => c.tamanhos.includes(f.tamanho!))) return false;
    if (termos.length) {
      const texto = normalizar(
        [p.nome, p.descricao, p.categoria?.nome, p.genero, ...p.cores.map((c) => c.nome)].filter(Boolean).join(" "),
      );
      if (!termos.every((t) => texto.includes(t))) return false;
    }
    return true;
  });
}
