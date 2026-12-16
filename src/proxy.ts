import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Renova a sessão da equipe e manda para o login quem tentar abrir o painel sem estar logado. */
export async function proxy(request: NextRequest) {
  let resposta = NextResponse.next({ request });
  const db = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (lista) => {
          lista.forEach(({ name, value }) => request.cookies.set(name, value));
          resposta = NextResponse.next({ request });
          lista.forEach(({ name, value, options }) => resposta.cookies.set(name, value, options));
        },
      },
    },
  );

  const { data } = await db.auth.getUser();
  const naLogin = request.nextUrl.pathname === "/painel/login";
  if (!data.user && !naLogin) return NextResponse.redirect(new URL("/painel/login", request.url));
  if (data.user && naLogin) return NextResponse.redirect(new URL("/painel", request.url));
  return resposta;
}

export const config = { matcher: ["/painel", "/painel/:path*"] };
