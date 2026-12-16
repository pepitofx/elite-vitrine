-- Produtos de DEMONSTRAÇÃO (opcional). Rode depois do schema.sql para testar a vitrine.
-- Para apagar depois: delete from produtos where slug in ('sandalia-salto-bloco-verona', 'rasteira-tranca-capri', 'mocassim-couro-firenze', 'tenis-casual-urban', 'bolsa-tiracolo-milano', 'bota-cano-curto-siena', 'sapato-social-oxford-lisboa');

with p as (
  insert into produtos (nome, slug, descricao, preco_centavos, preco_antigo_centavos, genero, categoria_id, lancamento, destaque, tipo_salto, ocasioes)
  values ('Sandália Salto Bloco Verona', 'sandalia-salto-bloco-verona', 'Salto bloco de 6 cm, confortável para o dia todo. Tiras finas em couro e palmilha macia.', 18990, 22990, 'feminino',
          (select id from categorias where slug = 'sandalias'), true, true,
          'medio', array['trabalho','festa']::text[])
  on conflict (slug) do nothing
  returning id
), imgs as (
  insert into produto_imagens (produto_id, caminho, ordem)
  select p.id, v.caminho, v.ordem from p, (values ('/demo/sandalia-salto-bloco-verona-1.svg', 0), ('/demo/sandalia-salto-bloco-verona-2.svg', 1), ('/demo/sandalia-salto-bloco-verona-detalhe.svg', 2)) as v(caminho, ordem)
  returning id, caminho
), cores as (
  insert into produto_cores (produto_id, nome, cor_hex, imagem_id, ordem)
  select p.id, v.nome, v.hex, (select id from imgs where caminho = v.img), v.ordem
  from p, (values ('Preto', '#1A1A1A', '/demo/sandalia-salto-bloco-verona-1.svg', 0), ('Nude', '#D9B99B', '/demo/sandalia-salto-bloco-verona-2.svg', 1)) as v(nome, hex, img, ordem)
  returning id, nome
)
insert into cor_tamanhos (cor_id, tamanho)
select cores.id, t.tamanho from cores join (values ('Preto', '34'), ('Preto', '35'), ('Preto', '36'), ('Preto', '37'), ('Preto', '38'), ('Preto', '39'), ('Nude', '33'), ('Nude', '34'), ('Nude', '35'), ('Nude', '36'), ('Nude', '37'), ('Nude', '38')) as t(cor, tamanho) on t.cor = cores.nome;

with p as (
  insert into produtos (nome, slug, descricao, preco_centavos, preco_antigo_centavos, genero, categoria_id, lancamento, destaque, tipo_salto, ocasioes)
  values ('Rasteira Trança Capri', 'rasteira-tranca-capri', null, 8990, null, 'feminino',
          (select id from categorias where slug = 'rasteiras'), true, false,
          'sem_salto', array['dia_a_dia']::text[])
  on conflict (slug) do nothing
  returning id
), imgs as (
  insert into produto_imagens (produto_id, caminho, ordem)
  select p.id, v.caminho, v.ordem from p, (values ('/demo/rasteira-tranca-capri-1.svg', 0), ('/demo/rasteira-tranca-capri-2.svg', 1), ('/demo/rasteira-tranca-capri-detalhe.svg', 2)) as v(caminho, ordem)
  returning id, caminho
), cores as (
  insert into produto_cores (produto_id, nome, cor_hex, imagem_id, ordem)
  select p.id, v.nome, v.hex, (select id from imgs where caminho = v.img), v.ordem
  from p, (values ('Caramelo', '#A0673A', '/demo/rasteira-tranca-capri-1.svg', 0), ('Branco', '#F4F1EC', '/demo/rasteira-tranca-capri-2.svg', 1)) as v(nome, hex, img, ordem)
  returning id, nome
)
insert into cor_tamanhos (cor_id, tamanho)
select cores.id, t.tamanho from cores join (values ('Caramelo', '34'), ('Caramelo', '35'), ('Caramelo', '36'), ('Caramelo', '37'), ('Caramelo', '38'), ('Caramelo', '39'), ('Branco', '35'), ('Branco', '36'), ('Branco', '37'), ('Branco', '38')) as t(cor, tamanho) on t.cor = cores.nome;

