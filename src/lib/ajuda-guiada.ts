import "server-only";
import { filtrarProdutos } from "./catalogo";
import { buscarSelecao, chipsDosCriterios, ehBolsa, MAX_SELECAO, type Criterios } from "./selecao";
import { normalizar } from "./format";
import type { Produto, TipoSalto } from "./types";

// ---------------------------------------------------------------------
// Elite Ajuda sem IA: perguntas por botões usando o catálogo real.
// Usado quando a chave da Anthropic não está configurada ou a IA falha.
// ---------------------------------------------------------------------

export const INICIO_AJUDA = "Quero ajuda com minha escolha";

const SALTOS: Record<TipoSalto, string> = { alto: "Salto alto", medio: "Salto médio", baixo: "Salto baixo", sem_salto: "Sem salto" };
const TANTO_FAZ = ["tanto faz", "ver todos", "nao importa", "qualquer"];

type Resposta = {
  mensagem: string;
  opcoes: string[];
  selecao?: { produtos: Produto[]; titulo: string; chips: string[] };
};

/** "Sandálias femininas", "Tênis masculinos" */
function adjetivoGenero(nome: string, genero: "feminino" | "masculino") {
  const feminina = normalizar(nome).endsWith("as");
  return genero === "feminino" ? (feminina ? "femininas" : "femininos") : feminina ? "masculinas" : "masculinos";
}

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
    const achados = filtrarProdutos(produtos, { q: busca }).slice(0, MAX_SELECAO);
    return achados.length
      ? {
          mensagem: "Encontrei no nosso catálogo!",
          opcoes: ["Recomeçar", "Fale com a Elite"],
          selecao: { produtos: achados, titulo: `Sua busca: ${busca}`, chips: [busca] },
        }
      : {
          mensagem: `Não encontrei nada para "${busca}". Que tal escolher pelos botões?`,
          opcoes: ["Feminino", "Masculino", "Bolsas"],
        };
  }

  if (!genero) return { mensagem: "Ótimo! O que você procura?", opcoes: ["Feminino", "Masculino", "Bolsas"] };

  let candidatos = produtos.filter(doGenero);

  if (!categoria) {
    const nomes = [...new Map(candidatos.filter((p) => p.categoria).map((p) => [p.categoria!.slug, p.categoria!])).values()]
      .sort((a, b) => a.ordem - b.ordem)
      .map((c) => c.nome);
    return { mensagem: "Que tipo de calçado você procura?", opcoes: [...nomes.slice(0, 6), "Ver todos"] };
  }
  if (categoria !== "*") candidatos = candidatos.filter((p) => p.categoria?.slug === categoria);

  const saltos = [...new Set(candidatos.map((p) => p.tipo_salto).filter((s): s is TipoSalto => !!s))];
  if (!salto && genero === "feminino" && saltos.length >= 2)
    return { mensagem: "Que tipo de salto você prefere?", opcoes: [...saltos.map((s) => SALTOS[s]), "Tanto faz"] };

  // Mesma busca em camadas da IA: se faltar salto exato, completa com parecidos
  const nomeCategoria = categoria !== "*" ? candidatos[0]?.categoria?.nome : undefined;
  const criterios: Criterios = {
    genero: genero === "bolsas" ? "qualquer" : genero,
    tipo: genero === "bolsas" ? "bolsa" : "calcado",
    categorias: nomeCategoria ? [nomeCategoria] : [],
    saltos: salto && salto !== "*" ? [salto] : [],
    ocasioes: [],
    cores: [],
    marcas: [],
    tamanho: "",
    termos: "",
    so_promocao: false,
  };
  const r = buscarSelecao(produtos, criterios);
  const titulo =
    genero === "bolsas"
      ? "Bolsas"
      : [nomeCategoria ?? "Calçados", adjetivoGenero(nomeCategoria ?? "Calçados", genero), salto && salto !== "*" ? `de ${SALTOS[salto].toLowerCase()}` : ""]
          .filter(Boolean)
          .join(" ");
  return {
    mensagem: "Pronto!",
    opcoes: ["Recomeçar", "Fale com a Elite"],
    selecao: { produtos: r.produtos, titulo, chips: chipsDosCriterios(criterios) },
  };
}
