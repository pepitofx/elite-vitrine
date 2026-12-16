import type { Metadata, Viewport } from "next";
import { Jost, Inter } from "next/font/google";
import "./globals.css";

// Tudo é lido do banco a cada visita, para refletir na hora o que a equipe cadastrar.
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
  description: "Vitrine virtual da Elite Calçados & Bolsas: lançamentos, promoções e atendimento pelo WhatsApp.",
};

export const viewport: Viewport = {
  themeColor: "#141110",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${corpo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
