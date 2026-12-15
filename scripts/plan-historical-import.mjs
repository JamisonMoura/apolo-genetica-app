#!/usr/bin/env node
// Offline staging triage. Never writes to Supabase; never treats historical
// flags or text matches as a fresh certificate review. Keep inputs and output
// private, outside the repository. Usage:
// node scripts/plan-historical-import.mjs history.html live-snapshot.json > /private/plan.json
// Snapshot format: array of {cig, data:{sample,ring,alleles,review}}.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
export function plan(records, snapshot) {
  const markers=["Oa2","Oa7","Oa26","Oa35","UN5","UN7","UN10","UN13","UN14","UN15","UN19","UN21","UN30","UN34","UN38"];
  if(!Array.isArray(records)||!Array.isArray(snapshot))throw Error("Expected historical records and live snapshot arrays.");
  if(records.some(r=>!r||!Number.isInteger(r.id)||typeof r.ring!=="string"||typeof r.sample!=="string"||!r.sample.trim()))throw Error("Invalid historical identifier.");
  if(new Set(records.map(r=>r.id)).size!==records.length)throw Error("Duplicate historical IDs.");
  if(snapshot.some(r=>!r||typeof r.cig!=="string"||!r.data||typeof r.data.ring!=="string"))throw Error("Invalid snapshot row.");
  const strict=r=>r.trim().match(/([0-9]{6})$/)?.[1]||"";
  const digits=r=>r.replace(/\D/g,"").slice(-6);
  const sample=s=>typeof s==="string"?s.trim().toUpperCase():"";
  const ring=r=>r.trim().replace(/\s+/g," ").toUpperCase();
  // Names are documentary leads only; homonyms and aliases never establish identity.
  const name=v=>{if(typeof v!=="string")return "";const n=v.normalize("NFD").replace(/\p{M}/gu,"").trim().replace(/\s+/g," ").toUpperCase();return ["","-","?","NAO INFORMADO","NAO INFORMADA","SEM NOME","DESCONHECIDO","DESCONHECIDA"].includes(n)?"":n;};
  const names=r=>[...new Set([name(r.name),name(r.current)].filter(Boolean))];
  const add=(map,key,value)=>{if(key)map.set(key,[...(map.get(key)||[]),value]);};
  const historicalSamples=new Map(), historicalDigits=new Map(), historicalRings=new Map(), liveSamples=new Map(),liveDigits=new Map(),liveRings=new Map(),historicalNames=new Map(),liveNames=new Map();
  for(const r of records){add(historicalSamples,sample(r.sample),r);add(historicalDigits,digits(r.ring),r);add(historicalRings,ring(r.ring),r);for(const n of names(r))add(historicalNames,n,r);}
  for(const r of snapshot){add(liveSamples,sample(r.data.sample),r);add(liveDigits,digits(r.data.ring),r);add(liveRings,ring(r.data.ring),r);add(liveNames,name(r.data.name),r);}
  const pairValid=p=>Array.isArray(p)&&p.length===2&&p.every(a=>typeof a==="string"&&(/^\d{1,3}$/.test(a)&&Number(a)>0||["-","?",""].includes(a)));
  const numeric=p=>pairValid(p)&&p.every(a=>/^\d{1,3}$/.test(a));
  const norm=p=>Array.isArray(p)?p.map(a=>a===""?"-":a).sort():null;
  const rows=records.map(r=>{
    const s=sample(r.sample),d=digits(r.ring),st=strict(r.ring),full=ring(r.ring);
    const matches=liveSamples.get(s)||[];
    const reasons=[];
    const knownNames=names(r);
    if(name(r.name)&&name(r.current)&&name(r.name)!==name(r.current))reasons.push("historical_name_alias_requires_review");
    if(knownNames.some(n=>(historicalNames.get(n)||[]).some(x=>sample(x.sample)!==s)))reasons.push("historical_name_collision");
    if(knownNames.some(n=>(liveNames.get(n)||[]).some(x=>sample(x.data.sample)!==s)))reasons.push("live_name_collision");
    // Historical warnings are unresolved evidence, never permission to link an identity.
    if(r.warning!=null&&(typeof r.warning!=="string"||r.warning.trim()))reasons.push("historical_warning_requires_review");
    if((historicalSamples.get(s)||[]).length>1)reasons.push("duplicate_sample");
    if((historicalDigits.get(d)||[]).length>1||(historicalRings.get(full)||[]).length>1)reasons.push("historical_ring_collision");
    // A historical flag is not fresh evidence, but its absence or rejection must block even the candidate queue.
    if(r.verified!==true)reasons.push("historical_verification_not_confirmed");
    if(!st)reasons.push("no_literal_six_digit_suffix");
    if(/^\d{6}$/.test(full))reasons.push("bare_suffix_not_full_identity");
    if(!Array.isArray(r.alleles)||r.alleles.length!==15||!r.alleles.every(pairValid))reasons.push("invalid_marker_structure");
    const incomplete=markers.filter((m,i)=>!numeric(r.alleles?.[i]));
    if(matches.length>1)reasons.push("multiple_live_sample_matches");
    if([...(liveDigits.get(d)||[]),...(liveRings.get(full)||[])].some(x=>sample(x.data.sample)!==s))reasons.push("live_ring_collision");
    let differences=[];
    if(matches.length===1){
      const a=matches[0].data.alleles;
      differences=markers.filter((m,i)=>JSON.stringify(norm(r.alleles?.[i]))!==JSON.stringify(norm(a?.[m])));
      if(differences.length||!a||Object.keys(a).length!==15)reasons.push("live_allele_difference");
      if(ring(matches[0].data.ring)!==full)reasons.push("live_full_ring_difference");
      if(!matches[0].data.review)reasons.push("live_review_missing");
      const liveName=name(matches[0].data.name);
      if(liveName&&knownNames.length&&!knownNames.includes(liveName))reasons.push("live_name_difference");
    }
    const status=matches.length===1?"existing_review_only":matches.length>1||reasons.length?"quarantine":"candidate_for_document_review";
    return {id:r.id,sample:r.sample,ring:r.ring,sourceFile:r.file??null,sourcePage:r.page??null,historicalWarning:typeof r.warning==="string"?r.warning:null,status,reasons,incomplete,differences,liveCig:matches.length===1?matches[0].cig:null,writeAuthorized:false};
  });
  const counts={};
  for(const r of rows)counts[r.status]=(counts[r.status]||0)+1;
  const unmatchedLive=snapshot.filter(r=>!(historicalSamples.get(sample(r.data.sample))||[]).length).map(r=>r.cig);
  return {mode:"offline_triage_only",writeAuthorized:false,documentReviewPerformed:false,counts,unmatchedLive,rows};
}
export function readHistory(text) {
 const start=text.indexOf("const initial=");
 if(start<0)throw Error("Historical initial object not found");
 const body=text.slice(start+"const initial=".length);
 const end=body.indexOf('], "plant":');
 if(end<0)throw Error("Historical records boundary not found");
 return JSON.parse(body.slice(0,end+1)+"}").records;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.length!==4)throw Error("Expected history.html and live-snapshot.json");
 const history=readFileSync(process.argv[2]),live=readFileSync(process.argv[3]);
 const digest=b=>createHash("sha256").update(b).digest("hex");
 console.log(JSON.stringify({...plan(readHistory(history.toString("utf8")),JSON.parse(live.toString("utf8"))),historySha256:digest(history),snapshotSha256:digest(live)},null,2));
}
