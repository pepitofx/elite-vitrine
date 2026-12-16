import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, DM_Sans } from "next/font/google";
import "./globals.css";

// Tudo é lido do banco a cada visita, para refletir na hora o que a equipe cadastrar.
export const dynamic = "force-dynamic";

// Títulos editoriais (serifada) + texto, menus e preços (sans moderna)
const titulo = Cormorant_Garamond({
  variable: "--font-titulo",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
});

const corpo = DM_Sans({
  variable: "--font-corpo",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.URL ?? "http://localhost:3000"),
  title: { default: "Elite Calçados & Bolsas", template: "%s | Elite Calçados & Bolsas" },
  description: "Vitrine virtual da Elite Calçados & Bolsas: lançamentos, promoções e atendimento pelo WhatsApp.",
};

export const viewport: Viewport = {
  themeColor: "#efe5da",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${titulo.variable} ${corpo.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
