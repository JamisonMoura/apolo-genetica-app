-- PROPOSTA PARA BANCO ISOLADO. NÃO EXECUTAR EM PRODUÇÃO.
-- Falha atomicamente se existirem colisões históricas; não altera registros.
begin;
create unique index dna_profiles_ring_suffix_unique on public.dna_profiles ((right(trim(data->>'ring'),6))) where trim(data->>'ring') ~ '[0-9]{6}$';
create unique index dna_profiles_cig_normalized_unique on public.dna_profiles ((lower(trim(cig))));
commit;
