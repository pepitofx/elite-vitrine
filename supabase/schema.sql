-- =====================================================================
-- Elite Calçados & Bolsas — script do banco de dados (Fase 1)
-- Cole tudo no Supabase em: SQL Editor → New query → Run.
-- Pode ser rodado mais de uma vez sem duplicar nada.
-- =====================================================================

-- ---------- Tipos ----------------------------------------------------
do $$ begin
  create type genero as enum ('feminino', 'masculino', 'unissex');
exception when duplicate_object then null; end $$;

do $$ begin
  create type tipo_salto as enum ('alto', 'medio', 'baixo', 'sem_salto');
exception when duplicate_object then null; end $$;

do $$ begin
  create type status_solicitacao as enum ('pendente', 'em_atendimento', 'concluido');
exception when duplicate_object then null; end $$;

-- ---------- Função para atualizar "atualizado_em" --------------------
create or replace function set_atualizado_em() returns trigger
language plpgsql as $$
begin
  new.atualizado_em = now();
  return new;
end $$;

-- ---------- categorias -----------------------------------------------
create table if not exists categorias (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null,
  slug       text not null unique,
  ordem      int  not null default 0,
  ativo      boolean not null default true,
  criado_em  timestamptz not null default now()
);

-- ---------- produtos -------------------------------------------------
create table if not exists produtos (
  id                     uuid primary key default gen_random_uuid(),
  nome                   text not null check (char_length(nome) between 2 and 120),
  slug                   text not null unique,
  descricao              text,
  preco_centavos         int  not null check (preco_centavos >= 0),
  preco_antigo_centavos  int  check (preco_antigo_centavos is null or preco_antigo_centavos >= 0),
  genero                 genero not null,
  categoria_id           uuid references categorias(id) on delete set null,
  lancamento             boolean not null default false,
  destaque               boolean not null default false,
  ativo                  boolean not null default true,
  tipo_salto             tipo_salto,
  ocasioes               text[] not null default '{}'
                         check (ocasioes <@ array['dia_a_dia','trabalho','festa','esporte']),
  criado_em              timestamptz not null default now(),
  atualizado_em          timestamptz not null default now()
);
create index if not exists produtos_ativo_idx on produtos (ativo, criado_em desc);
drop trigger if exists produtos_atualizado on produtos;
create trigger produtos_atualizado before update on produtos
  for each row execute function set_atualizado_em();

-- ---------- produto_imagens (até 5 por cor; cor_id é criado depois de produto_cores) ----------------------
create table if not exists produto_imagens (
  id          uuid primary key default gen_random_uuid(),
  produto_id  uuid not null references produtos(id) on delete cascade,
  caminho     text not null,
  ordem       smallint not null default 0 check (ordem between 0 and 4),
  criado_em   timestamptz not null default now()
);
create index if not exists produto_imagens_produto_idx on produto_imagens (produto_id, ordem);

create or replace function limitar_imagens() returns trigger
language plpgsql as $$
begin
  if (select count(*) from produto_imagens
      where produto_id = new.produto_id and cor_id is not distinct from new.cor_id) >= 5 then
    raise exception 'Cada cor pode ter no máximo 5 fotos';
  end if;
  return new;
end $$;
drop trigger if exists produto_imagens_limite on produto_imagens;
create trigger produto_imagens_limite before insert on produto_imagens
  for each row execute function limitar_imagens();

-- ---------- produto_cores --------------------------------------------
create table if not exists produto_cores (
  id          uuid primary key default gen_random_uuid(),
  produto_id  uuid not null references produtos(id) on delete cascade,
  nome        text not null,
  cor_hex     text check (cor_hex is null or cor_hex ~ '^#[0-9A-Fa-f]{6}$'),
  imagem_id   uuid references produto_imagens(id) on delete set null,
  ordem       int not null default 0
);
create index if not exists produto_cores_produto_idx on produto_cores (produto_id, ordem);

-- Cada foto pertence a uma cor (a galeria troca ao escolher a cor)
alter table produto_imagens
  add column if not exists cor_id uuid references produto_cores(id) on delete cascade;
create index if not exists produto_imagens_cor_idx on produto_imagens (cor_id, ordem);

-- ---------- cor_tamanhos ("Único" ou 33 a 45) ------------------------
create table if not exists cor_tamanhos (
  cor_id   uuid not null references produto_cores(id) on delete cascade,
  tamanho  text not null check (tamanho in ('Único','33','34','35','36','37','38','39','40','41','42','43','44','45')),
  primary key (cor_id, tamanho)
);

-- ---------- solicitacoes (Atendimento Pendente) ----------------------
create table if not exists solicitacoes (
  id                uuid primary key default gen_random_uuid(),
  criado_em         timestamptz not null default now(),
  cliente_nome      text not null check (char_length(cliente_nome) between 2 and 80),
  cliente_telefone  text not null check (cliente_telefone ~ '^[0-9]{10,13}$'),
  produto_id        uuid references produtos(id) on delete set null,
  produto_nome      text not null,
  produto_foto      text,
  cor               text not null,
  tamanho           text not null,
  status            status_solicitacao not null default 'pendente',
  atualizado_em     timestamptz not null default now()
);
create index if not exists solicitacoes_data_idx on solicitacoes (criado_em desc);
create index if not exists solicitacoes_telefone_idx on solicitacoes (cliente_telefone, criado_em desc);
drop trigger if exists solicitacoes_atualizado on solicitacoes;
create trigger solicitacoes_atualizado before update on solicitacoes
  for each row execute function set_atualizado_em();

