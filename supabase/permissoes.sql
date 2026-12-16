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
