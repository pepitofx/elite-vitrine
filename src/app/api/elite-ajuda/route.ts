import Anthropic from "@anthropic-ai/sdk";
import { getProdutos } from "@/lib/catalogo";
import { formatarPreco } from "@/lib/format";
import type { Produto } from "@/lib/types";
import { respostaGuiada } from "@/lib/ajuda-guiada";

// ---------------------------------------------------------------------
// Elite Ajuda: assistente de compra. A chave da Anthropic fica só aqui no
// servidor (variável ANTHROPIC_API_KEY), nunca vai para o navegador.
// A cada mensagem, o Claude recebe o catálogo real (produtos ativos) e
// responde em JSON: a fala, botões de resposta rápida e os produtos indicados.
// ---------------------------------------------------------------------

const MODELO = "claude-opus-5-5";
const MAX_MENSAGENS = 24;
const MAX_TEXTO = 400;

type Fala = { papel: "cliente" | "elite"; texto: string; produtos?: string[] };

const FORMATO = {
  type: "json_schema" as const,
  schema: {
    type: "object",
    properties: {
      mensagem: { type: "string", description: "O que a Elite Ajuda diz ao cliente, em português do Brasil." },
      opcoes: {
        type: "array",
        items: { type: "string" },
        description: "De 0 a 6 respostas rápidas curtas (até 4 palavras) para o cliente tocar.",
      },
      produtos: {
        type: "array",
        items: { type: "string" },
        description: "Slugs de até 4 produtos do catálogo para mostrar agora (vazio se ainda está perguntando).",
      },
    },
    required: ["mensagem", "opcoes", "produtos"],
    additionalProperties: false,
  },
};

const INSTRUCOES = `Você é a Elite Ajuda, assistente de compras da loja Elite Calçados & Bolsas, dentro da vitrine virtual da loja. Fale em português do Brasil, com simpatia e elegância, em mensagens curtas (no máximo 2 ou 3 frases), como uma boa vendedora de loja.

Seu objetivo: entender o que o cliente procura e indicar produtos REAIS do catálogo abaixo. Conduza com perguntas progressivas, uma de cada vez, e ofereça respostas rápidas em "opcoes". Um bom caminho:
1. Para quem é (Feminino, Masculino) ou se procura bolsa.
2. Tipo de calçado (só ofereça categorias que existem no catálogo para essa escolha).
3. Perguntas específicas conforme a escolha: para sandálias e sapatos femininos, o tipo de salto (alto, médio, baixo, sem salto, tanto faz); a ocasião (dia a dia, trabalho, festa); a cor preferida; o tamanho.
Pule perguntas que o cliente já respondeu ou que não mudam o resultado, e não passe de umas 4 perguntas antes de mostrar opções. Se o cliente pedir algo direto ("quero ver sandálias pretas"), mostre logo.

Regras:
- Em "produtos", use somente slugs exatos que aparecem no catálogo. Nunca invente produtos, cores, tamanhos, preços ou promoções.
- Ao mostrar produtos, diga em uma frase por que combinam. O cliente toca no produto para ver fotos, escolher cor e tamanho e tocar em "Verificar disponibilidade".
- Você não sabe o estoque: a equipe confirma a disponibilidade pelo WhatsApp. Não prometa entrega, desconto ou reserva.
- Se nada do catálogo atender, diga isso com sinceridade e sugira o mais próximo. A opção exata "Fale com a Elite" em "opcoes" mostra ao cliente os WhatsApps das lojas ELITE I e ELITE II; ofereça-a quando fizer sentido.
- "opcoes" deve trazer respostas curtas e úteis para a pergunta que você acabou de fazer. Depois de mostrar produtos, ofereça caminhos como "Outro modelo", "Fale com a Elite", "Recomeçar".
- Se perguntarem algo fora de compras na loja, responda com gentileza que você ajuda a escolher calçados e bolsas da Elite.`;

const SALTO: Record<string, string> = { alto: "alto", medio: "médio", baixo: "baixo", sem_salto: "sem salto" };
const OCASIAO: Record<string, string> = { dia_a_dia: "dia a dia", trabalho: "trabalho", festa: "festa", esporte: "esporte" };

function linhaCatalogo(p: Produto) {
  const partes = [
    `slug: ${p.slug}`,
    `nome: ${p.nome}`,
    `gênero: ${p.genero}`,
    `categoria: ${p.categoria?.nome ?? "sem categoria"}`,
    `preço: ${formatarPreco(p.preco_centavos)}`,
    p.preco_antigo_centavos ? `promoção (de ${formatarPreco(p.preco_antigo_centavos)})` : null,
    p.lancamento ? "lançamento" : null,
    p.tipo_salto ? `salto: ${SALTO[p.tipo_salto]}` : null,
    p.ocasioes.length ? `ocasiões: ${p.ocasioes.map((o) => OCASIAO[o] ?? o).join(", ")}` : null,
    `cores e tamanhos: ${p.cores.map((c) => `${c.nome} (${c.tamanhos.join(", ")})`).join("; ")}`,
    p.descricao ? `descrição: ${p.descricao.replace(/\s+/g, " ").slice(0, 280)}` : null,
  ];
  return "- " + partes.filter(Boolean).join(" | ");
}