with p as (
  insert into produtos (nome, slug, descricao, preco_centavos, preco_antigo_centavos, genero, categoria_id, lancamento, destaque, tipo_salto, ocasioes)
  values ('Mocassim Couro Firenze', 'mocassim-couro-firenze', 'Couro legítimo com costura aparente e solado flexível.', 29990, null, 'masculino',
          (select id from categorias where slug = 'mocassins'), false, true,
          null, array['trabalho','dia_a_dia']::text[])
  on conflict (slug) do nothing
  returning id
), imgs as (
  insert into produto_imagens (produto_id, caminho, ordem)
  select p.id, v.caminho, v.ordem from p, (values ('/demo/mocassim-couro-firenze-1.svg', 0), ('/demo/mocassim-couro-firenze-2.svg', 1), ('/demo/mocassim-couro-firenze-detalhe.svg', 2)) as v(caminho, ordem)
  returning id, caminho
), cores as (
  insert into produto_cores (produto_id, nome, cor_hex, imagem_id, ordem)
  select p.id, v.nome, v.hex, (select id from imgs where caminho = v.img), v.ordem
  from p, (values ('Café', '#3B2A20', '/demo/mocassim-couro-firenze-1.svg', 0), ('Preto', '#1A1A1A', '/demo/mocassim-couro-firenze-2.svg', 1)) as v(nome, hex, img, ordem)
  returning id, nome
)
insert into cor_tamanhos (cor_id, tamanho)
select cores.id, t.tamanho from cores join (values ('Café', '38'), ('Café', '39'), ('Café', '40'), ('Café', '41'), ('Café', '42'), ('Café', '43'), ('Café', '44'), ('Preto', '39'), ('Preto', '40'), ('Preto', '41'), ('Preto', '42')) as t(cor, tamanho) on t.cor = cores.nome;

with p as (
  insert into produtos (nome, slug, descricao, preco_centavos, preco_antigo_centavos, genero, categoria_id, lancamento, destaque, tipo_salto, ocasioes)
  values ('Tênis Casual Urban', 'tenis-casual-urban', 'Cabedal em couro sintético, sola de borracha e palmilha anatômica.', 24990, null, 'unissex',
          (select id from categorias where slug = 'tenis'), true, false,
          null, array['dia_a_dia','esporte']::text[])
  on conflict (slug) do nothing
  returning id
), imgs as (
  insert into produto_imagens (produto_id, caminho, ordem)
  select p.id, v.caminho, v.ordem from p, (values ('/demo/tenis-casual-urban-1.svg', 0), ('/demo/tenis-casual-urban-2.svg', 1), ('/demo/tenis-casual-urban-detalhe.svg', 2)) as v(caminho, ordem)
  returning id, caminho
), cores as (
  insert into produto_cores (produto_id, nome, cor_hex, imagem_id, ordem)
  select p.id, v.nome, v.hex, (select id from imgs where caminho = v.img), v.ordem
  from p, (values ('Branco', '#F4F1EC', '/demo/tenis-casual-urban-1.svg', 0), ('Preto', '#1A1A1A', '/demo/tenis-casual-urban-2.svg', 1)) as v(nome, hex, img, ordem)
  returning id, nome
)
insert into cor_tamanhos (cor_id, tamanho)
select cores.id, t.tamanho from cores join (values ('Branco', '34'), ('Branco', '35'), ('Branco', '36'), ('Branco', '37'), ('Branco', '38'), ('Branco', '39'), ('Branco', '40'), ('Branco', '41'), ('Branco', '42'), ('Branco', '43'), ('Preto', '36'), ('Preto', '37'), ('Preto', '38'), ('Preto', '39'), ('Preto', '40'), ('Preto', '41'), ('Preto', '42'), ('Preto', '43'), ('Preto', '44')) as t(cor, tamanho) on t.cor = cores.nome;

