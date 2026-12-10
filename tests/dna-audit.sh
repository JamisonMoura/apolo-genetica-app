#!/usr/bin/env bash
# Test fixture only: fixed loopback PostgreSQL service and disposable CI database.
set -euo pipefail
export PGPASSWORD=apolo_test_only
PSQL=(psql -X -h 127.0.0.1 -p 5432 -U apolo_test -v ON_ERROR_STOP=1)
"${PSQL[@]}" -d apolo_ci_test -c 'create database apolo_audit_test;'
"${PSQL[@]}" -d apolo_audit_test <<'SQL'
create table public.dna_profiles(cig text primary key,data jsonb not null);
with markers(m) as (values ('Oa2'),('Oa7'),('Oa26'),('Oa35'),('UN5'),('UN7'),('UN10'),('UN13'),('UN14'),('UN15'),('UN19'),('UN21'),('UN30'),('UN34'),('UN38')),
template as (
 select jsonb_object_agg(m,'["120","122"]'::jsonb) as alleles,
 jsonb_object_agg(m,jsonb_build_object('status','confirmed','snapshot','["120","122"]')) as review from markers
)
insert into public.dna_profiles
select id,jsonb_build_object('cig',id,'name','Synthetic bird','ring',ring,'alleles',alleles,'review',review)
from template cross join (values ('OK','000001'),('INC','000002'),('STALE','000003'),('ZERO','000004'),('LEGACY','000005'),('DUP1','000006'),('DUP2','RJ 000006'),('SOURCE','000007'),('CASE','000008'),('case','000009'),('BAD','000010'),('EMPTY','000011')) as f(id,ring);
update public.dna_profiles set data=jsonb_set(data,'{review,UN38}','{"status":"inconclusive","snapshot":"[\"120\",\"122\"]","reason":"Synthetic inconclusive"}') where cig='INC';
update public.dna_profiles set data=jsonb_set(data,'{alleles,UN38}','["120","124"]') where cig='STALE';
update public.dna_profiles set data=jsonb_set(data,'{alleles,UN38}','["0","122"]') where cig='ZERO';
update public.dna_profiles set data=data-'review' where cig='LEGACY';
update public.dna_profiles set data=data||'{"sourceRing":"999999"}' where cig='SOURCE';
update public.dna_profiles set data=jsonb_set(data,'{alleles,UN38}','{}') where cig='BAD';
update public.dna_profiles set data=jsonb_set(jsonb_set(data,'{alleles,UN38}','["","122"]'),'{review,UN38,snapshot}',to_jsonb('["","122"]'::text)) where cig='EMPTY';
SQL
before=$("${PSQL[@]}" -d apolo_audit_test -qAtc "select md5(string_agg(cig||data::text,',' order by cig)) from public.dna_profiles")
"${PSQL[@]}" -d apolo_audit_test -qAt -f scripts/audit-cigs-readonly.sql > /tmp/apolo-audit-test.json
after=$("${PSQL[@]}" -d apolo_audit_test -qAtc "select md5(string_agg(cig||data::text,',' order by cig)) from public.dna_profiles")
[[ "$before" == "$after" ]]
python3 - <<'PY'
import json
with open('/tmp/apolo-audit-test.json') as f: a=json.load(f)
assert (a['total'],a['confirmed'],a['inconclusive'],a['pending']) == (12,1,1,10), a
assert not a['certificate_comparison_performed']
p={x['cig']:x['issues'] for x in a['profile_issues']}
l={(x['cig'],x['marker']):x['issue'] for x in a['locus_issues']}
assert 'colisao_anilha' in p['DUP1'] and 'colisao_anilha' in p['DUP2']
assert 'colisao_cig' in p['CASE'] and 'colisao_cig' in p['case']
assert 'certificado_divergente_ou_sem_anilha' in p['SOURCE']
assert 'quantidade_de_revisoes_invalida' in p['LEGACY']
assert l['STALE','UN38']=='revisao_pendente_ou_desatualizada'
assert l['ZERO','UN38']=='alelo_invalido'
assert l['BAD','UN38']=='alelos_ausentes_ou_invalidos'
assert l['EMPTY','UN38']=='par_confirmado_incompleto'
assert a['declared_inconclusive']==[{'cig':'INC','marker':'UN38'}]
print('Audit classification and unchanged-data fingerprint passed on 12 synthetic profiles.')
PY
