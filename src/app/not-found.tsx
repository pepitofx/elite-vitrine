import Link from "next/link";

export default function NaoEncontrado() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="font-serif font-semibold tracking-tight text-3xl">Página não encontrada</p>
      <p className="mt-3 text-cafe-claro">Este produto pode ter saído da vitrine.</p>
      <Link href="/produtos" className="mt-6 inline-block rounded-full bg-cafe px-6 py-3 text-off">
        Ver produtos
      </Link>
    </div>
  );
}
