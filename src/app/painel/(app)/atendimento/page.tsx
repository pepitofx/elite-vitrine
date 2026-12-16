import Link from "next/link";
import { exigirLogin } from "@/lib/supabase-auth";
import { CartaoSolicitacao, type Solicitacao } from "@/components/painel/CartaoSolicitacao";

const ABAS = [
  { valor: "pendente", rotulo: "Pendentes" },
  { valor: "em_atendimento", rotulo: "Em atendimento" },
  { valor: "concluido", rotulo: "Concluídos" },
  { valor: "todos", rotulo: "Todos" },
];

export default async function Atendimento(props: PageProps<"/painel/atendimento">) {
  const sp = await props.searchParams;
  const aba = typeof sp.status === "string" && ABAS.some((a) => a.valor === sp.status) ? sp.status : "pendente";
  const { db } = await exigirLogin();

  let consulta = db
    .from("solicitacoes")
    .select("id, criado_em, cliente_nome, cliente_telefone, produto_id, produto_nome, produto_foto, cor, tamanho, status")
    .order("criado_em", { ascending: false })
    .limit(200);
  if (aba !== "todos") consulta = consulta.eq("status", aba);
  const { data, error } = await consulta;

  const { data: contagem } = await db.from("solicitacoes").select("status");
  const qtd = (s: string) => (contagem ?? []).filter((c) => s === "todos" || c.status === s).length;

  return (
    <div>
      <h1 className="font-serif font-semibold tracking-tight text-2xl">Atendimento</h1>
      <p className="mt-1 text-sm text-cafe-claro">Pedidos do botão &quot;Verificar disponibilidade&quot;, do mais novo para o mais antigo.</p>

      <div className="sem-barra -mx-4 mt-4 flex gap-2 overflow-x-auto px-4">
        {ABAS.map((a) => (
          <Link
            key={a.valor}
            href={`/painel/atendimento${a.valor === "pendente" ? "" : `?status=${a.valor}`}`}
            className={`flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm ${
              aba === a.valor ? "border-cafe bg-cafe text-off" : "border-linha bg-white text-cafe"
            }`}
          >
            {a.rotulo}
            <span className={`text-xs ${aba === a.valor ? "text-areia" : "text-cafe-claro"}`}>{qtd(a.valor)}</span>
          </Link>
        ))}
      </div>

      {error && <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-800">Erro ao carregar os pedidos.</p>}

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {(data as Solicitacao[] | null)?.map((s) => <CartaoSolicitacao key={s.id} s={s} />)}
      </div>

      {data && data.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-linha px-6 py-12 text-center text-cafe-claro">
          {aba === "pendente" ? "Nenhum pedido pendente. Tudo em dia!" : "Nada por aqui."}
        </div>
      )}
    </div>
  );
}
