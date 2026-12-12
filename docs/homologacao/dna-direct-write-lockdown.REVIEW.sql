-- REVIEW ONLY: fail-closed temporary DNA maintenance policy.
-- Do not apply to production until a tested, authorized import endpoint replaces
-- direct POST from the app, and a backup/rollback and coordinated cutover exist.
-- This deliberately disables even new profile insertion for API roles.
BEGIN;
LOCK TABLE public.dna_profiles IN SHARE ROW EXCLUSIVE MODE;
ALTER TABLE public.dna_profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS dna_profiles_insert_authenticated ON public.dna_profiles;
DROP POLICY IF EXISTS dna_profiles_update_authenticated ON public.dna_profiles;
DROP POLICY IF EXISTS dna_profiles_delete_authenticated ON public.dna_profiles;
-- RLS alone does not protect TRUNCATE or a BYPASSRLS service role.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, TRIGGER, REFERENCES
  ON TABLE public.dna_profiles FROM PUBLIC, anon, authenticated, service_role;
-- Fail if privileges are inherited from a different role or granted on columns.
DO $$
DECLARE r text;
BEGIN
  FOREACH r IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
    IF has_any_column_privilege(r,'public.dna_profiles','INSERT')
      OR has_any_column_privilege(r,'public.dna_profiles','UPDATE')
      OR has_table_privilege(r,'public.dna_profiles','DELETE')
      OR has_table_privilege(r,'public.dna_profiles','TRUNCATE')
      OR has_table_privilege(r,'public.dna_profiles','TRIGGER')
      OR has_any_column_privilege(r,'public.dna_profiles','REFERENCES') THEN
      RAISE EXCEPTION 'Residual direct DNA mutation privilege for %', r;
    END IF;
  END LOOP;
END $$;
COMMIT;
-- Preserve existing SELECT privileges and policies; no data is modified.
-- Review SECURITY DEFINER functions and other privileged access separately.
-- This is NOT the final application write architecture.
