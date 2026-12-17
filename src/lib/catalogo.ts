import "server-only";
import { cache } from "react";
import dadosDemo from "./demo-dados.json";
import { modoDemo, supabasePublico } from "./supabase";
import { normalizar, ordenarTamanhos } from "./format";
import { SECOES_HOME, type Categoria, type Cor, type Filtros, type Genero, type Imagem, type Marca, type Produto, type TipoSalto, type Unidade, type VitrineConfig } from "./types";

// ---------------------------------------------------------------------
// Leitura do catálogo. A loja tem algumas centenas de produtos no máximo,
// então buscamos o catálogo ativo inteiro e filtramos no servidor: fica
// simples, rápido e permite busca sem acento ("sandalia" acha "Sandália").
// ---------------------------------------------------------------------

export const SELECT_PRODUTO = `
  id, nome, slug, descricao, preco_centavos, preco_antigo_centavos, genero,
  lancamento, destaque, ativo, tipo_salto, ocasioes, criado_em,
  categoria:categorias ( id, nome, slug, ordem ),
  marca:marcas ( id, nome, slug ),
  imagens:produto_imagens ( id, caminho, ordem, cor_id ),
  cores:produto_cores ( id, nome, cor_hex, ordem, tamanhos:cor_tamanhos ( tamanho ) )
`;

export type LinhaProduto = Omit<Produto, "cores" | "categoria" | "imagens" | "marca"> & {
  categoria: Categoria | Categoria[] | null;
  marca?: Marca | Marca[] | null;
  imagens: (Imagem & { cor_id: string | null })[];
  cores: (Omit<Cor, "tamanhos" | "imagens"> & { tamanhos: { tamanho: string }[] })[];
};

const porOrdem = <T extends { ordem: number }>(a: T, b: T) => a.ordem - b.ordem;

export function montarProduto(l: LinhaProduto): Produto {
  const categoria = Array.isArray(l.categoria) ? (l.categoria[0] ?? null) : l.categoria;
  const semCor = ({ id, caminho, ordem }: Imagem): Imagem => ({ id, caminho, ordem });
  const cores: Cor[] = [...l.cores].sort(porOrdem).map((c) => ({
    ...c,
    tamanhos: ordenarTamanhos(c.tamanhos.map((t) => t.tamanho)),
    imagens: l.imagens.filter((i) => i.cor_id === c.id).sort(porOrdem).map(semCor),
  }));
  // Fotos "do produto" = as da cor principal; se ela não tiver, a primeira cor que tiver; senão, todas.
  const imagens = cores.find((c) => c.imagens.length)?.imagens ?? [...l.imagens].sort(porOrdem).map(semCor);
  const marca = (Array.isArray(l.marca) ? l.marca[0] : l.marca) ?? null;
  return { ...l, categoria, marca, cores, imagens };
}

function catalogoDemo(): { produtos: Produto[]; categorias: Categoria[]; unidades: Unidade[] } {
  const categorias: Categoria[] = dadosDemo.categorias.map((c) => ({ id: `cat-${c.slug}`, ...c }));
  const agora = Date.now();
  const produtos: Produto[] = dadosDemo.produtos.map((p, i) => {
    const fotosDaCor = (ci: number): Imagem[] => [
      { id: `${p.slug}-img${ci}`, caminho: `/demo/${p.slug}-${ci + 1}.svg`, ordem: 0 },
      ...(ci === 0 ? [{ id: `${p.slug}-detalhe`, caminho: `/demo/${p.slug}-detalhe.svg`, ordem: 1 }] : []),
    ];
    return {
      id: `demo-${p.slug}`,
      nome: p.nome,
      slug: p.slug,
      descricao: p.descricao,
      preco_centavos: p.preco,
      preco_antigo_centavos: p.preco_antigo,
      marca: null,
      genero: p.genero as Genero,
      categoria: categorias.find((c) => c.slug === p.categoria) ?? null,
      lancamento: p.lancamento,
      destaque: p.destaque,
      ativo: true,
      tipo_salto: p.tipo_salto as TipoSalto | null,
      ocasioes: p.ocasioes,
      criado_em: new Date(agora - i * 86_400_000).toISOString(),
      imagens: fotosDaCor(0),
      cores: p.cores.map((c, ci) => ({
        id: `${p.slug}-cor${ci}`,
        nome: c.nome,
        cor_hex: c.hex,
        imagens: fotosDaCor(ci),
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
  const consulta = (campos: string) =>
    supabasePublico().from("categorias").select(campos).eq("ativo", true).order("ordem");
  let { data, error } = await consulta("id, nome, slug, ordem, publico");
  // Antes de rodar migration_aparencia.sql a coluna "publico" ainda não existe
  if (error) ({ data, error } = await consulta("id, nome, slug, ordem"));
  if (error) throw new Error(`Erro ao carregar categorias: ${error.message}`);
  return (data ?? []) as unknown as Categoria[];
});

/** Marcas ativas (só as ativas são visíveis ao visitante pelas regras do banco). */
export const getMarcas = cache(async (): Promise<Marca[]> => {
  if (modoDemo) return [];
  const { data, error } = await supabasePublico().from("marcas").select("id, nome, slug").eq("ativo", true).order("nome");
  if (error) return []; // tabela ainda não criada
  return data;
});

export const VITRINE_PADRAO: VitrineConfig = {
  secoes: SECOES_HOME.map((s) => ({ id: s.id, visivel: true })),
  banner_caminho: null,
  banner_largura: null,
  banner_altura: null,
};

/** Normaliza a lista de seções: ignora desconhecidas e acrescenta as que faltarem. */
export function normalizarSecoes(secoes: unknown): VitrineConfig["secoes"] {
  const validas = new Set(SECOES_HOME.map((s) => s.id));
  const lista = (Array.isArray(secoes) ? secoes : [])
    .filter((s) => validas.has(s?.id))
    .map((s) => ({ id: s.id, visivel: s.visivel !== false }));
  for (const s of SECOES_HOME) if (!lista.some((x) => x.id === s.id)) lista.push({ id: s.id, visivel: true });
  return lista;
}

/** Ordem das seções e banner da página inicial (painel > Aparência). */
export const getVitrineConfig = cache(async (): Promise<VitrineConfig> => {
  if (modoDemo) return VITRINE_PADRAO;
  const { data, error } = await supabasePublico()
    .from("vitrine_config")
    .select("secoes, banner_caminho, banner_largura, banner_altura")
    .eq("id", 1)
    .maybeSingle();
  if (error || !data) return VITRINE_PADRAO; // tabela ainda não criada: usa o padrão
  return { ...data, secoes: normalizarSecoes(data.secoes) } as VitrineConfig;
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
  // Marcas que têm produto ativo (para o filtro)
  const marcas = new Map<string, Marca>();
  for (const p of produtos) if (p.marca) marcas.set(p.marca.slug, p.marca);
  return {
    marcas: [...marcas.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")),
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
    if (f.marca && p.marca?.slug !== f.marca) return false;
    const coresOk = p.cores.filter((c) => !cor || normalizar(c.nome) === cor);
    if (cor && coresOk.length === 0) return false;
    if (f.tamanho && !coresOk.some((c) => c.tamanhos.includes(f.tamanho!))) return false;
    if (termos.length) {
      const texto = normalizar(
        [p.nome, p.descricao, p.categoria?.nome, p.marca?.nome, p.genero, ...p.cores.map((c) => c.nome)].filter(Boolean).join(" "),
      );
      if (!termos.every((t) => texto.includes(t))) return false;
    }
    return true;
  });
}
