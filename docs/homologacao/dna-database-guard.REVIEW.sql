-- HOMOLOGATION REVIEW ONLY. Do not run against production.
-- Proposed constraints and operator-only compare-and-swap correction routine.
-- Requires isolated PostgreSQL/Supabase test, verified backup, certificate evidence,
-- review of all legacy identities, and coordinated API cutover before application.
-- No existing record is rewritten by the index statements. Conflicts abort.
BEGIN;
LOCK TABLE public.dna_profiles IN SHARE ROW EXCLUSIVE MODE;

-- Retain legacy rings without a literal six-digit suffix; do not invent padding.
-- These records require documentary identity review before any new association.
CREATE UNIQUE INDEX apolo_dna_cig_normalized_uq
  ON public.dna_profiles ((lower(btrim(cig))));
-- Temporary conservative quarantine index, NOT a universal identity rule.
-- Do not apply until legitimate historical suffix collisions have a separate identity model.
CREATE UNIQUE INDEX apolo_dna_literal_suffix_uq
  ON public.dna_profiles ((right(btrim(data->>'ring'), 6)))
  WHERE btrim(data->>'ring') ~ '[0-9]{6}$';
CREATE UNIQUE INDEX apolo_dna_sample_normalized_uq
  ON public.dna_profiles ((upper(btrim(data->>'sample'))))
  WHERE coalesce(btrim(data->>'sample'), '') <> '';

