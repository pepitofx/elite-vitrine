import type { Metadata, Viewport } from "next";
import { Jost, Inter } from "next/font/google";
import "./globals.css";
import { getUnidades } from "@/lib/catalogo";
import { ContatoProvider } from "@/components/Contato";
import { Cabecalho } from "@/components/Cabecalho";
import { Rodape } from "@/components/Rodape";

// A vitrine lê o banco a cada visita, para refletir na hora o que a equipe cadastrar.
export const dynamic = "force-dynamic";

const titulo = Jost({
  variable: "--font-titulo",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

const corpo = Inter({
  variable: "--font-corpo",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.URL ?? "http://localhost:3000"),
  title: { default: "Elite Calçados & Bolsas", template: "%s | Elite Calçados & Bolsas" },
  description: "Vitrine virtual da Elite Calçados & Bolsas: lançamentos, destaques e atendimento pelo WhatsApp.",
};

export const viewport: Viewport = {
  themeColor: "#141110",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Se o banco falhar, o cabeçalho ainda aparece e a página mostra o aviso de erro (error.tsx).
  const unidades = await getUnidades().catch(() => []);
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${corpo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
        <ContatoProvider unidades={unidades}>
          <Cabecalho />
          <main className="flex-1">{children}</main>
          <Rodape />
        </ContatoProvider>
      </body>
    </html>
  );
}
