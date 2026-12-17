// Endereço oficial do site (usado nas prévias de compartilhamento e links canônicos).
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://elitecalcadosvitrine.com.br";
export const SITE_NOME = "Elite Calçados & Bolsas";

/** Campos fixos do Open Graph (o Next substitui o openGraph inteiro em cada página, então repetimos). */
export const OG_BASE = { siteName: SITE_NOME, locale: "pt_BR", type: "website" as const };
export const OG_IMAGEM_PADRAO = { url: "/og-elite.jpg", width: 1200, height: 800, alt: SITE_NOME };
