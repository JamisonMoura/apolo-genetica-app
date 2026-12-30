export const markers=["Oa2","Oa7","Oa26","Oa35","UN5","UN7","UN10","UN13","UN14","UN15","UN19","UN21","UN30","UN34","UN38"];
export function suffix(v:unknown){return typeof v==="string" ? v.trim().match(/(?:^|[^0-9])([0-9]{6})$|([0-9]{6})$/)?.slice(1).find(Boolean)||"":""}
// Conservative identity comparison: formatting beyond case and outer spaces is not assumed equivalent.
const identityText=(v:unknown)=>typeof v==="string"?v.trim().toUpperCase():"";
const isBareSuffix=(v:unknown)=>/^\d{6}$/.test(identityText(v));
// A suffix is a search hint, not proof that the certificate belongs to this bird.
export function sameFullRing(a:unknown,b:unknown):boolean {
 const left=identityText(a),right=identityText(b);
 return Boolean(suffix(left)&&suffix(right)&&!isBareSuffix(left)&&!isBareSuffix(right)&&left===right);
}

export function pairValid(v:unknown){return Array.isArray(v)&&v.length===2&&v.every(a=>typeof a==="string"&&/^\d{1,3}$/.test(a)&&Number(a)>0)}
// Historic identity is read-only and must preserve the exact certificate ring and reference.
function historicalIdentity(p:any):boolean {
 const ring=identityText(p?.ring);
 return Number.isInteger(p?.historicalId)&&p.historicalId>0&&typeof p?.sourceFile==="string"&&Boolean(p.sourceFile.trim())&&Boolean(identityText(p?.sample))&&ring.length>=5&&/\d/.test(ring)&&!/^\d+$/.test(ring)&&ring===identityText(p.sourceRing);
}
export function validate(p:any, existing:any[]=[], allowHistorical=false):string|null{
 if(!p||typeof p.cig!=="string"||!p.cig.trim()||typeof p.name!=="string"||!p.name.trim()||(!suffix(p.ring)&&!(allowHistorical&&historicalIdentity(p))))return "CIG, nome e anilha com seis dígitos finais são obrigatórios.";
 if(p.sourceRing!==undefined&&!(allowHistorical&&historicalIdentity(p))&&(!suffix(p.sourceRing)||suffix(p.sourceRing)!==suffix(p.ring)||(!isBareSuffix(p.sourceRing)&&!isBareSuffix(p.ring)&&identityText(p.sourceRing)!==identityText(p.ring))))return "Anilha do certificado divergente ou ausente.";
 if(!p.alleles||!p.review||Object.keys(p.alleles).length!==15||Object.keys(p.review).length!==15)return "Confira os 15 marcadores.";
 for(const m of markers){const a=p.alleles[m],v=p.review[m];if(!Array.isArray(a)||a.length!==2||!a.every((x:unknown)=>typeof x==="string"&&(x===""||(/^\d{1,3}$/.test(x)&&Number(x)>0))))return "Alelos inválidos: "+m;
 if(!v||v.snapshot!==JSON.stringify(a)||!["confirmed","inconclusive"].includes(v.status))return "Conferência pendente: "+m;
 if(v.status==="confirmed"&&!pairValid(a))return "Par incompleto: "+m;
 if(v.status==="inconclusive"&&(typeof v.reason!=="string"||!v.reason.trim()))return "Justifique o resultado inconclusivo: "+m;
 }
 for(const q of existing){if(!q||typeof q.cig!=="string")continue;const same=q.cig.trim().toLowerCase()===p.cig.trim().toLowerCase();if(same&&(q.cig!==p.cig||identityText(q.ring)!==identityText(p.ring)||(identityText(q.name)&&identityText(q.name)!==identityText(p.name))||(identityText(q.sample)&&identityText(q.sample)!==identityText(p.sample))))return "CIG já associado a outra identificação; revisão documental necessária.";if(!same&&((suffix(p.ring)&&suffix(q.ring)===suffix(p.ring))||(identityText(q.ring)&&identityText(q.ring)===identityText(p.ring))||matchFullRingForLookup(documentedProfileIdentity(q)?.ring,p.ring)||Boolean(documentedProfileIdentity(q)&&suffix(documentedProfileIdentity(q)?.ring)&&suffix(documentedProfileIdentity(q)?.ring)===suffix(p.ring))))return "Colisão de anilha: "+q.cig;if(!same&&identityText(p.sample)&&identityText(q.sample)===identityText(p.sample))return "Colisão de amostra: "+q.cig;}
 return null;
}
export function compareLocus(c:unknown,f:unknown,m?:unknown){if(!pairValid(c)||!pairValid(f)||(m!==undefined&&!pairValid(m)))return "inconclusive" as const;const ch=c as string[],fa=f as string[],mo=m as string[]|undefined;return (mo?((mo.includes(ch[0])&&fa.includes(ch[1]))||(mo.includes(ch[1])&&fa.includes(ch[0]))):ch.some(a=>fa.includes(a)))?"compatible" as const:"incompatible" as const}

