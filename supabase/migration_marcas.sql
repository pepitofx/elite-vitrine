-- =====================================================================
-- Marcas dos produtos. Pode rodar mais de uma vez. Não apaga nenhum produto:
-- só cria a tabela "marcas" e uma coluna opcional "marca_id" em produtos.
-- =====================================================================

create table if not exists marcas (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null unique,
  slug       text not null unique,
  ativo      boolean not null default true,
  criado_em  timestamptz not null default now()
);

alter table produtos add column if not exists marca_id uuid references marcas(id) on delete set null;
create index if not exists produtos_marca_id_idx on produtos (marca_id);

alter table marcas enable row level security;

drop policy if exists "publico le marcas ativas" on marcas;
create policy "publico le marcas ativas" on marcas for select to anon using (ativo);

drop policy if exists "equipe acesso total" on marcas;
create policy "equipe acesso total" on marcas for all to authenticated using (true) with check (true);

grant select on marcas to anon;
grant select, insert, update, delete on marcas to authenticated;
grant all on marcas to service_role;
