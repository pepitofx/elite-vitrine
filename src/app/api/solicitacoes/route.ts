import { NextResponse } from "next/server";
import { getProdutos } from "@/lib/catalogo";
import { modoDemo, supabaseAdmin } from "@/lib/supabase";
import { apenasDigitos } from "@/lib/format";

const erro = (mensagem: string, status = 400) => NextResponse.json({ erro: mensagem }, { status });

/** Recebe o formulário "Verificar disponibilidade" e grava na aba Atendimento Pendente. */
export async function POST(request: Request) {
  let corpo: Record<string, unknown>;
  try {
    corpo = await request.json();
  } catch {
    return erro("Dados inválidos.");
  }

  // Campo invisível preenchido = robô de spam. Respondemos "ok" sem gravar.
  if (corpo.site) return NextResponse.json({ ok: true });

  const nome = String(corpo.nome ?? "").trim().replace(/\s+/g, " ");
  const telefone = apenasDigitos(String(corpo.telefone ?? ""));
  const produtoId = String(corpo.produto_id ?? "");
  const cor = String(corpo.cor ?? "");
  const tamanho = String(corpo.tamanho ?? "");

  if (nome.length < 2 || nome.length > 80) return erro("Digite o seu nome.");
  if (telefone.length < 10 || telefone.length > 11) return erro("Digite o WhatsApp com DDD.");

  // Confere se o produto, a cor e o tamanho existem de verdade no catálogo ativo
  const produto = (await getProdutos()).find((p) => p.id === produtoId);
  const corCadastrada = produto?.cores.find((c) => c.nome === cor);
  if (!produto || !corCadastrada || !corCadastrada.tamanhos.includes(tamanho)) {
    return erro("Este produto ou variação não está mais disponível na vitrine.");
  }

  if (modoDemo) return NextResponse.json({ ok: true, demo: true });

  const db = supabaseAdmin();

  // Anti-spam: no máximo 5 pedidos por telefone a cada 10 minutos
  const desde = new Date(Date.now() - 10 * 60_000).toISOString();
  const { count } = await db
    .from("solicitacoes")
    .select("id", { count: "exact", head: true })
    .eq("cliente_telefone", telefone)
    .gte("criado_em", desde);
  if ((count ?? 0) >= 5) return erro("Recebemos vários pedidos seguidos. Aguarde alguns minutos.", 429);

  const { error } = await db.from("solicitacoes").insert({
    cliente_nome: nome,
    cliente_telefone: telefone,
    produto_id: produto.id,
    produto_nome: produto.nome,
    produto_foto: corCadastrada.imagem_id
      ? (produto.imagens.find((i) => i.id === corCadastrada.imagem_id)?.caminho ?? produto.imagens[0]?.caminho)
      : produto.imagens[0]?.caminho,
    cor,
    tamanho,
  });
  if (error) {
    console.error("Erro ao gravar solicitação", error);
    return erro("Não foi possível enviar agora. Tente de novo em instantes.", 500);
  }
  return NextResponse.json({ ok: true });
}
