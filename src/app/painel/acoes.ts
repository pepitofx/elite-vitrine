"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { exigirLogin, supabaseSessao } from "@/lib/supabase-auth";
import { apenasDigitos, normalizar } from "@/lib/format";
import { SECOES_HOME, TAMANHOS } from "@/lib/types";

// Todas as ações usam a sessão de quem está logado: as regras do banco (RLS)
// só deixam a equipe autenticada alterar dados.

type Resultado = { ok: true; id?: string } | { ok: false; erro: string };

export async function sair() {
  const db = await supabaseSessao();
  await db.auth.signOut();
  redirect("/painel/login");
}

// ---------------------------------------------------------------- atendimento

const STATUS = ["pendente", "em_atendimento", "concluido"] as const;

export async function mudarStatus(id: string, status: string): Promise<Resultado> {
  if (!STATUS.includes(status as (typeof STATUS)[number])) return { ok: false, erro: "Status inválido." };
  const { db } = await exigirLogin();
  const { error } = await db.from("solicitacoes").update({ status }).eq("id", id);
  if (error) return { ok: false, erro: "Não foi possível mudar o status." };
  refresh();
  return { ok: true };
}

export async function excluirSolicitacao(id: string): Promise<Resultado> {
  const { db } = await exigirLogin();
  const { error } = await db.from("solicitacoes").delete().eq("id", id);
  if (error) return { ok: false, erro: "Não foi possível excluir." };
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------- produtos

export interface ProdutoForm {
  id: string;
  novo: boolean;
  nome: string;
  descricao: string;
  preco_centavos: number;
  preco_antigo_centavos: number | null;
  genero: string;
  categoria_id: string | null;
  marca_id: string | null;
  lancamento: boolean;
  destaque: boolean;
  ativo: boolean;
  tipo_salto: string | null;
  ocasioes: string[];
  /** Na ordem da tela: a primeira é a cor principal. */
  cores: { id: string; nome: string; cor_hex: string | null; tamanhos: string[]; imagens: { id: string; caminho: string }[] }[];
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validar(p: ProdutoForm): string | null {
  if (!UUID.test(p.id)) return "Produto inválido.";
  if (p.nome.trim().length < 2) return "Digite o nome do produto.";
  if (!Number.isInteger(p.preco_centavos) || p.preco_centavos <= 0) return "Digite o preço.";
  if (p.preco_antigo_centavos !== null && p.preco_antigo_centavos <= p.preco_centavos)
    return "O preço antigo (\"de\") precisa ser maior que o preço atual.";
  if (!["feminino", "masculino", "unissex"].includes(p.genero)) return "Escolha o gênero.";
  if (p.cores.length === 0) return "Adicione pelo menos uma cor.";
  const nomes = new Set<string>();
  for (const c of p.cores) {
    if (!UUID.test(c.id)) return "Cor inválida.";
    if (!c.nome.trim()) return "Toda cor precisa de um nome.";
    if (c.imagens.length > 5) return `No máximo 5 fotos na cor "${c.nome}".`;
    if (c.imagens.some((i) => !UUID.test(i.id) || (!i.caminho.startsWith(`${p.id}/`) && !i.caminho.startsWith("/"))))
      return "Foto inválida.";
    if (nomes.has(normalizar(c.nome))) return `A cor "${c.nome}" está repetida.`;
    nomes.add(normalizar(c.nome));
    if (c.tamanhos.length === 0) return `Marque pelo menos um tamanho na cor "${c.nome}".`;
    if (c.tamanhos.some((t) => !TAMANHOS.includes(t))) return "Tamanho inválido.";
  }
  return null;
}

function criarSlug(nome: string) {
  return normalizar(nome).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "produto";
}

export async function salvarProduto(p: ProdutoForm): Promise<Resultado> {
  const erro = validar(p);
  if (erro) return { ok: false, erro };
  const { db } = await exigirLogin();

  const dados = {
    nome: p.nome.trim(),
    descricao: p.descricao.trim() || null,
    preco_centavos: p.preco_centavos,
    preco_antigo_centavos: p.preco_antigo_centavos,
    genero: p.genero,
    categoria_id: p.categoria_id || null,
    marca_id: p.marca_id || null,
    lancamento: p.lancamento,
    destaque: p.destaque,
    ativo: p.ativo,
    tipo_salto: p.tipo_salto || null,
    ocasioes: p.ocasioes,
  };

  if (p.novo) {
    // Link do produto a partir do nome; se já existir, acrescenta -2, -3...
    const base = criarSlug(p.nome);
    const { data: iguais } = await db.from("produtos").select("slug").like("slug", `${base}%`);
    const usados = new Set((iguais ?? []).map((r) => r.slug));
    let slug = base;
    for (let n = 2; usados.has(slug); n++) slug = `${base}-${n}`;
    const { error } = await db.from("produtos").insert({ id: p.id, slug, ...dados });
    if (error) return { ok: false, erro: "Não foi possível criar o produto." };
  } else {
    const { error } = await db.from("produtos").update(dados).eq("id", p.id);
    if (error) return { ok: false, erro: "Não foi possível salvar o produto." };
  }

  // Fotos que saíram da tela: apaga do banco e o arquivo
  const fotos = p.cores.flatMap((c) => c.imagens.map((img, ordem) => ({ ...img, ordem, cor_id: c.id })));
  const { data: atuais } = await db.from("produto_imagens").select("id, caminho").eq("produto_id", p.id);
  const manter = new Set(fotos.map((i) => i.id));
  const removidas = (atuais ?? []).filter((i) => !manter.has(i.id));
  if (removidas.length) {
    await db.from("produto_imagens").delete().in("id", removidas.map((i) => i.id));
    const arquivos = removidas.map((i) => i.caminho).filter((c) => !c.startsWith("/"));
    if (arquivos.length) await db.storage.from("produtos").remove(arquivos);
  }

  // Cores: mantém o mesmo id (as fotos ficam ligadas a ele), apaga as removidas e cria as novas
  const { data: coresAtuais } = await db.from("produto_cores").select("id").eq("produto_id", p.id);
  const idsAtuais = new Set((coresAtuais ?? []).map((c) => c.id));
  const idsNovos = new Set(p.cores.map((c) => c.id));
  const corRemovida = [...idsAtuais].filter((id) => !idsNovos.has(id));
  if (corRemovida.length) await db.from("produto_cores").delete().in("id", corRemovida);
  for (const [ordem, c] of p.cores.entries()) {
    const dadosCor = { nome: c.nome.trim(), cor_hex: c.cor_hex, ordem };
    const r = idsAtuais.has(c.id)
      ? await db.from("produto_cores").update(dadosCor).eq("id", c.id)
      : await db.from("produto_cores").insert({ id: c.id, produto_id: p.id, ...dadosCor });
    if (r.error) return { ok: false, erro: "Não foi possível salvar as cores." };
  }

  // Tamanhos: recria (os pedidos já guardam uma cópia do tamanho)
  await db.from("cor_tamanhos").delete().in("cor_id", [...idsNovos]);
  const tamanhos = p.cores.flatMap((c) => c.tamanhos.map((tamanho) => ({ cor_id: c.id, tamanho })));
  const { error: erroTam } = await db.from("cor_tamanhos").insert(tamanhos);
  if (erroTam) return { ok: false, erro: "Não foi possível salvar os tamanhos." };

  // Fotos: atualiza ordem das existentes e grava as novas, cada uma na sua cor
  const existentes = new Set((atuais ?? []).map((i) => i.id));
  for (const f of fotos) {
    const r = existentes.has(f.id)
      ? await db.from("produto_imagens").update({ ordem: f.ordem, cor_id: f.cor_id }).eq("id", f.id)
      : await db.from("produto_imagens").insert({ id: f.id, produto_id: p.id, caminho: f.caminho, ordem: f.ordem, cor_id: f.cor_id });
    if (r.error) return { ok: false, erro: "Não foi possível salvar as fotos." };
  }

  return { ok: true, id: p.id };
}

export async function alternarAtivo(id: string, ativo: boolean): Promise<Resultado> {
  const { db } = await exigirLogin();
  const { error } = await db.from("produtos").update({ ativo }).eq("id", id);
  if (error) return { ok: false, erro: "Não foi possível alterar." };
  refresh();
  return { ok: true };
}

export async function excluirProduto(id: string): Promise<Resultado> {
  const { db } = await exigirLogin();
  const { data: imgs } = await db.from("produto_imagens").select("caminho").eq("produto_id", id);
  const { error } = await db.from("produtos").delete().eq("id", id);
  if (error) return { ok: false, erro: "Não foi possível excluir o produto." };
  const arquivos = (imgs ?? []).map((i) => i.caminho).filter((c) => !c.startsWith("/"));
  if (arquivos.length) await db.storage.from("produtos").remove(arquivos);
  return { ok: true };
}

// ---------------------------------------------------------------- configurações

export async function salvarUnidade(id: string, form: FormData): Promise<Resultado> {
  const { db } = await exigirLogin();
  let whatsapp = apenasDigitos(String(form.get("whatsapp") ?? ""));
  if (whatsapp && whatsapp.length <= 11) whatsapp = `55${whatsapp}`;
  if (whatsapp && (whatsapp.length < 12 || whatsapp.length > 13))
    return { ok: false, erro: "WhatsApp inválido: use DDD + número." };
  const texto = (k: string) => String(form.get(k) ?? "").trim() || null;
  const mapa = texto("link_mapa");
  if (mapa && !/^https:\/\//.test(mapa)) return { ok: false, erro: "O link do mapa deve começar com https://" };
  const { error } = await db
    .from("unidades")
    .update({ whatsapp: whatsapp || null, telefone: texto("telefone"), endereco: texto("endereco"), link_mapa: mapa })
    .eq("id", id);
  if (error) return { ok: false, erro: "Não foi possível salvar." };
  refresh();
  return { ok: true };
}

export async function salvarCategoria(id: string | null, nome: string, ativo: boolean): Promise<Resultado> {
  const { db } = await exigirLogin();
  const limpo = nome.trim();
  if (limpo.length < 2) return { ok: false, erro: "Digite o nome da categoria." };
  if (id) {
    const { error } = await db.from("categorias").update({ nome: limpo, ativo }).eq("id", id);
    if (error) return { ok: false, erro: "Não foi possível salvar." };
  } else {
    const { data: ultima } = await db.from("categorias").select("ordem").order("ordem", { ascending: false }).limit(1);
    const { error } = await db
      .from("categorias")
      .insert({ nome: limpo, slug: criarSlug(limpo), ordem: (ultima?.[0]?.ordem ?? 0) + 1 });
    if (error) return { ok: false, erro: error.code === "23505" ? "Essa categoria já existe." : "Não foi possível criar." };
  }
  refresh();
  return { ok: true };
}

export async function moverCategoria(id: string, direcao: -1 | 1): Promise<Resultado> {
  const { db } = await exigirLogin();
  const { data } = await db.from("categorias").select("id, ordem").order("ordem");
  const lista = data ?? [];
  const i = lista.findIndex((c) => c.id === id);
  const j = i + direcao;
  if (i < 0 || j < 0 || j >= lista.length) return { ok: true };
  [lista[i], lista[j]] = [lista[j], lista[i]];
  for (const [ordem, c] of lista.entries()) await db.from("categorias").update({ ordem: ordem + 1 }).eq("id", c.id);
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------- aparência da vitrine

const PRECISA_SQL = "Rode antes o arquivo supabase/migration_aparencia.sql no Supabase (SQL Editor).";

export async function salvarPublicoCategoria(id: string, publico: string): Promise<Resultado> {
  if (!["feminino", "masculino", "ambos"].includes(publico)) return { ok: false, erro: "Opção inválida." };
  const { db } = await exigirLogin();
  const { error } = await db.from("categorias").update({ publico }).eq("id", id);
  if (error) return { ok: false, erro: error.message.includes("publico") ? PRECISA_SQL : "Não foi possível salvar." };
  refresh();
  return { ok: true };
}

export async function salvarSecoes(secoes: { id: string; visivel: boolean }[]): Promise<Resultado> {
  const validas = new Set(SECOES_HOME.map((s) => s.id as string));
  const limpas = secoes.filter((s) => validas.has(s.id)).map((s) => ({ id: s.id, visivel: !!s.visivel }));
  if (limpas.length !== validas.size || new Set(limpas.map((s) => s.id)).size !== validas.size)
    return { ok: false, erro: "Lista de seções inválida." };
  const { db } = await exigirLogin();
  const { error } = await db
    .from("vitrine_config")
    .upsert({ id: 1, secoes: limpas, atualizado_em: new Date().toISOString() });
  if (error) return { ok: false, erro: PRECISA_SQL };
  refresh();
  return { ok: true };
}

/** Grava o banner novo (já enviado ao Storage) ou volta ao padrão (caminho = null). Apaga o anterior. */
export async function salvarBanner(banner: { caminho: string; largura: number; altura: number } | null): Promise<Resultado> {
  if (banner && (!/^vitrine\/banner-[\w-]+\.(webp|jpg)$/.test(banner.caminho) || banner.largura < 300 || banner.altura < 200))
    return { ok: false, erro: "Banner inválido." };
  const { db } = await exigirLogin();
  const { data: atual, error: erroLeitura } = await db.from("vitrine_config").select("banner_caminho").eq("id", 1).maybeSingle();
  if (erroLeitura) return { ok: false, erro: PRECISA_SQL };
  const { error } = await db.from("vitrine_config").upsert({
    id: 1,
    banner_caminho: banner?.caminho ?? null,
    banner_largura: banner?.largura ?? null,
    banner_altura: banner?.altura ?? null,
    atualizado_em: new Date().toISOString(),
  });
  if (error) return { ok: false, erro: "Não foi possível salvar o banner." };
  if (atual?.banner_caminho && atual.banner_caminho !== banner?.caminho)
    await db.storage.from("produtos").remove([atual.banner_caminho]);
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------- marcas

const SQL_MARCAS = "Rode antes o arquivo supabase/migration_marcas.sql no Supabase (SQL Editor).";

export async function salvarMarca(id: string | null, nome: string, ativo = true): Promise<Resultado> {
  const limpo = nome.trim().replace(/\s+/g, " ");
  if (limpo.length < 2) return { ok: false, erro: "Digite o nome da marca." };
  if (limpo.length > 60) return { ok: false, erro: "Nome muito longo." };
  const { db } = await exigirLogin();
  const dados = { nome: limpo, slug: criarSlug(limpo), ativo };
  const { error } = id ? await db.from("marcas").update(dados).eq("id", id) : await db.from("marcas").insert(dados);
  if (error) {
    if (error.code === "23505") return { ok: false, erro: "Essa marca já está cadastrada." };
    if (error.code === "42P01" || error.message.includes("marcas")) return { ok: false, erro: SQL_MARCAS };
    return { ok: false, erro: "Não foi possível salvar a marca." };
  }
  refresh();
  return { ok: true };
}

/** Exclui a marca. Os produtos dela continuam cadastrados, só ficam sem marca (o banco faz isso sozinho). */
export async function excluirMarca(id: string): Promise<Resultado> {
  const { db } = await exigirLogin();
  const { error } = await db.from("marcas").delete().eq("id", id);
  if (error) return { ok: false, erro: "Não foi possível excluir a marca." };
  refresh();
  return { ok: true };
}
