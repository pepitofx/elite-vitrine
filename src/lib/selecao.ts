import { normalizar } from "./format";
import type { Produto, TipoSalto } from "./types";

// ---------------------------------------------------------------------
// Seleção personalizada da Elite Ajuda: busca em camadas no catálogo real
// e o link /selecao que mostra o resultado em tela cheia.
// ---------------------------------------------------------------------

export interface Criterios {
  genero: "feminino" | "masculino" | "qualquer";
  tipo: "calcado" | "bolsa" | "qualquer";
  categorias: string[]; // nomes de categoria (ex.: "Sandálias")
  saltos: TipoSalto[];
  ocasioes: string[]; // dia_a_dia, trabalho, festa, esporte
  cores: string[];
  marcas: string[]; // nomes de marca (ex.: "Modare")
  tamanho: string; // "" = qualquer
  termos: string; // palavras livres (ex.: "anabela", "couro")
  so_promocao: boolean;
}

export const MAX_SELECAO = 12;
const MIN_EXATOS = 4;

const SALTO_ROTULO: Record<TipoSalto, string> = { alto: "Salto alto", medio: "Salto médio", baixo: "Salto baixo", sem_salto: "Sem salto" };
const OCASIAO_ROTULO: Record<string, string> = { dia_a_dia: "Dia a dia", trabalho: "Trabalho", festa: "Festa", esporte: "Esporte" };
const ORDEM_SALTO: TipoSalto[] = ["sem_salto", "baixo", "medio", "alto"];

export const ehBolsa = (p: Produto) => !!p.categoria && normalizar(p.categoria.slug).includes("bolsa");

/** Filtros principais: nunca são relaxados (gênero, calçado/bolsa e categoria). */
function atendePrincipal(p: Produto, c: Criterios) {
  if (c.tipo === "bolsa" && !ehBolsa(p)) return false;
  if (c.tipo === "calcado" && ehBolsa(p)) return false;
  if (c.genero !== "qualquer" && !ehBolsa(p) && p.genero !== c.genero && p.genero !== "unissex") return false;
  if (c.categorias.length) {
    const nomes = c.categorias.map(normalizar);
    if (!p.categoria || !nomes.includes(normalizar(p.categoria.nome))) return false;
  }
  return true;
}

/** Pontua os critérios secundários. "exato" = atende todos os que o cliente pediu. */
function pontuar(p: Produto, c: Criterios) {
  let pontos = 0;
  let maximo = 0;
  const pesar = (peso: number, nota: number) => {
    maximo += peso;
    pontos += peso * nota;
  };

  if (c.saltos.length) {
    if (!p.tipo_salto) pesar(3, 0);
    else if (c.saltos.includes(p.tipo_salto)) pesar(3, 1);
    else {
      // Salto vizinho (médio ↔ baixo/alto) vale meio ponto
      const i = ORDEM_SALTO.indexOf(p.tipo_salto);
      const perto = c.saltos.some((s) => Math.abs(ORDEM_SALTO.indexOf(s) - i) === 1);
      pesar(3, perto ? 0.5 : 0);
    }
  }
  const marcasPedidas = (c.marcas ?? []).map(normalizar).filter(Boolean);
  if (marcasPedidas.length) pesar(4, p.marca && marcasPedidas.includes(normalizar(p.marca.nome)) ? 1 : 0);
  const coresPedidas = c.cores.map(normalizar).filter(Boolean);
  const coresOk = coresPedidas.length
    ? p.cores.filter((cor) => coresPedidas.some((pedida) => normalizar(cor.nome).includes(pedida)))
    : p.cores;
  if (coresPedidas.length) pesar(2, coresOk.length ? 1 : 0);
  if (c.tamanho) {
    const tem = (lista: typeof p.cores) => lista.some((cor) => cor.tamanhos.includes(c.tamanho) || cor.tamanhos.includes("Único"));
    pesar(2, tem(coresOk) ? 1 : tem(p.cores) ? 0.5 : 0);
  }
  if (c.ocasioes.length) pesar(1, p.ocasioes.some((o) => c.ocasioes.includes(o)) ? 1 : 0);
  const termos = normalizar(c.termos).split(/\s+/).filter((t) => t.length > 2);
  if (termos.length) {
    const texto = normalizar([p.nome, p.descricao, p.marca?.nome, ...p.cores.map((x) => x.nome)].filter(Boolean).join(" "));
    pesar(2, termos.filter((t) => texto.includes(t)).length / termos.length);
  }
  if (c.so_promocao) pesar(1, p.preco_antigo_centavos && p.preco_antigo_centavos > p.preco_centavos ? 1 : 0);

  return { pontos, exato: pontos === maximo };
}

