import type { Unidade } from "@/lib/types";
import { linkWhatsApp } from "@/lib/format";
import { Marca } from "./Marca";
import { BotaoContato } from "./Contato";
import { IconeLocal } from "./Icones";

export function Rodape({ unidades }: { unidades: Unidade[] }) {
  return (
    <footer className="mt-16 border-t border-cafe/10 bg-creme/70 pb-28 pt-10 text-cafe md:pb-12">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 md:grid-cols-[1.1fr_2fr] md:items-start">
        <div>
          <Marca grande />
          <p className="mt-4 max-w-xs text-sm text-cafe-claro">
            Escolha seu modelo, verifique a disponibilidade e finalize com a nossa equipe pelo WhatsApp.
          </p>
          <p className="mt-2 text-sm text-cafe-claro">Parcelamos em até 5x sem juros (parcela mínima de R$ 50,00).</p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          {unidades.map((u) => (
            <div key={u.id} className="border-t border-cafe/15 pt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-preto">{u.nome}</p>
              {u.endereco && (
                <p className="mt-2 flex items-start gap-1.5 text-sm leading-relaxed text-cafe-claro">
                  <IconeLocal className="mt-0.5 size-4 shrink-0" />
                  {u.link_mapa ? (
                    <a href={u.link_mapa} target="_blank" rel="noopener noreferrer" className="hover:text-preto hover:underline">
                      {u.endereco}
                    </a>
                  ) : (
                    u.endereco
                  )}
                </p>
              )}
              {u.whatsapp && (
                <a
                  href={linkWhatsApp(u.whatsapp, "Olá! Vim pela vitrine virtual da Elite e gostaria de atendimento.")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-editorial mt-2 inline-block text-xs font-medium uppercase tracking-[0.16em] text-cafe"
                >
                  WhatsApp
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="mx-auto mt-8 flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4">
        <BotaoContato className="rounded-full border border-cafe px-5 py-2.5 text-sm hover:bg-cafe hover:text-off">
          Fale com ELITE I ou ELITE II
        </BotaoContato>
        <p className="text-xs text-cafe-claro">© {new Date().getFullYear()} Elite Calçados &amp; Bolsas</p>
      </div>
    </footer>
  );
}
