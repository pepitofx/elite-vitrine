import "server-only";
import { filtrarProdutos } from "./catalogo";
import { normalizar } from "./format";
import type { Produto, TipoSalto } from "./types";

// ---------------------------------------------------------------------
// Elite Ajuda sem IA: perguntas por botões usando o catálogo real.
// Usado quando a chave da Anthropic não está configurada ou a IA falha.
// ---------------------------------------------------------------------

export const INICIO_AJUDA = "Quero ajuda com minha escolha";

const SALTOS: Record<TipoSalto, string> = { alto: "Salto alto", medio: "Salto médio", baixo: "Salto baixo", sem_salto: "Sem salto" };
const TANTO_FAZ = ["tanto faz", "ver todos", "nao importa", "qualquer"];

type Resposta = { mensagem: string; opcoes: string[]; produtos: Produto[] };

const ehBolsa = (p: Produto) => !!p.categoria && normalizar(p.categoria.slug).includes("bolsa");

export function respostaGuiada(respostasCliente: string[], produtos: Produto[]): Resposta {
  // Considera só o que veio depois do último "Quero ajuda com minha escolha"
  const ultimoInicio = respostasCliente.map(normalizar).lastIndexOf(normalizar(INICIO_AJUDA));
  const respostas = respostasCliente.slice(ultimoInicio + 1);

  let genero: "feminino" | "masculino" | "bolsas" | null = null;
  let categoria: string | null = null; // slug, ou "*" para todas
  let salto: TipoSalto | "*" | null = null;
  let busca: string | null = null;

  const doGenero = (p: Produto) =>
    genero === "bolsas" ? ehBolsa(p) : !ehBolsa(p) && (p.genero === genero || p.genero === "unissex");

  for (const r of respostas) {
    const n = normalizar(r);
    if (!genero) {
      if (n.includes("femin")) genero = "feminino";
      else if (n.includes("mascul")) genero = "masculino";
      else if (n.includes("bolsa")) {
        genero = "bolsas";
        categoria = "*";
      } else busca = r;
    } else if (!categoria) {
      const cat = produtos.find((p) => doGenero(p) && p.categoria && normalizar(p.categoria.nome) === n)?.categoria;
      if (cat) categoria = cat.slug;
      else if (TANTO_FAZ.some((t) => n.includes(t))) categoria = "*";
      else busca = r;
    } else if (!salto) {
      const achado = (Object.entries(SALTOS) as [TipoSalto, string][]).find(([, rotulo]) => normalizar(rotulo) === n);
      if (achado) salto = achado[0];
      else if (TANTO_FAZ.some((t) => n.includes(t))) salto = "*";
      else busca = r;
    } else busca = r;
  }

  // Texto livre: busca no catálogo (sem acento, por palavras)
  if (busca) {
    const achados = filtrarProdutos(produtos, { q: busca }).slice(0, 4);
    return achados.length
      ? { mensagem: "Encontrei estas opções no nosso catálogo:", opcoes: ["Recomeçar", "Fale com a Elite"], produtos: achados }
      : {
          mensagem: `Não encontrei nada para "${busca}". Que tal escolher pelos botões?`,
          opcoes: ["Feminino", "Masculino", "Bolsas"],
          produtos: [],
        };
  }

  if (!genero) return { mensagem: "Ótimo! O que você procura?", opcoes: ["Feminino", "Masculino", "Bolsas"], produtos: [] };

  let candidatos = produtos.filter(doGenero);

  if (!categoria) {
    const nomes = [...new Map(candidatos.filter((p) => p.categoria).map((p) => [p.categoria!.slug, p.categoria!])).values()]
      .sort((a, b) => a.ordem - b.ordem)
      .map((c) => c.nome);
    return { mensagem: "Que tipo de calçado você procura?", opcoes: [...nomes.slice(0, 6), "Ver todos"], produtos: [] };
  }
  if (categoria !== "*") candidatos = candidatos.filter((p) => p.categoria?.slug === categoria);

  const saltos = [...new Set(candidatos.map((p) => p.tipo_salto).filter((s): s is TipoSalto => !!s))];
  if (!salto && genero === "feminino" && saltos.length >= 2)
    return { mensagem: "Que tipo de salto você prefere?", opcoes: [...saltos.map((s) => SALTOS[s]), "Tanto faz"], produtos: [] };
  if (salto && salto !== "*") candidatos = candidatos.filter((p) => p.tipo_salto === salto);

  return candidatos.length
    ? {
        mensagem: "Separei estas opções para você. Toque em um produto para ver as fotos e verificar a disponibilidade.",
        opcoes: ["Recomeçar", "Fale com a Elite"],
        produtos: candidatos.slice(0, 4),
      }
    : {
        mensagem: "No momento não temos opções com essa combinação. Fale com a loja que a equipe te ajuda!",
        opcoes: ["Fale com a Elite", "Recomeçar"],
        produtos: [],
      };
}
