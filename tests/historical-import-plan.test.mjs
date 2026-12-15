import test from "node:test";
import assert from "node:assert/strict";
import {plan,readHistory} from "../scripts/plan-historical-import.mjs";
const marks=["Oa2","Oa7","Oa26","Oa35","UN5","UN7","UN10","UN13","UN14","UN15","UN19","UN21","UN30","UN34","UN38"];
const record=(id,ring,sample)=>({id,ring,sample,verified:true,alleles:Array.from({length:15},()=>["10","20"])});
const live=(r)=>({cig:"SYNTHETIC",data:{sample:r.sample,ring:r.ring,alleles:Object.fromEntries(marks.map((m,i)=>[m,r.alleles[i]])),review:{}}});
test("strict suffix candidates never authorize writes",()=>{
 const r=record(1,"AAA 000123","A");r.alleles[14]=["65","-"];
 const p=plan([r],[]);
 assert.equal(p.rows[0].status,"candidate_for_document_review");
 assert.deepEqual(p.rows[0].incomplete,["UN38"]);
 assert.equal(p.rows[0].writeAuthorized,false);
 assert.equal(p.documentReviewPerformed,false);
});
test("collision with different full rings and same six numerical digits is quarantined",()=>{
 const p=plan([record(1,"AAA 000123","A"),record(2,"BBB 000123","B")],[]);
 assert.equal(p.counts.quarantine,2);
 assert.ok(p.rows.every(r=>r.reasons.includes("historical_ring_collision")));
});
test("legacy split identifier is never padded or automatically imported",()=>{
 const p=plan([record(1,"JCG 09/10 123","A")],[]);
 assert.ok(p.rows[0].reasons.includes("no_literal_six_digit_suffix"));
 assert.equal(p.rows[0].status,"quarantine");
});
test("existing sample remains review only with all differences exposed",()=>{
 const r=record(1,"AAA 000123","A"),db=live(r);
 db.data.alleles.UN38=["65","130"];db.data.ring="BBB 000123";delete db.data.review;
 const row=plan([r],[db]).rows[0];
 assert.equal(row.status,"existing_review_only");
 assert.deepEqual(row.differences,["UN38"]);
 assert.ok(row.reasons.includes("live_full_ring_difference"));
 assert.ok(row.reasons.includes("live_review_missing"));
 assert.equal(row.writeAuthorized,false);
});
test("new sample cannot reuse live ring",()=>{
 const r=record(1,"AAA 000123","A");
 assert.ok(plan([r],[live(record(2,"BBB 000123","B"))]).rows[0].reasons.includes("live_ring_collision"));
});
test("duplicate sample and incomplete structural data fail closed",()=>{
 const a=record(1,"AAA 000123","A"),b=record(2,"BBB 000124","a");b.alleles.pop();
 const p=plan([a,b],[]);assert.equal(p.counts.quarantine,2);
 assert.ok(p.rows[1].reasons.includes("invalid_marker_structure"));
 assert.throws(()=>plan([a,a],[]),/Duplicate historical IDs/);
});
test("historical HTML is parsed as JSON, without running its scripts",()=>{
 const r=record(1,"AAA 000123","A");
 const html='<script>const initial={"records": '+JSON.stringify([r])+', "plant": []};</script>';
 assert.deepEqual(readHistory(html),[r]);
 assert.throws(()=>readHistory("<script>no data</script>"));
});

test("historical ambiguity and other unresolved documentary warnings never enter candidate queue",()=>{
 const a={...record(1,"AAA 000123","A"),warning:"Correspondência ambígua",verified:true};
 const b={...record(2,"AAA 000124","B"),warning:"Laudo de filiação; marcador ausente",verified:true};
 const c={...record(3,"AAA 000125","C"),warning:"  "};
 const p=plan([a,b,c],[]);
 assert.equal(p.counts.quarantine,2);
 assert.equal(p.counts.candidate_for_document_review,1);
 assert.equal(p.rows[0].historicalWarning,a.warning);
 assert.ok(p.rows.slice(0,2).every(r=>r.reasons.includes("historical_warning_requires_review")&&!r.writeAuthorized));
});

test("false, absent and string verification flags stay quarantined even with a valid ring and no warning",()=>{
 const a={...record(1,"AAA 000123","A"),verified:false};
 const b=record(2,"AAA 000124","B");delete b.verified;
 const c={...record(3,"AAA 000125","C"),verified:"true"};
 const d=record(4,"AAA 000126","D");
 const p=plan([a,b,c,d],[]);
 assert.equal(p.counts.quarantine,3);
 assert.equal(p.counts.candidate_for_document_review,1);
 assert.ok(p.rows.slice(0,3).every(r=>r.reasons.includes("historical_verification_not_confirmed")&&!r.writeAuthorized));
 assert.equal(p.rows[3].writeAuthorized,false);
});
test("a bare six-digit suffix cannot enter the candidate queue",()=>{
 const p=plan([record(1,"000123","A")],[]);
 assert.equal(p.rows[0].status,"quarantine");
 assert.ok(p.rows[0].reasons.includes("bare_suffix_not_full_identity"));
 assert.equal(p.rows[0].writeAuthorized,false);
});

test("homonyms across distinct samples require review, even with different rings",()=>{
 const a={...record(1,"AAA 000123","A"),name:"Ave Única",current:"Ave Única"};
 const b={...record(2,"BBB 000124","B"),name:"Outra Ave",current:" ave unica "};
 const p=plan([a,b],[]);
 assert.equal(p.counts.quarantine,2);
 assert.ok(p.rows.every(r=>r.reasons.includes("historical_name_collision")&&!r.writeAuthorized));
 assert.ok(p.rows[1].reasons.includes("historical_name_alias_requires_review"));
});
test("aliases without a collision still require documentary review",()=>{
 const p=plan([{...record(1,"AAA 000123","A"),name:"Antigo",current:"Novo"}],[]);
 assert.equal(p.rows[0].status,"quarantine");
 assert.ok(p.rows[0].reasons.includes("historical_name_alias_requires_review"));
});
test("placeholder names are not identities; case and diacritics alone are not aliases",()=>{
 const a={...record(1,"AAA 000123","A"),name:"Não informado",current:""};
 const b={...record(2,"BBB 000124","B"),name:"NAO INFORMADO",current:""};
 const c={...record(3,"CCC 000125","C"),name:"Águia",current:" aguia "};
 const p=plan([a,b,c],[]);
 assert.equal(p.counts.candidate_for_document_review,3);
});
test("same live name with a different sample is not permission to link or insert",()=>{
 const a={...record(1,"AAA 000123","A"),name:"Ave Única"};
 const db=live(record(2,"BBB 000124","B"));db.data.name="AVE UNICA";
 const row=plan([a],[db]).rows[0];
 assert.equal(row.status,"quarantine");
 assert.ok(row.reasons.includes("live_name_collision"));
 assert.equal(row.writeAuthorized,false);
});
test("an existing sample with a different live name is still review only",()=>{
 const a={...record(1,"AAA 000123","A"),name:"Antigo"};
 const db=live(a);db.data.name="Novo";
 const row=plan([a],[db]).rows[0];
 assert.equal(row.status,"existing_review_only");
 assert.ok(row.reasons.includes("live_name_difference"));
 assert.equal(row.writeAuthorized,false);
});
