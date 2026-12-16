import Link from "next/link";

/** Logo oficial (public/logo.png, gerado por scripts/preparar-logo.mjs). */
export function Marca({ grande = false }: { grande?: boolean }) {
  return (
    <Link href="/" className="block shrink-0" aria-label="Elite Calçados & Bolsas, página inicial">
      <img
        src="/logo.png"
        alt="Elite Calçados & Bolsas"
        width={480}
        height={378}
        className={grande ? "h-24 w-auto" : "h-12 w-auto"}
      />
    </Link>
  );
}
