import "server-only";
import { exigirLogin } from "./supabase-auth";
import { SELECT_PRODUTO, montarProduto, type LinhaProduto } from "./catalogo";
import type { Categoria, Produto } from "./types";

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
  const { data } = await db.from("categorias").select("id, nome, slug, ordem, ativo").order("ordem");
  return data ?? [];
}