export function profileStatus(p:any, existing:any[]=[]){if(validate(p,existing,true))return "pending";return markers.some(m=>p.review[m].status==="inconclusive")?"inconclusive":"confirmed"}
export function reviewedAlleles(p:any, existing:any[]=[]){const status=profileStatus(p,existing);return Object.fromEntries(markers.map(m=>[m,status!=="pending"&&p.review[m].status==="confirmed"?p.alleles[m]:["",""]]))}

// New submissions must carry a complete ring; historical suffix-only records remain searchable but must not be newly written.
export function validateNewProfile(p:any, existing:any[]=[]):string|null {
 const error=validate(p,existing);if(error)return error;
 if(!sameFullRing(p.ring,p.ring))return "Informe a anilha completa; seis dígitos isolados não comprovam identidade.";
 if(p.sourceRing!==undefined&&!sameFullRing(p.ring,p.sourceRing))return "Anilha completa do certificado divergente ou incompleta.";
 return null;
}

// Only a unique, explicitly identified page may supply alleles for a bird.
export function selectVisualCertificate<T extends {ring:string;sample:string;filled:number;ambiguous?:boolean}>(pages:T[], ring:string):T {
 const matches=pages.filter(p=>sameFullRing(p.ring,ring));
 if(matches.length!==1 || matches[0].ambiguous) throw new Error("Nenhuma página única com anilha completa comprovada; separe o certificado e confira a identidade.");
 const match=matches[0];
 if(!match.sample.trim() || match.filled<1) throw new Error("Amostra ou alelos não reconhecidos na página correspondente. Confira o certificado original.");
 return match;
}

// The historic Unigen layout prints the sample under a four-column header,
// not immediately after "Nº da Amostra". Only recognize explicit layouts;
// never derive a sample from the request number, date, barcode or ring.
export function extractCertificateSample(raw:string):string {
 const text=raw.replace(/\s+/g," ").trim();
 const labels=[...text.matchAll(/\bN[ºo°]?\s*da\s*Amostra\b/gi)];
 if(labels.length!==1)return "";
 const after=text.slice((labels[0].index??0)+labels[0][0].length);
 const table=after.match(/^\s*Cliente\s+Unigen\s+[A-Z0-9][A-Z0-9./-]*\s+\d{1,2}\/\d{1,2}\/\d{4}\s+([A-Z]{0,4}\d{4,12})(?=\s|$)/i);
 const direct=after.match(/^\s*[:\-]?\s*([A-Z]{0,4}\d{4,12})(?=\s|$)/i);
 return (table?.[1]??direct?.[1]??"").toUpperCase();
}

// Comparison evidence only: a blank denotes an unknown allele, not a homozygous call.
// Report a contradiction only if no possible transmission explains the observations.
// A single recorded allele may be interpreted as presumptive homozygosity.
export type EvidenceDash = "unknown"|"homo";
function interpretEvidencePair(pair:string[],dash:EvidenceDash):string[]{
 const known=pair.filter(Boolean);
 return dash==="homo"&&known.length===1?[known[0],known[0]]:pair;
}
export function compareEvidenceLocus(c:unknown,f:unknown,m?:unknown,dash:EvidenceDash="unknown"){
 const valid=(v:unknown):v is string[]=>Array.isArray(v)&&v.length===2&&v.every(x=>typeof x==="string"&&(x===""||(/^\d{1,3}$/.test(x)&&Number(x)>0)));
 if(!valid(c)||!valid(f)||(m!==undefined&&!valid(m)))return "inconclusive" as const;
 const ch=interpretEvidencePair(c,dash),fa=interpretEvidencePair(f,dash),mo=m===undefined?undefined:interpretEvidencePair(m as string[],dash);
 const known=(p:string[],a:string)=>p.includes(a);
 const possible=(p:string[],a:string)=>a===""||known(p,a)||p.includes("");
 if(!mo){
  if(ch.every(Boolean)&&!ch.some(a=>possible(fa,a)))return "incompatible" as const;
  // In a duo, an observed shared allele is direct evidence of sharing even if the second allele is absent.
  return ch.some(a=>Boolean(a)&&known(fa,a))?"compatible" as const:"inconclusive" as const;
 }
 const feasible=(x:string,y:string)=>possible(fa,x)&&possible(mo,y);
 if(!feasible(ch[0],ch[1])&&!feasible(ch[1],ch[0]))return "incompatible" as const;
 return ch.every(Boolean)&&((known(fa,ch[0])&&known(mo,ch[1]))||(known(fa,ch[1])&&known(mo,ch[0])))?"compatible" as const:"inconclusive" as const;
}
export function evidenceAlleles(p:any,existing:any[]=[]){
 const status=profileStatus(p,existing);
 return Object.fromEntries(markers.map(m=>[m,status!=="pending"&&(p.review[m].status==="confirmed"||(p.review[m].status==="inconclusive"&&p.alleles[m].includes("")))?p.alleles[m]:["",""]]));
}

