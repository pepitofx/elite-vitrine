-- =====================================================================
-- Fase 2 (painel): a equipe logada precisa "enxergar" as fotos no Storage
-- para conseguir trocar e apagar fotos. Rode uma vez no SQL Editor.
-- =====================================================================
drop policy if exists "equipe le fotos" on storage.objects;
create policy "equipe le fotos" on storage.objects
  for select to authenticated using (bucket_id = 'produtos');