-- Dedicated DNA audit: the shared public.audit_log accepts client inserts.
-- Keep this evidence out of PostgREST's public schema and do not change
-- the shared audit table used by other application features.
CREATE SCHEMA apolo_dna_private;
REVOKE ALL ON SCHEMA apolo_dna_private FROM PUBLIC, anon, authenticated, service_role;
CREATE TABLE apolo_dna_private.correction_audit (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  bird_name text,
  action text NOT NULL CHECK (action = 'DNA_CERTIFICATE_CORRECTION'),
  old_data jsonb NOT NULL,
  new_data jsonb NOT NULL,
  user_id uuid,
  operator_role text NOT NULL DEFAULT current_user,
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE apolo_dna_private.correction_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE apolo_dna_private.correction_audit FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA apolo_dna_private FROM PUBLIC, anon, authenticated, service_role;
DO $audit_privileges$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
    IF has_schema_privilege(r,'apolo_dna_private','USAGE')
      OR has_schema_privilege(r,'apolo_dna_private','CREATE')
      OR has_any_column_privilege(r,'apolo_dna_private.correction_audit','SELECT')
      OR has_any_column_privilege(r,'apolo_dna_private.correction_audit','INSERT')
      OR has_any_column_privilege(r,'apolo_dna_private.correction_audit','UPDATE')
      OR has_table_privilege(r,'apolo_dna_private.correction_audit','DELETE')
      OR has_table_privilege(r,'apolo_dna_private.correction_audit','TRUNCATE')
      OR has_table_privilege(r,'apolo_dna_private.correction_audit','TRIGGER')
      OR has_any_column_privilege(r,'apolo_dna_private.correction_audit','REFERENCES') THEN
      RAISE EXCEPTION 'Residual private audit privilege for %', r;
    END IF;
  END LOOP;
END $audit_privileges$;

-- Restrict the function to the database operator. This is NOT an app endpoint.
-- Exact old row (including timestamp) and certificate evidence are required.
-- Identity-changing corrections are intentionally excluded from this routine.
CREATE FUNCTION public.apolo_correct_dna_reviewed(
  p_cig text, p_expected_row jsonb, p_new_data jsonb,
  p_certificate_sha256 text, p_certificate_page integer, p_reason text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, public
AS $$
DECLARE
  previous public.dna_profiles%ROWTYPE;
  updated public.dna_profiles%ROWTYPE;
  marker text;
  pair jsonb;
  review jsonb;
  a jsonb;
  markers text[] := ARRAY['Oa2','Oa7','Oa26','Oa35','UN5','UN7','UN10','UN13','UN14','UN15','UN19','UN21','UN30','UN34','UN38'];
BEGIN
  IF p_certificate_sha256 IS NULL OR p_certificate_sha256 !~ '^[a-f0-9]{64}$'
      OR p_certificate_page IS NULL OR p_certificate_page < 1
      OR coalesce(btrim(p_reason),'') = '' THEN
    RAISE EXCEPTION 'Documentary evidence required' USING ERRCODE='22023';
  END IF;
  SELECT * INTO STRICT previous FROM public.dna_profiles WHERE cig=p_cig FOR UPDATE;
  IF p_expected_row IS NULL OR to_jsonb(previous) IS DISTINCT FROM p_expected_row THEN
    RAISE EXCEPTION 'Stale snapshot; review current row again' USING ERRCODE='40001';
  END IF;
  IF jsonb_typeof(p_new_data) IS DISTINCT FROM 'object'
    OR p_new_data->>'cig' IS DISTINCT FROM p_cig
    OR p_new_data->>'ring' IS DISTINCT FROM previous.data->>'ring'
    OR p_new_data->>'sample' IS DISTINCT FROM previous.data->>'sample'
    OR p_new_data->>'name' IS DISTINCT FROM previous.data->>'name'
    OR coalesce(btrim(p_new_data->>'ring'),'')=''
    OR coalesce(btrim(p_new_data->>'sample'),'')='' THEN
    RAISE EXCEPTION 'Identity change or missing identity; quarantine' USING ERRCODE='22023';
  END IF;
  -- This routine is only for molecular corrections, not changes to unrelated metadata.
  IF (p_new_data - 'alleles' - 'review') IS DISTINCT FROM
     (previous.data - 'alleles' - 'review') THEN
    RAISE EXCEPTION 'Non-molecular metadata changed; quarantine' USING ERRCODE='22023';
  END IF;
  IF jsonb_typeof(p_new_data->'alleles') IS DISTINCT FROM 'object'
    OR jsonb_typeof(p_new_data->'review') IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'Missing markers or review' USING ERRCODE='22023';
  END IF;
  IF (SELECT count(*) FROM jsonb_object_keys(p_new_data->'alleles'))<>15
    OR (SELECT count(*) FROM jsonb_object_keys(p_new_data->'review'))<>15 THEN
    RAISE EXCEPTION 'Exactly 15 markers required' USING ERRCODE='22023';
  END IF;
  FOREACH marker IN ARRAY markers LOOP
    pair := p_new_data->'alleles'->marker;
    review := p_new_data->'review'->marker;
    IF jsonb_typeof(pair) IS DISTINCT FROM 'array'
      OR jsonb_typeof(review) IS DISTINCT FROM 'object' THEN
      RAISE EXCEPTION 'Invalid marker: %',marker USING ERRCODE='22023';
    END IF;
    IF jsonb_array_length(pair)<>2 OR review->>'status' IS NULL
      OR review->>'status' NOT IN ('confirmed','inconclusive')
      OR jsonb_typeof(review->'snapshot') IS DISTINCT FROM 'string' OR (review->>'snapshot')::jsonb IS DISTINCT FROM pair THEN
      RAISE EXCEPTION 'Invalid or stale review: %',marker USING ERRCODE='22023';
    END IF;
    FOR a IN SELECT value FROM jsonb_array_elements(pair) LOOP
      IF jsonb_typeof(a) IS DISTINCT FROM 'string' THEN
        RAISE EXCEPTION 'Invalid allele: %',marker USING ERRCODE='22023';
      END IF;
      IF a#>>'{}' = '' THEN
        IF review->>'status'='confirmed' THEN
          RAISE EXCEPTION 'Incomplete confirmed marker: %',marker USING ERRCODE='22023';
        END IF;
      ELSIF a#>>'{}' !~ '^[0-9]{1,3}$' OR a#>>'{}' ~ '^0+$' THEN
        RAISE EXCEPTION 'Invalid allele: %',marker USING ERRCODE='22023';
      END IF;
    END LOOP;
    IF review->>'status'='inconclusive' AND coalesce(btrim(review->>'reason'),'')='' THEN
      RAISE EXCEPTION 'Inconclusive marker needs reason: %',marker USING ERRCODE='22023';
    END IF;
  END LOOP;
  IF previous.data=p_new_data THEN
    RAISE EXCEPTION 'No change; do not create misleading audit entry' USING ERRCODE='22023';
  END IF;
  UPDATE public.dna_profiles SET data=p_new_data, updated_at=clock_timestamp()
    WHERE cig=p_cig AND to_jsonb(dna_profiles)=p_expected_row
    RETURNING * INTO STRICT updated;
  INSERT INTO apolo_dna_private.correction_audit(bird_name, action, old_data, new_data, user_id)
    VALUES (previous.data->>'name','DNA_CERTIFICATE_CORRECTION',to_jsonb(previous),
      jsonb_build_object('row',to_jsonb(updated),'certificate_sha256',p_certificate_sha256,
        'page',p_certificate_page,'reason',p_reason),auth.uid());
  -- Audit failure rolls back the update. Caller must independently reread after commit.
  RETURN to_jsonb(updated);
END;
$$;
REVOKE ALL ON FUNCTION public.apolo_correct_dna_reviewed(text,jsonb,jsonb,text,integer,text)
  FROM PUBLIC, anon, authenticated, service_role;
COMMIT;

-- Known remaining gates: authenticated direct table writes and app upsert still
-- bypass this operator routine. Do not call this a complete access-control fix.
-- In staging, test two simultaneous inserts for each index, stale row rejection,
-- changed identity rejection, missing/incomplete marker rejection, audit failure
-- rollback, exact readback, and legacy rows unchanged. Separate user authorization
-- and application compare-and-swap integration are mandatory before production.
