-- SOMENTE LEITURA. Não compara os certificados originais nem altera os registros.
-- A classificação técnica reproduz as regras de app/cig-validation.ts.
begin transaction read only;
with
markers(m) as (values ('Oa2'),('Oa7'),('Oa26'),('Oa35'),('UN5'),('UN7'),('UN10'),('UN13'),('UN14'),('UN15'),('UN19'),('UN21'),('UN30'),('UN34'),('UN38')),
profiles as (
 select cig as id, data::jsonb as d,
   substring(btrim(data->>'ring') from '[0-9]{6}$') as suffix,
   lower(btrim(data->>'cig')) as normalized_cig
 from public.dna_profiles
),
ring_counts as (select suffix,count(*) as n from profiles where suffix is not null group by suffix),
cig_counts as (select normalized_cig,count(*) as n from profiles where normalized_cig is not null group by normalized_cig),
loci as (
 select p.id,m,p.d->'alleles'->m as pair,p.d->'review'->m as review
 from profiles p cross join markers
),
locus_checks as (
 select id,m,review->>'status' as review_status,
 case
 when jsonb_typeof(pair) is distinct from 'array' then 'alelos_ausentes_ou_invalidos'
 when jsonb_array_length(pair)<>2 then 'par_invalido'
 when jsonb_typeof(pair->0) is distinct from 'string' or jsonb_typeof(pair->1) is distinct from 'string'
   or pair->>0 !~ '^([0-9]{0,2}[1-9][0-9]{0,2}|)$' or pair->>1 !~ '^([0-9]{0,2}[1-9][0-9]{0,2}|)$'
   or length(pair->>0)>3 or length(pair->>1)>3 then 'alelo_invalido'
 when jsonb_typeof(review) is distinct from 'object'
   or review->>'snapshot' is distinct from replace(pair::text,', ', ',')
   or coalesce(review->>'status','') not in ('confirmed','inconclusive') then 'revisao_pendente_ou_desatualizada'
 when review->>'status'='confirmed' and (pair->>0='' or pair->>1='') then 'par_confirmado_incompleto'
 when review->>'status'='inconclusive' and (jsonb_typeof(review->'reason') is distinct from 'string' or btrim(coalesce(review->>'reason',''))='') then 'inconclusivo_sem_justificativa'
 else null end as issue
 from loci
),
profile_checks as (
 select p.id,p.suffix,
 array_remove(array[
 case when jsonb_typeof(d->'cig') is distinct from 'string' or coalesce(btrim(d->>'cig'),'')='' or p.id is distinct from d->>'cig' then 'cig_invalido_ou_divergente' end,
 case when jsonb_typeof(d->'name') is distinct from 'string' or coalesce(btrim(d->>'name'),'')='' then 'nome_ausente' end,
 case when jsonb_typeof(d->'ring') is distinct from 'string' or p.suffix is null then 'anilha_invalida' end,
 case when d ? 'sourceRing' and (jsonb_typeof(d->'sourceRing') is distinct from 'string' or substring(btrim(d->>'sourceRing') from '[0-9]{6}$') is null or substring(btrim(d->>'sourceRing') from '[0-9]{6}$') is distinct from p.suffix) then 'certificado_divergente_ou_sem_anilha' end,
 case when (select count(*) from jsonb_object_keys(case when jsonb_typeof(d->'alleles')='object' then d->'alleles' else '{}'::jsonb end))<>15 then 'quantidade_de_marcadores_invalida' end,
 case when (select count(*) from jsonb_object_keys(case when jsonb_typeof(d->'review')='object' then d->'review' else '{}'::jsonb end))<>15 then 'quantidade_de_revisoes_invalida' end,
 case when r.n>1 then 'colisao_anilha' end,
 case when c.n>1 then 'colisao_cig' end
 ],null) as issues,
 (select count(*) from locus_checks l where l.id=p.id and l.issue is not null) as invalid_loci,
 (select count(*) from locus_checks l where l.id=p.id and l.issue is null and l.review_status='inconclusive') as inconclusive_loci
 from profiles p left join ring_counts r using(suffix) left join cig_counts c using(normalized_cig)
),
classified as (
 select *,case when cardinality(issues)>0 or invalid_loci>0 then 'pending'
 when inconclusive_loci>0 then 'inconclusive' else 'confirmed' end as technical_status from profile_checks
)
select jsonb_build_object(
 'total',count(*),
 'confirmed',count(*) filter(where technical_status='confirmed'),
 'pending',count(*) filter(where technical_status='pending'),
 'inconclusive',count(*) filter(where technical_status='inconclusive'),
 'profile_issues',coalesce((select jsonb_agg(jsonb_build_object('cig',id,'suffix',suffix,'issues',issues,'status',technical_status) order by id) from classified where cardinality(issues)>0),'[]'::jsonb),
 'locus_issues',coalesce((select jsonb_agg(jsonb_build_object('cig',id,'marker',m,'issue',issue) order by id,m) from locus_checks where issue is not null),'[]'::jsonb),
 'declared_inconclusive',coalesce((select jsonb_agg(jsonb_build_object('cig',id,'marker',m) order by id,m) from locus_checks where issue is null and review_status='inconclusive'),'[]'::jsonb),
 'certificate_comparison_performed',false
) as audit from classified;
rollback;
