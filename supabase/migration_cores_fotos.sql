-- =====================================================================
-- Elite Calçados & Bolsas: fotos separadas por cor (até 5 por cor)
-- Rode UMA vez no Supabase: SQL Editor → New query → cole tudo → Run.
-- Preserva as fotos que já existem:
--   * a foto que estava ligada a uma cor passa a ser daquela cor;
--   * as demais fotos do produto vão para a cor principal (a primeira).
-- =====================================================================

begin;

-- 1) Nova coluna: a qual cor a foto pertence
alter table produto_imagens
  add column if not exists cor_id uuid references produto_cores(id) on delete cascade;
create index if not exists produto_imagens_cor_idx on produto_imagens (cor_id, ordem);

-- 2) Fotos que estavam ligadas a uma cor (se duas cores usavam a mesma foto, fica com a primeira)
update produto_imagens i
set cor_id = x.cor_id
from (
  select distinct on (c.imagem_id) c.imagem_id, c.id as cor_id
  from produto_cores c
  where c.imagem_id is not null
  order by c.imagem_id, c.ordem
) x
where i.id = x.imagem_id and i.cor_id is null;

-- 3) As demais fotos vão para a cor principal (menor ordem) do produto
update produto_imagens i
set cor_id = p.cor_id
from (
  select distinct on (produto_id) produto_id, id as cor_id
  from produto_cores
  order by produto_id, ordem
) p
where i.produto_id = p.produto_id and i.cor_id is null;

-- 4) Reorganiza a ordem das fotos dentro de cada cor (0, 1, 2...)
update produto_imagens i
set ordem = r.nova - 1
from (
  select id, row_number() over (partition by produto_id, cor_id order by ordem, criado_em) as nova
  from produto_imagens
) r
where i.id = r.id;

-- 5) Limite passa a ser 5 fotos POR COR
create or replace function limitar_imagens() returns trigger
language plpgsql as $$
begin
  if (select count(*) from produto_imagens
      where produto_id = new.produto_id and cor_id is not distinct from new.cor_id) >= 5 then
    raise exception 'Cada cor pode ter no máximo 5 fotos';
  end if;
  return new;
end $$;

-- 6) "Destaques" virou "Promoções": marca como promoção quem tem preço antigo
update produtos set destaque = (preco_antigo_centavos is not null);

commit;

-- Conferência (opcional): fotos por cor
-- select p.nome, c.nome as cor, count(i.id) as fotos
-- from produtos p join produto_cores c on c.produto_id = p.id
-- left join produto_imagens i on i.cor_id = c.id
-- group by 1, 2 order by 1, 2;
