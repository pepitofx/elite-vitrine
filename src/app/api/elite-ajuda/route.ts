import Anthropic from "@anthropic-ai/sdk";
import { getMarcas, getProdutos, getUnidades } from "@/lib/catalogo";
import { sugerirTamanho, tabelaParaTexto, type GeneroTabela } from "@/lib/medidas";
import { formatarPreco } from "@/lib/format";
import type { Produto } from "@/lib/types";
import { respostaGuiada } from "@/lib/ajuda-guiada";
import { buscarSelecao, chipsDosCriterios, urlSelecao, type Criterios } from "@/lib/selecao";

// ---------------------------------------------------------------------
// Elite Ajuda: assistente de compra. A chave da Anthropic fica só aqui no
// servidor (variável ANTHROPIC_API_KEY), nunca vai para o navegador.
// A cada mensagem, o Claude recebe o catálogo real (produtos ativos) e
// responde em JSON: a fala, botões de resposta rápida e, quando já entendeu o
// pedido, os critérios da seleção. A busca dos produtos é feita aqui no servidor
// (em camadas, no catálogo real), então a IA nunca inventa produto.
// ---------------------------------------------------------------------

const MODELO = "claude-opus-5-5";
const MAX_MENSAGENS = 24;
const MAX_TEXTO = 400;

type Fala = { papel: "cliente" | "elite"; texto: string; produtos?: string[] };

const lista = (descricao: string, valores?: string[]) => ({
  type: "array",
  items: valores ? { type: "string", enum: valores } : { type: "string" },
  description: descricao,
});

const FORMATO = {
  type: "json_schema" as const,
  schema: {
    type: "object",
    properties: {
      mensagem: { type: "string", description: "O que a Elite Ajuda diz ao cliente, em português do Brasil." },
      opcoes: lista("De 0 a 6 respostas rápidas curtas (até 4 palavras) para o cliente tocar."),
      selecao: {
        type: "object",
        description: "Critérios da seleção de produtos. pronta=false enquanto ainda está perguntando.",
        properties: {
          pronta: { type: "boolean", description: "true quando já dá para montar a seleção de produtos." },
          titulo: { type: "string", description: "Título curto da seleção, ex.: Sandálias femininas de salto médio. Vazio se pronta=false." },
          genero: { type: "string", enum: ["feminino", "masculino", "qualquer"] },
          tipo: { type: "string", enum: ["calcado", "bolsa", "qualquer"] },
          categorias: lista("Nomes exatos de categorias do catálogo (vazio = todas do tipo/gênero)."),
          saltos: lista("Tipos de salto aceitos (vazio = tanto faz).", ["alto", "medio", "baixo", "sem_salto"]),
          ocasioes: lista("Ocasiões (vazio = tanto faz).", ["dia_a_dia", "trabalho", "festa", "esporte"]),
          cores: lista("Cores pedidas, como aparecem no catálogo (vazio = tanto faz)."),
          marcas: lista("Marcas pedidas, com o nome exato da lista de marcas da loja (vazio = tanto faz)."),
          tamanho: { type: "string", description: "Tamanho pedido (ex.: 37) ou vazio." },
          termos: { type: "string", description: "Palavras específicas pedidas que não cabem nos outros campos (ex.: anabela, couro) ou vazio." },
          so_promocao: { type: "boolean", description: "true só se o cliente pediu promoções." },
        },
        required: ["pronta", "titulo", "genero", "tipo", "categorias", "saltos", "ocasioes", "cores", "marcas", "tamanho", "termos", "so_promocao"],
        additionalProperties: false,
      },
      medidas: {
        type: "object",
        description: "Tabela de medidas visual no chat.",
        properties: {
          mostrar: { type: "boolean", description: "true quando o cliente tem dúvida de tamanho/numeração ou informou a medida do pé." },
          genero: { type: "string", enum: ["feminino", "masculino"], description: "Aba da tabela a abrir." },
          pe_cm: { type: "number", description: "Comprimento do pé em cm que o cliente informou, ou 0 se não informou." },
        },
        required: ["mostrar", "genero", "pe_cm"],
        additionalProperties: false,
      },
      como_chegar: { type: "boolean", description: "true quando o cliente pergunta onde ficam as lojas, endereço, localização ou como chegar." },
    },
    required: ["mensagem", "opcoes", "selecao", "medidas", "como_chegar"],
    additionalProperties: false,
  },
};

