-- Read-only preflight for normalized identity constraints; never repair records here.
WITH p AS (
 SELECT cig, data,
   lower(btrim(cig)) AS cig_key,
   substring(btrim(data->>'ring') from '[0-9]{6}$') AS ring_key,
   upper(nullif(btrim(data->>'sample'),'')) AS sample_key
 FROM public.dna_profiles
), keys AS (
 SELECT 'cig' AS kind,cig_key AS k FROM p
 UNION ALL SELECT 'ring_suffix',ring_key FROM p
 UNION ALL SELECT 'sample',sample_key FROM p
), dup AS (
 SELECT kind,k,count(*) AS n FROM keys
 WHERE nullif(k,'') IS NOT NULL GROUP BY kind,k HAVING count(*)>1
), marker_names AS (
 SELECT unnest(ARRAY['Oa2','Oa7','Oa26','Oa35','UN5','UN7','UN10','UN13','UN14','UN15','UN19','UN21','UN30','UN34','UN38']) AS marker
), checks AS (
 SELECT 'blank_cig' AS check_name,count(*) AS issues FROM p WHERE nullif(cig_key,'') IS NULL
 UNION ALL SELECT 'inconsistent_json_cig',count(*) FROM p WHERE data->>'cig' IS DISTINCT FROM cig
 UNION ALL SELECT 'missing_valid_ring_suffix',count(*) FROM p WHERE ring_key IS NULL
 UNION ALL SELECT 'suffix_only_ring',count(*) FROM p WHERE btrim(data->>'ring') ~ '^[0-9]{6}$'
 UNION ALL SELECT 'missing_sample',count(*) FROM p WHERE sample_key IS NULL
 UNION ALL SELECT 'duplicate_cig_groups',count(*) FROM dup WHERE kind='cig'
 UNION ALL SELECT 'duplicate_ring_suffix_groups',count(*) FROM dup WHERE kind='ring_suffix'
 UNION ALL SELECT 'duplicate_sample_groups',count(*) FROM dup WHERE kind='sample'
 UNION ALL SELECT 'missing_review_object',count(*) FROM p WHERE coalesce(jsonb_typeof(data->'review'),'') <> 'object'
 UNION ALL SELECT 'missing_marker_review',count(*) FROM p WHERE EXISTS (SELECT 1 FROM marker_names m WHERE coalesce(jsonb_typeof(data->'review'->m.marker),'') <> 'object')
)
SELECT check_name,issues, bool_and(issues=0) OVER () AS preflight_passed
FROM checks ORDER BY check_name;
-- A zero issue count is necessary, not sufficient: documentary identity,
-- allele validity, review snapshots, authorization and concurrent writes
-- must be verified separately. Never normalize or merge ambiguous records
-- automatically. Run before planning normalized unique constraints.