function validar(corpo: unknown): Fala[] | null {
  const lista = (corpo as { mensagens?: unknown })?.mensagens;
  if (!Array.isArray(lista) || lista.length === 0 || lista.length > MAX_MENSAGENS) return null;
  const falas: Fala[] = [];
  for (const m of lista) {
    const papel = (m as Fala)?.papel;
    const texto = String((m as Fala)?.texto ?? "").trim().slice(0, MAX_TEXTO);
    if ((papel !== "cliente" && papel !== "elite") || !texto) return null;
    const produtos = Array.isArray((m as Fala).produtos) ? (m as Fala).produtos!.map(String).slice(0, 4) : undefined;
    falas.push({ papel, texto, produtos });
  }
  if (falas.at(-1)!.papel !== "cliente") return null;
  return falas;
}

let cliente: Anthropic | null = null;

// Freio simples contra abuso (cada mensagem custa créditos da Anthropic): 40 mensagens por IP a cada 15 min
const usos = new Map<string, number[]>();
function excedeuLimite(ip: string) {
  const agora = Date.now();
  const recentes = (usos.get(ip) ?? []).filter((t) => agora - t < 15 * 60_000);
  recentes.push(agora);
  usos.set(ip, recentes);
  if (usos.size > 5000) usos.clear();
  return recentes.length > 40;
}

const cartao = (p: Produto) => ({
  slug: p.slug,
  nome: p.nome,
  preco_centavos: p.preco_centavos,
  preco_antigo_centavos: p.preco_antigo_centavos,
  foto: p.imagens[0]?.caminho ?? null,
});

/** Sem chave da Anthropic (ou se a IA falhar): perguntas por botões com o catálogo real. */
function guiado(falas: Fala[], produtos: Produto[]) {
  const r = respostaGuiada(falas.filter((f) => f.papel === "cliente").map((f) => f.texto), produtos);
  return Response.json({ mensagem: r.mensagem, opcoes: r.opcoes, produtos: r.produtos.map(cartao), modo: "guiado" });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-nf-client-connection-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (excedeuLimite(ip))
    return Response.json({ erro: "Você mandou muitas mensagens seguidas. Espere alguns minutos ou fale com a loja." }, { status: 429 });

  const falas = validar(await req.json().catch(() => null));
  if (!falas) return Response.json({ erro: "Mensagem inválida." }, { status: 400 });

  const produtos = await getProdutos();
  if (!process.env.ANTHROPIC_API_KEY) return guiado(falas, produtos);
  const catalogo = produtos.map(linhaCatalogo).join("\n");

  // A primeira fala (boas-vindas) é fixa na tela; a conversa para o Claude começa no cliente.
  const inicio = falas.findIndex((f) => f.papel === "cliente");
  const messages: Anthropic.Beta.BetaMessageParam[] = falas.slice(inicio).map((f) => ({
    role: f.papel === "cliente" ? "user" : "assistant",
    content: f.produtos?.length ? `${f.texto}\n[Produtos mostrados: ${f.produtos.join(", ")}]` : f.texto,
  }));

  cliente ??= new Anthropic();
  try {
    const resposta = await cliente.beta.messages.create({
      model: MODELO,
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: FORMATO },
      system: [
        { type: "text", text: INSTRUCOES },
        // O catálogo muda pouco: fica em cache entre as mensagens da conversa
        { type: "text", text: `Catálogo atual da loja (${produtos.length} produtos):\n${catalogo}`, cache_control: { type: "ephemeral" } },
      ],
      messages,
    });

    if (process.env.NODE_ENV !== "production") console.log("Elite Ajuda uso:", JSON.stringify(resposta.usage));

    if (resposta.stop_reason === "refusal")
      return Response.json({ mensagem: "Desculpe, não posso ajudar com isso. Posso te ajudar a escolher um calçado ou uma bolsa?", opcoes: ["Recomeçar"], produtos: [] });

    const texto = resposta.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const json = JSON.parse(texto) as { mensagem: string; opcoes: string[]; produtos: string[] };
    const indicados = json.produtos
      .map((slug) => produtos.find((p) => p.slug === slug))
      .filter((p): p is Produto => !!p)
      .slice(0, 4)
      .map(cartao);

    return Response.json({
      mensagem: json.mensagem,
      opcoes: json.opcoes.filter((o) => o.trim()).slice(0, 6),
      produtos: indicados,
    });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError)
      return Response.json({ erro: "Muita gente usando agora. Tente de novo em instantes." }, { status: 429 });
    if (e instanceof Anthropic.AuthenticationError) console.error("Elite Ajuda: chave da Anthropic inválida");
    else if (e instanceof Anthropic.APIError) console.error(`Elite Ajuda: erro ${e.status}`, e.message);
    else console.error("Elite Ajuda:", e);
    // A IA falhou: segue com as perguntas por botões para o cliente não ficar sem resposta
    return guiado(falas, produtos);
  }
}