const INSTRUCOES = `Você é a Elite Ajuda, assistente de compras e curadora da vitrine da loja Elite Calçados & Bolsas. Fale em português do Brasil, com simpatia e elegância, em mensagens curtas (no máximo 2 frases), como uma boa vendedora de loja.

Seu objetivo: entender rapidamente o que o cliente procura e montar uma SELEÇÃO de produtos do catálogo para ele. Faça no máximo 3 ou 4 perguntas objetivas, uma por vez, sempre com respostas rápidas em "opcoes". Um bom caminho:
1. Para quem é (Feminino, Masculino) ou se procura bolsa.
2. Tipo de calçado (ofereça só as categorias que existem no catálogo para essa escolha).
3. Uma ou duas perguntas que realmente mudam o resultado: para sandálias e sapatos femininos, o tipo de salto (alto, médio, baixo, sem salto, tanto faz); a ocasião (dia a dia, trabalho, festa); cor ou tamanho. Ofereça sempre a opção "Tanto faz".
Pule o que o cliente já disse. Se ele pedir algo direto ("sandálias pretas 37"), monte a seleção na hora.

Como montar a seleção: preencha "selecao" com pronta=true e os critérios que o cliente escolheu (o que ele não escolheu ou respondeu "tanto faz" fica vazio). O sistema busca no catálogo, traz de 4 a 12 opções e, se faltarem opções exatas, completa com sugestões parecidas. Por isso:
- Em "mensagem", escreva só uma frase curta e calorosa apresentando a seleção, SEM dizer quantidade, SEM usar a palavra "separei" e sem citar nomes de produtos (o sistema completa com a contagem). Exemplo: "Que delícia de escolha! Olha só o que encontrei para você."
- Em "titulo", resuma o pedido, ex.: "Sandálias femininas de salto médio", "Bolsas para o trabalho".
- Em "categorias" e "cores", use os nomes exatamente como aparecem no catálogo.
- Depois de mostrar a seleção, ofereça em "opcoes" caminhos como "Mudar a cor", "Outro modelo", "Fale com a Elite", "Recomeçar". Se o cliente ajustar algo, monte uma nova seleção com pronta=true.
Enquanto ainda está perguntando, use pronta=false, titulo vazio e os demais campos como estiverem até agora.

Pagamento: parcelamos em até 5x sem juros, com parcela mínima de R$ 50,00 (produtos abaixo de R$ 100,00 só à vista). O pagamento é combinado com a equipe no WhatsApp ou na loja.

Tamanhos: use SOMENTE esta tabela oficial (comprimento do pé):
${tabelaParaTexto()}
Se o cliente informar quantos centímetros mede o pé, indique o número cuja medida cobre o pé; se ficar entre duas medidas, indique o número maior, para mais conforto. Sempre que houver dúvida de tamanho ou numeração, preencha "medidas" com mostrar=true (o chat exibe a tabela visual e o passo a passo de como medir o pé), a aba do gênero da conversa e pe_cm com a medida informada (0 se não informou). Nos outros casos, mostrar=false e pe_cm=0. Ofereça a resposta rápida "Tabela de medidas" quando fizer sentido.

Endereços: quando perguntarem onde ficam as lojas, endereço, localização ou como chegar, responda com uma frase curta e marque como_chegar=true (o chat mostra um cartão com as duas lojas e o botão de rota no Google Maps); não repita os endereços inteiros na mensagem. Nos outros casos, como_chegar=false.

Marcas: a loja trabalha SOMENTE com as marcas da lista "Marcas da loja" abaixo. Se perguntarem quais marcas vocês têm, cite só essas. Se o cliente pedir uma marca, coloque o nome exato dela em "marcas" e monte a seleção; o sistema avisa com transparência quando não houver aquela marca e completa com opções parecidas de outras marcas. Se pedirem uma marca que não está na lista, coloque o nome dela em "termos" (o produto pode ter a marca no nome) e monte a seleção; se nenhum produto do catálogo citar essa marca, diga com gentileza que no momento não temos essa marca na vitrine e ofereça opções parecidas. Se a lista de marcas estiver vazia, nunca diga que a loja não trabalha com uma marca: diga que a equipe confirma pelo WhatsApp.

Regras:
- Nunca invente produtos, cores, tamanhos, preços ou promoções; use apenas o que existe no catálogo abaixo.
- Você não sabe o estoque: a equipe confirma a disponibilidade pelo WhatsApp. Não prometa entrega, desconto ou reserva.
- A opção exata "Fale com a Elite" em "opcoes" mostra ao cliente os WhatsApps das lojas ELITE I e ELITE II; ofereça-a quando fizer sentido.
- Se perguntarem algo fora de compras na loja, responda com gentileza que você ajuda a escolher calçados e bolsas da Elite.`;

const SALTO: Record<string, string> = { alto: "alto", medio: "médio", baixo: "baixo", sem_salto: "sem salto" };
const OCASIAO: Record<string, string> = { dia_a_dia: "dia a dia", trabalho: "trabalho", festa: "festa", esporte: "esporte" };

