#!/usr/bin/env node
// Offline documentary-reference reconciliation. Never grants import authorization.
// Usage: node scripts/reconcile-documentary-sources.mjs history.html audit.csv > /private/reconciliation.json
// Self-test: node scripts/reconcile-documentary-sources.mjs --self-test
// Keep genetic data and generated reports outside the repository.
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
import {readHistory} from "./plan-historical-import.mjs";
function parseAuditCsv(input) {
  const text=input.replace(/^\uFEFF/,"");
  const rows=[];let row=[],field="",quoted=false,closed=false;
  const pushField=()=>{row.push(field);field="";closed=false;};
  const pushRow=()=>{pushField();if(row.some(x=>x!==""))rows.push(row);row=[];};
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(quoted){if(c==='"'){if(text[i+1]==='"'){field+='"';i++;}else{quoted=false;closed=true;}}else field+=c;continue;}
    if(c===";"){pushField();continue;}
    if(c==="\r"||c==="\n"){if(c==="\r"&&text[i+1]==="\n")i++;pushRow();continue;}
    if(closed)throw Error("Unexpected character after CSV quote.");
    if(c==='"'){if(field!=="")throw Error("Unexpected CSV quote.");quoted=true;continue;}
    field+=c;
  }
  if(quoted)throw Error("Unclosed CSV quote.");
  if(field!==""||row.length||closed)pushRow();
  const headers=rows.shift()||[];
  const required=["ID","Anilha","Amostra","Nome no CIG informado no app","Nome de plantel no app","Arquivo conferido","Página","Resultado da transcrição","Observação"];
  if(new Set(headers).size!==headers.length||required.some(k=>!headers.includes(k)))throw Error("Audit CSV headers missing or duplicated.");
  return rows.map(r=>{if(r.length!==headers.length)throw Error("Audit CSV column count differs.");return Object.fromEntries(headers.map((h,i)=>[h,r[i]]));});
}
function reconcileSources(history,audit) {
  if(!Array.isArray(history)||!Array.isArray(audit))throw Error("Expected arrays.");
  const str=v=>String(v??"").trim();
  const byId=new Map();
  for(const a of audit){
    const id=str(a.ID);
    if(!/^[1-9]\d*$/.test(id)||!Number.isSafeInteger(Number(id))||byId.has(Number(id)))throw Error("Invalid or repeated audit ID.");
    byId.set(Number(id),a);
  }
  const seen=new Set(),rows=[];
  for(const h of history){
    if(!Number.isSafeInteger(h.id)||h.id<=0||seen.has(h.id))throw Error("Invalid or repeated historical ID.");
    seen.add(h.id);
    const a=byId.get(h.id),differences=[],reasons=[];
    if(!a)reasons.push("audit_row_missing");
    else{
      for(const [left,right] of [["ring","Anilha"],["sample","Amostra"],["name","Nome no CIG informado no app"],["current","Nome de plantel no app"],["file","Arquivo conferido"],["page","Página"]]){
        if(str(h[left])!==str(a[right]))differences.push({field:left,historical:str(h[left]),audit:str(a[right])});
      }
      if(differences.length)reasons.push("source_discrepancy");
      if(str(a["Resultado da transcrição"])!=="Conferido")reasons.push("audit_status_not_confirmed");
      if(str(a["Observação"]))reasons.push("audit_observation_requires_review");
      if(!str(a.Amostra)||!str(a.Anilha)||!str(a["Arquivo conferido"])||!/^[1-9]\d*$/.test(str(a["Página"])))reasons.push("missing_audit_evidence_locator");
    }
    if(h.verified!==true||str(h.warning))reasons.push("historical_record_requires_review");
    if(!str(h.ring)||!str(h.sample)||!str(h.file)||!/^[1-9]\d*$/.test(str(h.page)))reasons.push("missing_historical_evidence_locator");
    rows.push({id:h.id,status:reasons.length?"documentary_review_required":"references_agree_only",differences,reasons,auditObservation:a?str(a["Observação"]):null,writeAuthorized:false});
  }
  const unmatchedAudit=[...byId.keys()].filter(id=>!seen.has(id));
  const counts={};for(const r of rows)counts[r.status]=(counts[r.status]||0)+1;
  return {mode:"offline_source_reconciliation",documentReviewPerformed:false,writeAuthorized:false,counts,unmatchedAudit,rows};
}
function selfTest() {
  const assert=(cond,msg)=>{if(!cond)throw Error(msg)};
  const header="ID;Anilha;Amostra;Nome no CIG informado no app;Nome de plantel no app;Arquivo conferido;Página;Resultado da transcrição;Observação";
  const csv=header+'\r\n1;ABC 123456;S1;;;doc.pdf;1;Conferido;"nota; com ""aspas""\r\nsegunda linha"\r\n2;ABC 123457;S2;;;doc2.pdf;2;Conferido;\r\n';
  const audit=parseAuditCsv(csv);
  assert(audit[0]["Observação"]==='nota; com "aspas"\r\nsegunda linha',"quoted fields");
  const h=[{id:1,ring:"ABC 123456",sample:"S1",file:"other.pdf",page:1,verified:true},{id:2,ring:"ABC 123457",sample:"S2",file:"doc2.pdf",page:2,verified:true}];
  const r=reconcileSources(h,audit);
  assert(r.rows[0].status==="documentary_review_required"&&r.rows[0].differences[0].field==="file","file discrepancy");
  assert(r.rows[1].status==="references_agree_only"&&!r.rows[1].writeAuthorized,"no authorization");
  assert(reconcileSources(h,audit.slice(0,1)).rows[1].reasons.includes("audit_row_missing"),"missing audit row");
  assert(reconcileSources(h.slice(0,1),audit).unmatchedAudit[0]===2,"unmatched audit row");
  let refused=false;try{reconcileSources(h,[audit[0],audit[0]])}catch{refused=true}assert(refused,"duplicate ID");
  refused=false;try{parseAuditCsv(header+'\n"unterminated')}catch{refused=true}assert(refused,"malformed quote");
}
export {parseAuditCsv,reconcileSources,selfTest};
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv[2]==="--self-test"){selfTest();console.log("Self-test OK");}
  else {
    if(process.argv.length!==4)throw Error("Expected history.html and audit.csv");
    const history=readFileSync(process.argv[2]),audit=readFileSync(process.argv[3]);
    const digest=b=>createHash("sha256").update(b).digest("hex");
    console.log(JSON.stringify({...reconcileSources(readHistory(history.toString("utf8")),parseAuditCsv(audit.toString("utf8"))),historySha256:digest(history),auditSha256:digest(audit)},null,2));
  }
}