-- ---------- unidades (ELITE I e ELITE II) ----------------------------
create table if not exists unidades (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null unique,
  whatsapp   text check (whatsapp is null or whatsapp ~ '^[0-9]{12,13}$'),
  telefone   text,
  endereco   text,
  link_mapa  text,
  ordem      int not null default 0,
  ativo      boolean not null default true
);

-- =====================================================================
-- Regras de acesso (RLS)
-- Visitante: só lê o que está ativo. Equipe logada: tudo.
-- Solicitações são gravadas pelo servidor do site (chave secreta).
-- =====================================================================
alter table categorias       enable row level security;
alter table produtos         enable row level security;
alter table produto_imagens  enable row level security;
alter table produto_cores    enable row level security;
alter table cor_tamanhos     enable row level security;
alter table solicitacoes     enable row level security;
alter table unidades         enable row level security;

drop policy if exists "publico le categorias ativas" on categorias;
create policy "publico le categorias ativas" on categorias
  for select to anon using (ativo);

drop policy if exists "publico le produtos ativos" on produtos;
create policy "publico le produtos ativos" on produtos
  for select to anon using (ativo);

drop policy if exists "publico le imagens" on produto_imagens;
create policy "publico le imagens" on produto_imagens
  for select to anon using (exists (select 1 from produtos p where p.id = produto_id and p.ativo));

drop policy if exists "publico le cores" on produto_cores;
create policy "publico le cores" on produto_cores
  for select to anon using (exists (select 1 from produtos p where p.id = produto_id and p.ativo));

drop policy if exists "publico le tamanhos" on cor_tamanhos;
create policy "publico le tamanhos" on cor_tamanhos
  for select to anon using (exists (
    select 1 from produto_cores c join produtos p on p.id = c.produto_id
    where c.id = cor_id and p.ativo));

drop policy if exists "publico le unidades ativas" on unidades;
create policy "publico le unidades ativas" on unidades
  for select to anon using (ativo);

-- Equipe logada (painel, Fase 2): acesso total
do $$
declare t text;
begin
  foreach t in array array['categorias','produtos','produto_imagens','produto_cores','cor_tamanhos','solicitacoes','unidades'] loop
    execute format('drop policy if exists "equipe acesso total" on %I', t);
    execute format('create policy "equipe acesso total" on %I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- =====================================================================
-- Fotos: bucket público "produtos" (leitura pública, envio só da equipe)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('produtos', 'produtos', true, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public = true;

drop policy if exists "equipe envia fotos" on storage.objects;
create policy "equipe envia fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'produtos');

drop policy if exists "equipe altera fotos" on storage.objects;
create policy "equipe altera fotos" on storage.objects
  for update to authenticated using (bucket_id = 'produtos');

drop policy if exists "equipe apaga fotos" on storage.objects;
create policy "equipe apaga fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'produtos');

-- =====================================================================
-- Dados iniciais
-- =====================================================================
insert into categorias (nome, slug, ordem) values
  ('Sandálias', 'sandalias', 1),
  ('Rasteiras', 'rasteiras', 2),
  ('Tênis', 'tenis', 3),
  ('Mocassins', 'mocassins', 4),
  ('Sapatos Sociais', 'sapatos-sociais', 5),
  ('Botas', 'botas', 6),
  ('Bolsas', 'bolsas', 7)
on conflict (slug) do nothing;

insert into unidades (nome, whatsapp, ordem) values
  ('ELITE I',  '5516992791396', 1),   -- (16) 99279-1396
  ('ELITE II', '5516992277331', 2)    -- (16) 99227-7331
on conflict (nome) do update set whatsapp = coalesce(unidades.whatsapp, excluded.whatsapp);

-- =====================================================================
-- Permissões das tabelas (projetos novos do Supabase não liberam sozinhos).
-- As regras de linha (RLS) do schema.sql continuam valendo por cima disto:
-- o visitante só enxerga o que está ativo e nunca vê as solicitações.
-- =====================================================================
grant usage on schema public to anon, authenticated, service_role;

-- Visitante: só leitura do catálogo e das unidades
grant select on categorias, produtos, produto_imagens, produto_cores, cor_tamanhos, unidades to anon;

-- Equipe logada (painel): leitura e escrita em tudo
grant select, insert, update, delete on
  categorias, produtos, produto_imagens, produto_cores, cor_tamanhos, solicitacoes, unidades
  to authenticated;

-- Servidor do site (chave secreta): acesso total
grant all on
  categorias, produtos, produto_imagens, produto_cores, cor_tamanhos, solicitacoes, unidades
  to service_role;

-- Fase 2: leitura das fotos pela equipe (necessária para trocar/apagar fotos)
drop policy if exists "equipe le fotos" on storage.objects;
create policy "equipe le fotos" on storage.objects
  for select to authenticated using (bucket_id = 'produtos');
