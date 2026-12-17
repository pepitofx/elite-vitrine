import "server-only";
import { exigirLogin } from "./supabase-auth";
import { SELECT_PRODUTO, VITRINE_PADRAO, montarProduto, normalizarSecoes, type LinhaProduto } from "./catalogo";
import type { Categoria, Marca, Produto, VitrineConfig } from "./types";

/** Todos os produtos, inclusive os inativos (só a equipe logada enxerga). */
export async function produtosPainel(): Promise<Produto[]> {
  const { db } = await exigirLogin();
  const { data, error } = await db.from("produtos").select(SELECT_PRODUTO).order("criado_em", { ascending: false });
  if (error) throw new Error(error.message);
  return (data as unknown as LinhaProduto[]).map(montarProduto);
}

export async function produtoPainel(id: string): Promise<Produto | null> {
  const { db } = await exigirLogin();
  const { data } = await db.from("produtos").select(SELECT_PRODUTO).eq("id", id).maybeSingle();
  return data ? montarProduto(data as unknown as LinhaProduto) : null;
}

export async function categoriasPainel(): Promise<(Categoria & { ativo: boolean })[]> {
  const { db } = await exigirLogin();
  const consulta = (campos: string) => db.from("categorias").select(campos).order("ordem");
  const completa = await consulta("id, nome, slug, ordem, ativo, publico");
  // antes da migration_aparencia.sql a coluna "publico" não existe
  const data = completa.error ? (await consulta("id, nome, slug, ordem, ativo")).data : completa.data;
  return (data ?? []) as unknown as (Categoria & { ativo: boolean })[];
}

/** Todas as marcas (ativas e desativadas), em ordem alfabética. null = tabela ainda não criada. */
export async function marcasPainel(): Promise<(Marca & { ativo: boolean; produtos: number })[] | null> {
  const { db } = await exigirLogin();
  const [{ data, error }, { data: usos }] = await Promise.all([
    db.from("marcas").select("id, nome, slug, ativo").order("nome"),
    db.from("produtos").select("marca_id"),
  ]);
  if (error) return null;
  const conta = new Map<string, number>();
  for (const u of (usos ?? []) as { marca_id: string | null }[]) if (u.marca_id) conta.set(u.marca_id, (conta.get(u.marca_id) ?? 0) + 1);
  return data.map((m) => ({ ...m, produtos: conta.get(m.id) ?? 0 }));
}

/** Configuração da vitrine para o painel (null = tabela ainda não criada). */
export async function vitrinePainel(): Promise<VitrineConfig | null> {
  const { db } = await exigirLogin();
  const { data, error } = await db
    .from("vitrine_config")
    .select("secoes, banner_caminho, banner_largura, banner_altura")
    .eq("id", 1)
    .maybeSingle();
  if (error) return null;
  return { ...(data ?? VITRINE_PADRAO), secoes: normalizarSecoes(data?.secoes) } as VitrineConfig;
}
