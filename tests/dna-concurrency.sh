#!/usr/bin/env bash
# Exclusivamente serviço PostgreSQL descartável do GitHub Actions.
set -euo pipefail
export PGPASSWORD=apolo_test_only
PSQL=(psql -X -h 127.0.0.1 -p 5432 -U apolo_test -d apolo_ci_test -v ON_ERROR_STOP=1)
"${PSQL[@]}" -c 'create table public.dna_profiles(cig text primary key,data jsonb not null,updated_at timestamptz default now());'
"${PSQL[@]}" -f scripts/proposed-cig-unique-indexes.sql
one_winner() {
 local sql1="$1" sql2="$2"
 set +e
 "${PSQL[@]}" -c "begin; $sql1; select pg_sleep(2); commit;" > /tmp/apolo-first.log 2>&1 &
 local pid1=$!
 sleep 0.3
 "${PSQL[@]}" -c "$sql2" > /tmp/apolo-second.log 2>&1 &
 local pid2=$!
 wait "$pid1"; local first=$?
 wait "$pid2"; local second=$?
 set -e
 cat /tmp/apolo-first.log /tmp/apolo-second.log
 if ! { [[ "$first" == 0 && "$second" != 0 ]] || [[ "$first" != 0 && "$second" == 0 ]]; }; then
   echo "Expected exactly one successful concurrent write"; exit 1
 fi
 grep -E 'duplicate key|outra identificação' /tmp/apolo-first.log /tmp/apolo-second.log
}
one_winner "insert into public.dna_profiles(cig,data) values ('A','{\"cig\":\"A\",\"ring\":\"SP 000123\"}')" "insert into public.dna_profiles(cig,data) values ('B','{\"cig\":\"B\",\"ring\":\"RJ 000123\"}')"
[[ "$("${PSQL[@]}" -Atc "select count(*) from public.dna_profiles where right(data->>'ring',6)='000123'")" == 1 ]]
one_winner "insert into public.dna_profiles(cig,data) values ('C','{\"cig\":\"C\",\"ring\":\"000124\"}') on conflict(cig) do update set data=excluded.data" "insert into public.dna_profiles(cig,data) values ('C','{\"cig\":\"C\",\"ring\":\"000125\"}') on conflict(cig) do update set data=excluded.data"
[[ "$("${PSQL[@]}" -Atc "select count(*) from public.dna_profiles where cig='C'")" == 1 ]]
# Repeated same identity is allowed; invalid or conflicting identity is not.
"${PSQL[@]}" -c "update public.dna_profiles set data=data || '{\"notes\":\"same identity\"}' where cig='C';"

# Normalized CIG collisions also need exactly one winner, even with distinct rings.
one_winner "insert into public.dna_profiles(cig,data) values ('Case-D','{\"cig\":\"Case-D\",\"ring\":\"000126\"}')" "insert into public.dna_profiles(cig,data) values ('case-d','{\"cig\":\"case-d\",\"ring\":\"000127\"}')"
[[ "$("${PSQL[@]}" -Atc "select count(*) from public.dna_profiles where lower(cig)='case-d'")" == 1 ]]
# JSON numbers can lose leading zeros. Reject numeric CIGs and rings at the DB boundary.
reject_identity() {
 if "${PSQL[@]}" -c "$1" > /tmp/apolo-invalid.log 2>&1; then
   echo "Expected invalid identity to be rejected"; exit 1
 fi
 grep -F 'Identificação molecular inválida' /tmp/apolo-invalid.log
}
reject_identity "insert into public.dna_profiles(cig,data) values ('NUMR','{\"cig\":\"NUMR\",\"ring\":123456}')"
reject_identity "insert into public.dna_profiles(cig,data) values ('123456','{\"cig\":123456,\"ring\":\"123457\"}')"
"${PSQL[@]}" -c "insert into public.dna_profiles(cig,data) values ('TEXT','{\"cig\":\"TEXT\",\"ring\":\"123458\"}')"
reject_identity "update public.dna_profiles set data=data || '{\"ring\":123458}' where cig='TEXT'"
[[ "$("${PSQL[@]}" -Atc "select jsonb_typeof(data->'ring') from public.dna_profiles where cig='TEXT'")" == string ]]
echo "Concurrent insert and upsert invariants passed in disposable PostgreSQL."
