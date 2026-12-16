import type { Metadata, Viewport } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

// Tudo é lido do banco a cada visita, para refletir na hora o que a equipe cadastrar.
export const dynamic = "force-dynamic";

// Uma única família geométrica e limpa para o site inteiro (títulos em 600/700, textos em 400/500)
const poppins = Poppins({
  variable: "--font-corpo",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
    <html lang="pt-BR" className={`${poppins.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
