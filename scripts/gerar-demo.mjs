// Gera as ilustrações de demonstração (public/demo/*.svg) e o script supabase/demo.sql
// a partir de src/lib/demo-dados.json. Rode com: node scripts/gerar-demo.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const dados = JSON.parse(readFileSync(join(raiz, "src/lib/demo-dados.json"), "utf8"));
mkdirSync(join(raiz, "public/demo"), { recursive: true });

const formas = {
  salto: `<path d="M170 520 C 240 470 330 430 420 420 L 560 410 C 600 408 625 430 630 470 L 632 520 Z"/>
          <rect x="560" y="500" width="52" height="150" rx="6"/>
          <path d="M150 540 L 640 520 L 640 548 L 150 568 Z" opacity=".85"/>
          <path d="M300 440 C 330 380 380 360 430 370" fill="none" stroke-width="22" stroke-linecap="round"/>
          <path d="M440 425 C 470 380 520 370 560 395" fill="none" stroke-width="22" stroke-linecap="round"/>`,
  rasteira: `<path d="M130 560 C 130 520 200 505 300 505 L 600 500 C 660 500 690 525 690 560 C 690 590 660 600 600 600 L 220 605 C 160 605 130 590 130 560 Z"/>
          <path d="M260 505 C 300 430 380 420 430 500" fill="none" stroke-width="20" stroke-linecap="round"/>
          <path d="M330 505 C 370 440 450 430 500 500" fill="none" stroke-width="20" stroke-linecap="round"/>`,
  mocassim: `<path d="M120 560 C 120 470 230 420 360 410 C 470 402 560 430 640 470 C 690 495 700 540 690 570 L 120 580 Z"/>
          <path d="M115 575 L 695 565 L 695 600 L 115 610 Z" opacity=".75"/>
          <path d="M380 430 C 430 425 500 440 540 470" fill="none" stroke-width="10" opacity=".5"/>`,
  tenis: `<path d="M120 550 C 130 470 220 440 300 430 L 380 360 C 420 340 470 350 500 380 C 560 440 640 470 690 520 L 700 570 L 120 580 Z"/>
          <path d="M110 570 L 705 560 L 705 610 C 705 620 695 625 680 625 L 130 630 C 115 630 110 620 110 610 Z" fill="#F4F1EC" stroke="#3B2A20" stroke-opacity=".25" stroke-width="4"/>
          <path d="M400 400 L 470 470 M 380 430 L 440 490" stroke="#F4F1EC" stroke-width="10" stroke-linecap="round" opacity=".7"/>`,
  bota: `<path d="M330 180 L 520 180 L 530 470 C 600 480 670 510 690 560 L 690 590 L 250 600 L 260 470 C 300 420 330 330 330 180 Z"/>
          <path d="M240 590 L 700 580 L 700 615 L 240 625 Z" opacity=".75"/>
          <rect x="560" y="600" width="60" height="40" rx="4" opacity=".75"/>`,
  bolsa: `<path d="M220 360 L 580 360 L 640 640 C 642 660 630 670 610 670 L 190 670 C 170 670 158 660 160 640 Z"/>
          <path d="M300 370 C 300 230 500 230 500 370" fill="none" stroke-width="26" stroke-linecap="round"/>
          <rect x="370" y="430" width="60" height="34" rx="8" fill="#C8A97E"/>`,
};

function svg(forma, hex, fundo) {
  const claro = parseInt(hex.slice(1, 3), 16) > 200;
  const contorno = claro ? `stroke="#3B2A20" stroke-opacity=".35" stroke-width="5"` : `stroke="${hex}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">
  <rect width="800" height="800" fill="${fundo}"/>
  <ellipse cx="410" cy="${forma === "bolsa" ? 690 : 660}" rx="300" ry="28" fill="#3B2A20" opacity=".08"/>
  <g fill="${hex}" ${contorno} stroke-linejoin="round">${formas[forma]}</g>
</svg>`;
}

const esc = (s) => (s === null || s === undefined ? "null" : `'${String(s).replace(/'/g, "''")}'`);
let sql = `-- Produtos de DEMONSTRAÇÃO (opcional). Rode depois do schema.sql para testar a vitrine.
-- Para apagar depois: delete from produtos where slug in (${dados.produtos.map((p) => esc(p.slug)).join(", ")});
`;

for (const p of dados.produtos) {
  const imgs = [];
  p.cores.forEach((c, i) => {
    const arq = `/demo/${p.slug}-${i + 1}.svg`;
    writeFileSync(join(raiz, "public", arq), svg(p.forma, c.hex, i % 2 ? "#E9E2D8" : "#F1ECE4"));
    imgs.push(arq);
  });
  const extra = `/demo/${p.slug}-detalhe.svg`;
  writeFileSync(join(raiz, "public", extra), svg(p.forma, p.cores[0].hex, "#E2D9CC"));
  imgs.push(extra);

  sql += `
with p as (
  insert into produtos (nome, slug, descricao, preco_centavos, preco_antigo_centavos, genero, categoria_id, lancamento, destaque, tipo_salto, ocasioes)
  values (${esc(p.nome)}, ${esc(p.slug)}, ${esc(p.descricao)}, ${p.preco}, ${p.preco_antigo ?? "null"}, '${p.genero}',
          (select id from categorias where slug = ${esc(p.categoria)}), ${p.lancamento}, ${p.destaque},
          ${p.tipo_salto ? `'${p.tipo_salto}'` : "null"}, array[${p.ocasioes.map(esc).join(",")}]::text[])
  on conflict (slug) do nothing
  returning id
), imgs as (
  insert into produto_imagens (produto_id, caminho, ordem)
  select p.id, v.caminho, v.ordem from p, (values ${imgs.map((a, i) => `(${esc(a)}, ${i})`).join(", ")}) as v(caminho, ordem)
  returning id, caminho
), cores as (
  insert into produto_cores (produto_id, nome, cor_hex, imagem_id, ordem)
  select p.id, v.nome, v.hex, (select id from imgs where caminho = v.img), v.ordem
  from p, (values ${p.cores.map((c, i) => `(${esc(c.nome)}, ${esc(c.hex)}, ${esc(imgs[i])}, ${i})`).join(", ")}) as v(nome, hex, img, ordem)
  returning id, nome
)
insert into cor_tamanhos (cor_id, tamanho)
select cores.id, t.tamanho from cores join (values ${p.cores
    .flatMap((c) => c.tamanhos.map((t) => `(${esc(c.nome)}, ${esc(t)})`))
    .join(", ")}) as t(cor, tamanho) on t.cor = cores.nome;
`;
}

writeFileSync(join(raiz, "supabase/demo.sql"), sql);
console.log(`Gerados ${dados.produtos.length} produtos de demonstração.`);
