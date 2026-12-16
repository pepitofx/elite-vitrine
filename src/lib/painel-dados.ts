import "server-only";
import { exigirLogin } from "./supabase-auth";
import { SELECT_PRODUTO, VITRINE_PADRAO, montarProduto, normalizarSecoes, type LinhaProduto } from "./catalogo";
import type { Categoria, Produto, VitrineConfig } from "./types";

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
