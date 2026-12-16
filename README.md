# Elite Calçados & Bolsas — Vitrine Virtual

Site de vitrine (sem carrinho): catálogo, escolha de cor e tamanho, pedido de
"Verificar disponibilidade" e contato com ELITE I e ELITE II pelo WhatsApp.

## Ver o site no seu computador

1. Abra o PowerShell nesta pasta (`vitrine`).
2. Rode `npm run dev`.
3. Abra http://localhost:3000 no navegador.

Sem o Supabase configurado, o site mostra **produtos de demonstração**, e o
formulário de disponibilidade não grava nada.

## Ligar ao Supabase

1. Crie o projeto no Supabase (região São Paulo).
2. No **SQL Editor**, rode `supabase/schema.sql` (tabelas, regras de acesso e bucket de fotos).
3. Opcional: rode `supabase/demo.sql` para ter produtos de exemplo no banco.
4. Preencha o arquivo `.env.local` com os dados de **Project Settings → API Keys**
   (modelo em `.env.example`). Nunca envie esse arquivo para ninguém.
5. Pare e rode de novo `npm run dev`.

## Pastas principais

| Pasta | O que tem |
| --- | --- |
| `src/app` | Páginas: início, produtos, produto e a rota que grava as solicitações |
| `src/components` | Peças visuais (cabeçalho, cartões, galeria, formulários) |
| `src/lib` | Leitura do catálogo, formatação de preço e telefone, conexão com o Supabase |
| `supabase` | Scripts do banco de dados |
| `scripts/gerar-demo.mjs` | Gera as imagens e o SQL dos produtos de demonstração |
