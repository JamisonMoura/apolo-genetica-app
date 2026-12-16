-- REVIEW / READ ONLY. Execute as an authorized administrator.
-- Apolo is a private application: anonymous API roles should have no table
-- privileges. Signed-in clients should not have whole-table administrative
-- privileges. This is an additional gate, NOT a replacement for the DNA
-- direct-write lockdown gate, RLS tests, RPC authorization or physical tests.
-- No genetic records, credentials or user information are queried.
WITH target AS (
 SELECT c.oid, c.relname, c.relrowsecurity, c.relowner
 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
 WHERE n.nspname='public' AND c.relkind IN ('r','p')
), checks AS (
 SELECT relname AS table_name, 'rls_enabled' AS check_name, relrowsecurity AS passed FROM target
 UNION ALL
 SELECT relname, role_name || '_no_' || lower(privilege), NOT has_table_privilege(role_name,oid,privilege)
 FROM target CROSS JOIN (VALUES ('anon'),('authenticated')) r(role_name)
 CROSS JOIN (VALUES ('TRUNCATE'),('TRIGGER'),('REFERENCES')) p(privilege)
 UNION ALL
 SELECT relname, role_name || '_no_column_references', NOT has_any_column_privilege(role_name,oid,'REFERENCES')
 FROM target CROSS JOIN (VALUES ('anon'),('authenticated')) r(role_name)
 UNION ALL
 SELECT relname, 'anon_no_' || lower(privilege), NOT has_table_privilege('anon',oid,privilege)
 FROM target CROSS JOIN (VALUES ('SELECT'),('INSERT'),('UPDATE'),('DELETE')) p(privilege)
 UNION ALL
 SELECT relname, 'anon_no_column_' || lower(privilege), NOT has_any_column_privilege('anon',oid,privilege)
 FROM target CROSS JOIN (VALUES ('SELECT'),('INSERT'),('UPDATE')) p(privilege)
 UNION ALL
 SELECT relname, role_name || '_not_owner_member', NOT pg_has_role(role_name,relowner,'MEMBER')
 FROM target CROSS JOIN (VALUES ('anon'),('authenticated')) r(role_name)
)
SELECT table_name, count(*) AS checks, count(*) FILTER (WHERE NOT passed) AS failed,
 array_agg(check_name ORDER BY check_name) FILTER (WHERE NOT passed) AS failed_checks,
 bool_and(passed) AS table_gate_passed
FROM checks GROUP BY table_name ORDER BY table_name;

-- Empty output is NOT a pass. Verify all expected tables exist.
-- Also review any additional exposed schemas, roles with BYPASSRLS,
-- public functions, and inherited grants. RLS is not applied to TRUNCATE.
-- Existing grants alone do not demonstrate exploitation via PostgREST.
-- Do not issue direct mutation probes in production.
SELECT n.nspname AS schema_name,p.proname AS function_name,
 pg_get_function_identity_arguments(p.oid) AS identity_arguments,
 p.prosecdef AS security_definer,
 has_function_privilege('anon',p.oid,'EXECUTE') AS anon_execute,
 has_function_privilege('authenticated',p.oid,'EXECUTE') AS authenticated_execute
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' AND p.prokind IN ('f','p')
ORDER BY p.proname,identity_arguments;
