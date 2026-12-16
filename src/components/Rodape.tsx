import { Marca } from "./Marca";
import { BotaoContato } from "./Contato";

export function Rodape() {
  return (
    <footer className="mt-16 bg-preto pb-24 pt-10 text-off md:pb-12">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 md:flex-row md:items-end md:justify-between">
        <div>
          <Marca grande />
          <p className="mt-4 max-w-xs text-sm text-areia">
            Escolha seu modelo, verifique a disponibilidade e finalize com a nossa equipe pelo WhatsApp.
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 md:items-end">
          <BotaoContato className="rounded-full border border-areia/50 px-5 py-2.5 text-sm hover:bg-off hover:text-preto">
            Fale com ELITE I ou ELITE II
          </BotaoContato>
          <p className="text-xs text-areia/70">© {new Date().getFullYear()} Elite Calçados &amp; Bolsas</p>
        </div>
      </div>
    </footer>
  );
}
