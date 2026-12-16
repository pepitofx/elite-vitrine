import { redirect } from "next/navigation";

// A Elite Ajuda agora é o chat flutuante: o link antigo abre a vitrine com o chat aberto.
export default function PaginaAjuda() {
  redirect("/?ajuda=1");
}
