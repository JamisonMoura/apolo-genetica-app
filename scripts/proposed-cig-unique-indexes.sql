-- PROPOSTA PARA BANCO ISOLADO. NÃO EXECUTAR EM PRODUÇÃO.
-- Falha atomicamente se existirem colisões históricas; não altera registros.
-- Além de índices únicos, protege o upsert concorrente do MESMO CIG com outra anilha.
begin;
create unique index dna_profiles_ring_suffix_unique on public.dna_profiles ((right(trim(data->>'ring'),6))) where trim(data->>'ring') ~ '[0-9]{6}$';
create unique index dna_profiles_cig_normalized_unique on public.dna_profiles ((lower(trim(cig))));
create function public.guard_dna_profile_identity() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
 if new.cig is null or trim(new.cig)='' or jsonb_typeof(new.data->'cig') is distinct from 'string'
    or jsonb_typeof(new.data->'ring') is distinct from 'string'
    or new.data->>'cig' is distinct from new.cig or coalesce(trim(new.data->>'ring'),'') !~ '[0-9]{6}
  raise exception using errcode='23514',message='Identificação molecular inválida';
 end if;
 if tg_op='UPDATE' then
  if old.cig is distinct from new.cig or (coalesce(trim(old.data->>'ring'),'') ~ '[0-9]{6}$' and right(trim(old.data->>'ring'),6) is distinct from right(trim(new.data->>'ring'),6)) then
   raise exception using errcode='23505',message='CIG já associado a outra identificação';
  end if;
 end if;
 return new;
end;
$$;
create trigger guard_dna_profile_identity before insert or update on public.dna_profiles for each row execute function public.guard_dna_profile_identity();
commit;
 then
  raise exception using errcode='23514',message='Identificação molecular inválida';
 end if;
 if tg_op='UPDATE' then
  if old.cig is distinct from new.cig or (coalesce(trim(old.data->>'ring'),'') ~ '[0-9]{6}$' and right(trim(old.data->>'ring'),6) is distinct from right(trim(new.data->>'ring'),6)) then
   raise exception using errcode='23505',message='CIG já associado a outra identificação';
  end if;
 end if;
 return new;
end;
$$;
create trigger guard_dna_profile_identity before insert or update on public.dna_profiles for each row execute function public.guard_dna_profile_identity();
commit;