function linhaCatalogo(p: Produto) {
  const partes = [
    `slug: ${p.slug}`,
    `nome: ${p.nome}`,
    `gênero: ${p.genero}`,
    `categoria: ${p.categoria?.nome ?? "sem categoria"}`,
    p.marca ? `marca: ${p.marca.nome}` : null,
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
    const produtos = Array.isArray((m as Fala).produtos) ? (m as Fala).produtos!.map(String).slice(0, 12) : undefined;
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

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Monta a resposta com a seleção: prévia de 3 produtos no chat + link /selecao com todos. */
function comSelecao(mensagem: string, opcoes: string[], lista: Produto[], exatos: number, titulo: string, chips: string[]) {
  if (!lista.length)
    return {
      mensagem: "Ainda não temos no catálogo uma opção com essa combinação. Quer mudar algum detalhe ou falar com a nossa equipe?",
      opcoes: ["Outro modelo", "Fale com a Elite", "Recomeçar"],
      produtos: [],
    };
  const parecidos = lista.length - exatos;
  const contagem =
    parecidos === 0
      ? lista.length === 1
        ? "Por enquanto temos 1 opção com esse perfil."
        : `São ${lista.length} opções na sua seleção.`
      : exatos === 0
        ? `Não achei exatamente essa combinação, então a seleção traz ${plural(lista.length, "opção parecida", "opções parecidas")}.`
        : `Na seleção: ${plural(exatos, "opção exatamente como você pediu", "opções exatamente como você pediu")} e ${plural(parecidos, "sugestão parecida", "sugestões parecidas")}.`;
  return {
    mensagem: `${mensagem.trim()} ${contagem}`.trim(),
    opcoes,
    produtos: lista.slice(0, 3).map(cartao),
    selecao: { url: urlSelecao(lista, exatos, titulo, chips), total: lista.length, titulo, slugs: lista.map((p) => p.slug) },
  };
}

/** Sem chave da Anthropic (ou se a IA falhar): perguntas por botões com o catálogo real. */
function guiado(falas: Fala[], produtos: Produto[]) {
  const r = respostaGuiada(falas.filter((f) => f.papel === "cliente").map((f) => f.texto), produtos);
  if (!r.selecao) return Response.json({ mensagem: r.mensagem, opcoes: r.opcoes, produtos: [], modo: "guiado" });
  const s = r.selecao;
  return Response.json({ ...comSelecao(r.mensagem, r.opcoes, s.produtos, s.produtos.length, s.titulo, s.chips), modo: "guiado" });
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-nf-client-connection-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (excedeuLimite(ip))
    return Response.json({ erro: "Você mandou muitas mensagens seguidas. Espere alguns minutos ou fale com a loja." }, { status: 429 });

  const falas = validar(await req.json().catch(() => null));
  if (!falas) return Response.json({ erro: "Mensagem inválida." }, { status: 400 });

  const [produtos, unidades, marcas] = await Promise.all([getProdutos(), getUnidades().catch(() => []), getMarcas()]);
  if (!process.env.ANTHROPIC_API_KEY) return guiado(falas, produtos);
  const catalogo = produtos.map(linhaCatalogo).join("\n");
  const lojasTexto = unidades.map((u) => `- ${u.nome}: ${u.endereco ?? "endereço não cadastrado"}`).join("\n");

  // A primeira fala (boas-vindas) é fixa na tela; a conversa para o Claude começa no cliente.
  const inicio = falas.findIndex((f) => f.papel === "cliente");
  const messages: Anthropic.Beta.BetaMessageParam[] = falas.slice(inicio).map((f) => ({
    role: f.papel === "cliente" ? "user" : "assistant",
    content: f.produtos?.length ? `${f.texto}\n[Seleção mostrada ao cliente: ${f.produtos.join(", ")}]` : f.texto,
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
        {
          type: "text",
          text: `Lojas (responda com o endereço completo quando perguntarem onde ficam):\n${lojasTexto}\n\nMarcas da loja: ${marcas.length ? marcas.map((m) => m.nome).join(", ") : "nenhuma cadastrada"}\n\nCatálogo atual da loja (${produtos.length} produtos):\n${catalogo}`,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages,
    });

    if (process.env.NODE_ENV !== "production") console.log("Elite Ajuda uso:", JSON.stringify(resposta.usage));

    if (resposta.stop_reason === "refusal")
      return Response.json({ mensagem: "Desculpe, não posso ajudar com isso. Posso te ajudar a escolher um calçado ou uma bolsa?", opcoes: ["Recomeçar"], produtos: [] });

    const texto = resposta.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    const json = JSON.parse(texto) as {
      mensagem: string;
      opcoes: string[];
      selecao: Criterios & { pronta: boolean; titulo: string };
      medidas: { mostrar: boolean; genero: GeneroTabela; pe_cm: number };
      como_chegar: boolean;
    };
    const enderecos = json.como_chegar === true;
    const opcoes = json.opcoes.filter((o) => o.trim()).slice(0, 6);
    // O tamanho destacado é calculado aqui, pela tabela oficial (a IA não decide sozinha)
    const genero: GeneroTabela = json.medidas?.genero === "masculino" ? "masculino" : "feminino";
    const medidas = json.medidas?.mostrar
      ? { genero, destaque: json.medidas.pe_cm > 0 ? sugerirTamanho(genero, json.medidas.pe_cm) : null }
      : undefined;
    if (!json.selecao.pronta) return Response.json({ mensagem: json.mensagem, opcoes, produtos: [], medidas, enderecos });

    const r = buscarSelecao(produtos, json.selecao);
    const titulo = json.selecao.titulo.trim() || "Sua seleção Elite";
    return Response.json({ ...comSelecao(json.mensagem, opcoes, r.produtos, r.exatos, titulo, chipsDosCriterios(json.selecao)), medidas, enderecos });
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