/**
 * Camada 1: tudo o que o cliente pediu. Se vierem menos de 4, camada 2: mantém gênero
 * e categoria e relaxa salto, cor, tamanho, ocasião e palavras, ordenando pelos mais parecidos.
 */
export function buscarSelecao(produtos: Produto[], c: Criterios) {
  const base = produtos.filter((p) => atendePrincipal(p, c));
  const comNota = base
    .map((p) => ({ p, ...pontuar(p, c) }))
    // Desempate: promoção e lançamento primeiro, depois os mais novos
    .sort(
      (a, b) =>
        b.pontos - a.pontos ||
        Number(b.p.destaque) - Number(a.p.destaque) ||
        Number(b.p.lancamento) - Number(a.p.lancamento) ||
        b.p.criado_em.localeCompare(a.p.criado_em),
    );
  const exatos = comNota.filter((x) => x.exato).map((x) => x.p);
  const parecidos = exatos.length >= MIN_EXATOS ? [] : comNota.filter((x) => !x.exato).map((x) => x.p);
  const lista = [...exatos, ...parecidos].slice(0, MAX_SELECAO);
  return { produtos: lista, exatos: Math.min(exatos.length, lista.length) };
}

/** Chips que resumem o que o cliente pediu. */
export function chipsDosCriterios(c: Criterios): string[] {
  const chips: string[] = [];
  if (c.tipo === "bolsa") chips.push("Bolsas");
  if (c.genero !== "qualquer" && c.tipo !== "bolsa") chips.push(c.genero === "feminino" ? "Feminino" : "Masculino");
  chips.push(...c.categorias.filter((x) => normalizar(x) !== "bolsas" || c.tipo !== "bolsa"));
  chips.push(...(c.marcas ?? []));
  chips.push(...c.saltos.map((s) => SALTO_ROTULO[s]));
  chips.push(...c.ocasioes.map((o) => OCASIAO_ROTULO[o] ?? o));
  chips.push(...c.cores.map((x) => x.charAt(0).toUpperCase() + x.slice(1)));
  if (c.tamanho) chips.push(c.tamanho === "Único" ? "Tamanho único" : `Tamanho ${c.tamanho}`);
  if (c.termos.trim()) chips.push(c.termos.trim());
  if (c.so_promocao) chips.push("Em promoção");
  return chips.slice(0, 8);
}

// ---------- Link /selecao (sem tabela no banco: tudo vai na URL) ----------

/** Identificador curto do produto na URL (8 primeiros caracteres do id). */
export const idCurto = (p: Produto) => p.id.replace(/-/g, "").slice(0, 8);

export function urlSelecao(produtos: Produto[], exatos: number, titulo: string, chips: string[]) {
  const sp = new URLSearchParams();
  sp.set("ids", produtos.map(idCurto).join(","));
  sp.set("titulo", titulo.slice(0, 90));
  if (chips.length) sp.set("filtros", chips.join("|").slice(0, 200));
  if (exatos < produtos.length) sp.set("exatos", String(exatos));
  return `/selecao?${sp.toString()}`;
}

export function lerSelecao(sp: Record<string, string | string[] | undefined>, todos: Produto[]) {
  const texto = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const ids = texto("ids").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, MAX_SELECAO);
  const produtos = ids
    .map((id) => todos.find((p) => p.id.replace(/-/g, "").startsWith(id)))
    .filter((p): p is Produto => !!p);
  const exatosUrl = Number.parseInt(texto("exatos"), 10);
  return {
    produtos,
    exatos: Number.isFinite(exatosUrl) ? Math.min(Math.max(exatosUrl, 0), produtos.length) : produtos.length,
    titulo: texto("titulo").slice(0, 90) || "Sua seleção Elite",
    chips: texto("filtros").split("|").map((s) => s.trim()).filter(Boolean).slice(0, 8),
  };
}
