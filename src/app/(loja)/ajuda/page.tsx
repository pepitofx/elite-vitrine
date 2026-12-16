import type { Metadata } from "next";
import { EliteAjuda } from "@/components/EliteAjuda";

export const metadata: Metadata = {
  title: "Elite Ajuda",
  description: "Responda algumas perguntas e receba sugestões de calçados e bolsas da Elite.",
};

export default function PaginaAjuda() {
  return <EliteAjuda />;
}
