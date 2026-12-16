-- =====================================================================
-- Aparência da vitrine: público de cada categoria, ordem das seções da
-- página inicial e banner trocável pelo painel.
-- Pode rodar mais de uma vez sem problema. Não apaga nenhum dado.
-- =====================================================================

-- 1) Em qual lado da barra de categorias cada uma aparece
alter table categorias add column if not exists publico text not null default 'ambos';
alter table categorias drop constraint if exists categorias_publico_check;
alter table categorias add constraint categorias_publico_check check (publico in ('feminino', 'masculino', 'ambos'));

-- Valores iniciais sugeridos (só para quem ainda está como "ambos"; depois é só ajustar no painel)
update categorias set publico = 'feminino'  where publico = 'ambos' and slug in ('sandalias', 'rasteiras', 'bolsas');
update categorias set publico = 'masculino' where publico = 'ambos' and slug in ('sapatos-sociais');

-- 2) Configuração da página inicial (uma linha só)
create table if not exists vitrine_config (
  id             int primary key default 1 check (id = 1),
  secoes         jsonb not null default '[{"id":"lancamentos","visivel":true},{"id":"consultoria","visivel":true},{"id":"promocoes","visivel":true}]',
  banner_caminho text,           -- foto no Storage (bucket "produtos", pasta vitrine/); vazio = banner padrão
  banner_largura int,
  banner_altura  int,
  atualizado_em  timestamptz not null default now()
);
insert into vitrine_config (id) values (1) on conflict (id) do nothing;

alter table vitrine_config enable row level security;

drop policy if exists "publico le vitrine" on vitrine_config;
create policy "publico le vitrine" on vitrine_config for select to anon using (true);

drop policy if exists "equipe acesso total" on vitrine_config;
create policy "equipe acesso total" on vitrine_config for all to authenticated using (true) with check (true);

grant select on vitrine_config to anon;
grant select, insert, update, delete on vitrine_config to authenticated;
grant all on vitrine_config to service_role;
