import Link from "next/link";

/** Logo oficial (public/logo.png): sempre inteiro, sem recorte, proporção 380 x 301. */
export function Marca({ grande = false }: { grande?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center" aria-label="Elite Calçados & Bolsas, página inicial">
      <img
        src="/logo.png"
        alt="Elite Calçados & Bolsas"
        width={380}
        height={301}
        fetchPriority="high"
        className={`${grande ? "h-24" : "h-11 md:h-12"} w-auto max-w-none object-contain`}
      />
    </Link>
  );
}
