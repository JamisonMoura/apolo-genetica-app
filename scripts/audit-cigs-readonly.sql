-- SOMENTE LEITURA. Executar antes de qualquer migração.
begin read only;
select count(*) as total,
 count(*) filter(where coalesce(trim(data->>'ring'),'') !~ '[0-9]{6}$') as anilha_invalida,
 count(*) filter(where not coalesce(data ? 'review',false)) as sem_revisao
from public.dna_profiles;
select right(trim(data->>'ring'),6) as final_anilha, count(*) as total, array_agg(cig order by cig) as cigs
from public.dna_profiles where trim(data->>'ring') ~ '[0-9]{6}$' group by 1 having count(*)>1;
select cig, m as marcador, data->'alleles'->m as alelos, data->'review'->m as revisao
from public.dna_profiles cross join unnest(array['Oa2','Oa7','Oa26','Oa35','UN5','UN7','UN10','UN13','UN14','UN15','UN19','UN21','UN30','UN34','UN38']) as t(m)
where coalesce(data->'alleles'->m->>0,'') !~ '^[0-9]{1,3}$' or coalesce(data->'alleles'->m->>1,'') !~ '^[0-9]{1,3}$' or coalesce(data->'review'->m->>'status','') <> 'confirmed';
rollback;