// Lookup only: tolerate spacing/case and the decimal-gauge comma, not a changed serial or year.
// A bare number is not a complete ring, and names/birth dates are never identity keys.
export function matchFullRingForLookup(a:unknown,b:unknown):boolean {
 const key=(v:unknown)=>identityText(v).replace(/\b(\d),0\b/g,"$1.0").replace(/\s+/g," ");
 const l=key(a),r=key(b);
 return l.length>=5&&/\d/.test(l)&&/[^\d\s]/.test(l)&&l===r;
}

// Only archive-backed, individually reviewed aliases may bridge an incomplete
// printed ring. Neither the source ring nor the molecular record is changed.
export function documentedProfileIdentity(p:any):{ring:string;name:string}|null {
 const a=p?.identityAudit,t=p?.verifiedPlantelRing;
 if(!historicalIdentity(p)||a?.status!=="documented_match"||a.allelesChecked!==15||
  typeof t!=="string"||!identityText(a.plantelName)||!identityText(a.evidence)||
  !identityText(a.sample)||identityText(a.sample)!==identityText(p.sample)||
  !matchFullRingForLookup(a.sourceRing,p.ring))return null;
 const clean=(v:string)=>identityText(v).replace(/(\d),0\b/g,"$1.0").replace(/\s+/g," ");
 const source=clean(p.ring),target=clean(t);
 const aaa=(v:string)=>v.match(/^(?:AAA SP 3\.0|SP 3\.0 AAA) (\d{6})$/)?.[1];
 const jcg=(v:string,print=false)=>v.match(print?/^JCG(?: SP)?(?: 3\.0)? (\d{2}\/\d{2} \d{3})$/:/^JCG(?: SP)? 3\.0 (\d{2}\/\d{2} \d{3})$/)?.[1];
 const sis=(v:string,print=false)=>v.match(print?/^SISPASS(?: 3\.0)? ([A-Z]{2}\/[A-Z] \d{6})$/:/^SISPASS 3\.0 ([A-Z]{2}\/[A-Z] \d{6})$/)?.[1];
 const serial=aaa(target),series=jcg(target),sisId=sis(target);
 if(!(serial&&serial===aaa(source.replace(/ DO APOLO$/,""))||series&&series===jcg(source,true)||sisId&&sisId===sis(source,true)))return null;
 return {ring:t,name:a.plantelName};
}

// Exploratory comparisons use the recorded values independently of documentary
// review status. This does not change the stored review or the validation for writes.
export function observedAlleles(p:any){
 const allele=(v:unknown)=>typeof v==="string"&&/^\d{1,3}$/.test(v)&&Number(v)>0?String(Number(v)):"";
 return Object.fromEntries(markers.map(m=>{
  const pair=p?.alleles?.[m];
  return [m,Array.isArray(pair)&&pair.length===2?[allele(pair[0]),allele(pair[1])]:["",""]];
 }));
}

// Descriptive evidence is intentionally separate from the original comparison and LR.
export function describeLocusEvidence(c:unknown,f:unknown,m?:unknown,role:"father"|"mother"="father",dash:EvidenceDash="unknown") {
 const basic=compareEvidenceLocus(c,f,m,dash);
 const label=(kind:"compatible"|"partial"|"incompatible"|"missing",text:string)=>({kind,text});
 if(basic==="incompatible")return label("incompatible","Divergência genética");
 const obs=(v:unknown)=>Array.isArray(v)?v.filter((x):x is string=>typeof x==="string"&&/^\d{1,3}$/.test(x)&&Number(x)>0):[];
 const observed=(v:unknown)=>interpretEvidencePair(obs(v),dash);
 const ch=observed(c),fa=observed(f),mo=observed(m);
 if(!ch.length||(!fa.length&&!mo.length))return label("missing","Dados ausentes");
 const pf=ch.some(a=>fa.includes(a)),pm=ch.some(a=>mo.includes(a));
 if(m===undefined){
  if(pf)return ch.length===2&&fa.length===2?label("compatible","Alelo compartilhado"):label("partial","Compartilhamento parcial");
  return !fa.length?label("missing","Dados ausentes"):label("partial","Sem alelo comum observado");
 }
 if(basic==="compatible")return label("compatible","Transmissão compatível");
 if(!fa.length||!mo.length)return label("partial",pf||pm?"Compatibilidade parcial":"Genitor com dados ausentes");
 if(ch.length===1){
  if(pf&&pm)return label("partial","Alelo compartilhado pelos dois");
  if(pf)return label("partial",role==="father"?"Alelo paterno possível":"Alelo materno possível");
  if(pm)return label("partial",role==="father"?"Alelo materno possível":"Alelo paterno possível");
 }
 return label("partial",pf||pm?"Compatibilidade parcial":"Sem alelo comum observado");
}

// Count observed incompatibilities independently from the conditional LR model.
export function evidenceConflicts(child:any,candidate:any,fixed:any|undefined,dash:EvidenceDash):string[]{
 const c=observedAlleles(child),a=observedAlleles(candidate),f=fixed?observedAlleles(fixed):undefined;
 return markers.filter(m=>compareEvidenceLocus(c[m],a[m],f?.[m],dash)==="incompatible");
}
