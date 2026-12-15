-- Read-only release gate. No DDL, DML, or access to genetic data.
-- Run with an authorized database administrator in each target environment.
-- A false result for any check blocks release. This is deliberately conservative:
-- even conditional client write grants must be removed before release; use a
-- separately authenticated and authorized server-side audited workflow instead.
WITH t AS (
  SELECT to_regclass('public.dna_profiles') AS oid
), checks AS (
  SELECT 'dna_profiles_exists' AS check_name, oid IS NOT NULL AS passed FROM t
  UNION ALL
  SELECT 'rls_enabled', COALESCE((SELECT relrowsecurity FROM pg_class WHERE oid=t.oid),false) FROM t
  UNION ALL
  SELECT 'rls_forced_or_no_api_role_owns_table', COALESCE((SELECT c.relforcerowsecurity OR NOT EXISTS (SELECT 1 FROM pg_roles r WHERE r.rolname IN ('anon','authenticated','service_role') AND pg_has_role(r.oid,c.relowner,'MEMBER')) FROM pg_class c WHERE c.oid=t.oid),false) FROM t
  UNION ALL
  SELECT role_name || '_no_direct_' || lower(privilege),
         COALESCE(NOT has_table_privilege(role_name,oid,privilege),false)
  FROM t CROSS JOIN (VALUES ('anon'),('authenticated'),('service_role'),('service_role')) AS roles(role_name)
  CROSS JOIN (VALUES ('INSERT'),('UPDATE'),('DELETE'),('TRUNCATE'),('TRIGGER'),('REFERENCES')) AS privileges(privilege)
  UNION ALL
  SELECT role_name || '_no_column_' || lower(privilege),
         COALESCE(NOT has_any_column_privilege(role_name,oid,privilege),false)
  FROM t CROSS JOIN (VALUES ('anon'),('authenticated')) AS roles(role_name)
  CROSS JOIN (VALUES ('INSERT'),('UPDATE'),('REFERENCES')) AS privileges(privilege)
)
SELECT check_name, passed, bool_and(passed) OVER () AS permissions_gate_passed
FROM checks ORDER BY check_name;
-- Passing this gate alone does NOT establish complete security.
-- Verify the server endpoint's identity/authorization, normalized unique
-- constraints, audited conditional transactions, RPC grants, concurrency,
-- and direct REST requests with anon and authenticated test identities in
-- an isolated database. Do not run write probes against production.
-- 2026-12-15 observation: production RLS was enabled, but authenticated
-- had INSERT/UPDATE/DELETE grants and permissive policies; only the raw CIG
-- primary key index was present. No changes were made to production.