with p as (
  insert into produtos (nome, slug, descricao, preco_centavos, preco_antigo_centavos, genero, categoria_id, lancamento, destaque, tipo_salto, ocasioes)
  values ('Bolsa Tiracolo Milano', 'bolsa-tiracolo-milano', 'Alça regulável, fecho magnético e bolso interno com zíper.', 21990, 25990, 'feminino',
          (select id from categorias where slug = 'bolsas'), false, true,
          null, array['dia_a_dia','trabalho']::text[])
  on conflict (slug) do nothing
  returning id
), imgs as (
  insert into produto_imagens (produto_id, caminho, ordem)
  select p.id, v.caminho, v.ordem from p, (values ('/demo/bolsa-tiracolo-milano-1.svg', 0), ('/demo/bolsa-tiracolo-milano-2.svg', 1), ('/demo/bolsa-tiracolo-milano-detalhe.svg', 2)) as v(caminho, ordem)
  returning id, caminho
), cores as (
  insert into produto_cores (produto_id, nome, cor_hex, imagem_id, ordem)
  select p.id, v.nome, v.hex, (select id from imgs where caminho = v.img), v.ordem
  from p, (values ('Preto', '#1A1A1A', '/demo/bolsa-tiracolo-milano-1.svg', 0), ('Caramelo', '#A0673A', '/demo/bolsa-tiracolo-milano-2.svg', 1)) as v(nome, hex, img, ordem)
  returning id, nome
)
insert into cor_tamanhos (cor_id, tamanho)
select cores.id, t.tamanho from cores join (values ('Preto', 'Único'), ('Caramelo', 'Único')) as t(cor, tamanho) on t.cor = cores.nome;

with p as (
  insert into produtos (nome, slug, descricao, preco_centavos, preco_antigo_centavos, genero, categoria_id, lancamento, destaque, tipo_salto, ocasioes)
  values ('Bota Cano Curto Siena', 'bota-cano-curto-siena', null, 34990, null, 'feminino',
          (select id from categorias where slug = 'botas'), false, false,
          'baixo', array['dia_a_dia','trabalho']::text[])
  on conflict (slug) do nothing
  returning id
), imgs as (
  insert into produto_imagens (produto_id, caminho, ordem)
  select p.id, v.caminho, v.ordem from p, (values ('/demo/bota-cano-curto-siena-1.svg', 0), ('/demo/bota-cano-curto-siena-detalhe.svg', 1)) as v(caminho, ordem)
  returning id, caminho
), cores as (
  insert into produto_cores (produto_id, nome, cor_hex, imagem_id, ordem)
  select p.id, v.nome, v.hex, (select id from imgs where caminho = v.img), v.ordem
  from p, (values ('Café', '#3B2A20', '/demo/bota-cano-curto-siena-1.svg', 0)) as v(nome, hex, img, ordem)
  returning id, nome
)
insert into cor_tamanhos (cor_id, tamanho)
select cores.id, t.tamanho from cores join (values ('Café', '34'), ('Café', '35'), ('Café', '36'), ('Café', '37'), ('Café', '38'), ('Café', '39')) as t(cor, tamanho) on t.cor = cores.nome;

with p as (
  insert into produtos (nome, slug, descricao, preco_centavos, preco_antigo_centavos, genero, categoria_id, lancamento, destaque, tipo_salto, ocasioes)
  values ('Sapato Social Oxford Lisboa', 'sapato-social-oxford-lisboa', 'Oxford clássico em couro, ideal para eventos e trabalho.', 32990, null, 'masculino',
          (select id from categorias where slug = 'sapatos-sociais'), false, false,
          null, array['trabalho','festa']::text[])
  on conflict (slug) do nothing
  returning id
), imgs as (
  insert into produto_imagens (produto_id, caminho, ordem)
  select p.id, v.caminho, v.ordem from p, (values ('/demo/sapato-social-oxford-lisboa-1.svg', 0), ('/demo/sapato-social-oxford-lisboa-detalhe.svg', 1)) as v(caminho, ordem)
  returning id, caminho
), cores as (
  insert into produto_cores (produto_id, nome, cor_hex, imagem_id, ordem)
  select p.id, v.nome, v.hex, (select id from imgs where caminho = v.img), v.ordem
  from p, (values ('Preto', '#1A1A1A', '/demo/sapato-social-oxford-lisboa-1.svg', 0)) as v(nome, hex, img, ordem)
  returning id, nome
)
insert into cor_tamanhos (cor_id, tamanho)
select cores.id, t.tamanho from cores join (values ('Preto', '38'), ('Preto', '39'), ('Preto', '40'), ('Preto', '41'), ('Preto', '42'), ('Preto', '43'), ('Preto', '44'), ('Preto', '45')) as t(cor, tamanho) on t.cor = cores.nome;
