import {documentedProfileIdentity} from "./cig-validation";
const markers=["Oa2","Oa7","Oa26","Oa35","UN5","UN7","UN10","UN13","UN14","UN15","UN19","UN21","UN30","UN34","UN38"] as const;
export type Profile = {cig:string;name:string;ring:string;sex?:string;sample?:string;birthPrinted?:string;birthRegistered?:string;metadataWarning?:string;notes?:string;sourceRing?:string;sourceFile?:string;historicalId?:number;verifiedPlantelRing?:string;identityAudit?:unknown;alleles:Record<string,[string,string]>};
export type Dash = "unknown" | "homo";
export type Alternative = "unrelated" | "sibling";
export type ExternalReference={source:string;frequencies:Record<string,Record<string,number>>;mutationRates?:Record<string,number>};
export type Settings = {reference?:ExternalReference;dash:Dash;mutation:number;alternative:Alternative;mutationMethod?:"transmission"|"exclusion";calibration?:"local"|"unigenPartial"|"external"};
type Freq = Record<string,number>;
type Frequencies = Record<string,Freq>;
type Pair = string[];
const observed = (p:Profile,m:string):Pair => {const a=p.alleles?.[m];return Array.isArray(a)&&a.length===2?a.filter(v=>typeof v==="string"&&/^\d{1,3}$/.test(v)&&Number(v)>0).map(v=>String(Number(v))):[];};
const identity=(v:unknown)=>typeof v==="string"?v.trim().toUpperCase():"";
function ringKey(v:unknown){
 const k=identity(v).replace(/(\d),(\d)/g,"$1.$2").replace(/\s+-\s*[MF]$/,"").replace(/\s+/g," ").replace(/^AAA SP 3\.0 /,"SP 3.0 AAA ");
 // Never identify a bird by a bare serial, name, or birth date.
 return /[A-Z]/.test(k)&&/\d/.test(k)?k.replace(/\s/g,""):"";
}
const profileRingKeys=(p:Profile)=>[...new Set([ringKey(p.ring),ringKey(documentedProfileIdentity(p)?.ring)].filter(Boolean))];
export function sameBird(a:Profile|undefined,b:Profile|undefined){
 if(!a||!b)return false;
 const x=identity(a.cig),y=identity(b.cig), ar=profileRingKeys(a),br=profileRingKeys(b),as=identity(a.sample),bs=identity(b.sample);
 return Boolean(x&&x===y||ar.some(k=>br.includes(k))||as&&as===bs);
}
export function formatProbability(v:number|null,digits=6){
 if(v===null||!Number.isFinite(v)||v<0||v>1)return "—";
 const f=(n:number)=>n.toLocaleString("pt-BR",{maximumFractionDigits:digits});
 const unit=10**(-digits);
 if(v>0&&100*v<unit)return "<"+f(unit)+"%";
 if(v>0&&100*(1-v)<unit)return ">"+f(100-unit)+"%";
 return f(100*v)+"%";
}
export function birthKey(s:unknown){
 const v=typeof s==="string"?s.trim():"";
 const br=v.match(/^(\d{2})\/(\d{2})\/(\d{4})$/),iso=v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
 const m=br?[br[3],br[2],br[1]]:iso?[iso[1],iso[2],iso[3]]:null;
 if(!m)return "";
 const [year,month,day]=m.map(Number),d=new Date(Date.UTC(year,month-1,day));
 return d.getUTCFullYear()===year&&d.getUTCMonth()===month-1&&d.getUTCDate()===day?m.join(""):"";
}
export function ageAtBirthDays(p:Profile,child:Profile){
 const a=birthKey(p.birthRegistered)||birthKey(p.birthPrinted),b=birthKey(child.birthRegistered)||birthKey(child.birthPrinted);
 if(!a||!b)return null;
 const utc=(k:string)=>Date.UTC(Number(k.slice(0,4)),Number(k.slice(4,6))-1,Number(k.slice(6,8)));
 return (utc(b)-utc(a))/86400000;
}
export const knownSex=(p:Profile)=>{
 const s=identity(p.sex).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 return s==="macho"||s==="m"?"father":s==="femea"||s==="f"?"mother":null;
};
export function validProfileBank(value:unknown):value is Profile[]{
 if(!Array.isArray(value))return false;
 const keys=new Set<string>();
 return value.every((v:Profile)=>{
  if(!v||typeof v!=="object"||typeof v.cig!=="string"||!v.cig.trim()||typeof v.name!=="string"||!v.name.trim()||typeof v.ring!=="string"||!v.ring.trim()||!v.alleles||Object.keys(v.alleles).length!==markers.length)return false;
  if([v.sex,v.sample,v.birthPrinted].some(x=>x!==undefined&&x!==null&&typeof x!=="string"))return false;
  const k=identity(v.cig);if(keys.has(k))return false;keys.add(k);
  return markers.every(m=>Array.isArray(v.alleles[m])&&v.alleles[m].length===2&&v.alleles[m].every(x=>typeof x==="string"&&(x===""||/^\d{1,3}$/.test(x)&&Number(x)>0)));
 });
}
export function profileMatches(p:Profile,query:string){
 const normal=(v:unknown)=>identity(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Z0-9]/g,"");
 const q=normal(query);
 const alias=documentedProfileIdentity(p);const fields=[p.name,p.ring,p.cig,p.sample,alias?.name,alias?.ring];
 if(!q||fields.some(v=>normal(v).includes(q)))return true;
 // A anilha pode ser grafada AAA SP 3.0 ou SP 3,0 AAA; compare também os termos sem depender da ordem.
 const tokens=query.trim().split(/\s+/).map(normal).filter(Boolean);
 return tokens.length>1&&fields.some(v=>tokens.every(t=>normal(v).includes(t)));
}

export const reconstructed=(p:Profile)=>/^REC[-_]/i.test(p.cig)||/\breconstru[ií]d[oa]\b/i.test(p.name);
const signature=(p:Profile)=>markers.map(m=>observed(p,m).sort().join("/")).join("|");
// Same biological identity: keep a single concordant examination; quarantine conflicts.
export function referenceProfiles(profiles:Profile[],excluded:Set<string>){
 const groups:Profile[][]=[];const index=new Map<string,Profile[]>();
 const keys=(p:Profile)=>[identity(p.cig)&&"c:"+identity(p.cig),...profileRingKeys(p).map(k=>"r:"+k),identity(p.sample)&&"s:"+identity(p.sample)].filter(Boolean);
 for(const p of profiles){
  const hits=[...new Set(keys(p).map(k=>index.get(k)).filter((x):x is Profile[]=>Boolean(x)))];
  const merged=[p,...hits.flat()];for(const g of hits)groups.splice(groups.indexOf(g),1);groups.push(merged);for(const q of merged)for(const k of keys(q))index.set(k,merged);
 }
 const excludedIds=new Set([...excluded].map(identity));
 let duplicates=0,conflicting=0,reconstructedCount=0;
 const unique:Profile[]=[];
 for(const group of groups){
  if(group.some(p=>excludedIds.has(identity(p.cig))))continue;
  const observedGroup=group.filter(p=>!reconstructed(p)); reconstructedCount+=group.length-observedGroup.length;
  if(!observedGroup.length)continue;
  if(new Set(observedGroup.map(signature)).size>1){conflicting+=observedGroup.length;continue}
  duplicates+=observedGroup.length-1;unique.push(observedGroup[0]);
 }
 return {profiles:unique,duplicates,conflicting,reconstructedCount};
}
export function estimateFrequencies(profiles:Profile[], excluded:Set<string>,dash:Dash):Frequencies{
 const reference=referenceProfiles(profiles,excluded).profiles;
 const support=profiles.filter(p=>!reconstructed(p)||excluded.has(p.cig));
 const out:Frequencies={};
 for(const m of markers){
  const counts:Freq={};let n=0;
  for(const p of support)for(const v of observed(p,m))if(!(v in counts))counts[v]=0;
  for(const p of reference){const a=observed(p,m);
   const z=dash==="homo"&&a.length===1?[a[0],a[0]]:a;
   for(const v of z){counts[v]=(counts[v]||0)+1;n++}
  }
  const k=Object.keys(counts).length;
  out[m]=n>0?Object.fromEntries(Object.entries(counts).map(([a,v])=>[a,(v+.5)/(n+.5*k)])):{};
 }
 return out;
}
// Partial, experimental frequency constraints inferred from rounded per-locus LR
// in Unigen reports 192137 (duo) and 428747 (trio), assuming HWE, unrelated
// alternative and single recorded alleles as homozygotes. Not the lab frequency table.
const partialReference:Record<string,Freq>={
 Oa2:{"28":.25/.459,"38":.5/3}, Oa7:{"58":.5/2.647},
 Oa35:{"383":.5/22.523,"263":.5/25},
 UN5:{"40":1/6,"20":1/3}, UN7:{"25":1/1.07,"20":.5/25},
 UN10:{"20":.25/.75}, UN13:{"25":1/1.233},
 UN14:{"20":.5/1.216,"30":.5/15}, UN15:{"15":.5/1.875},
 UN19:{"45":(.25/2.045+.5/4.091)/2}, UN21:{"30":.25/1.016},
 UN30:{"95":.25/3.75,"135":1/10}, UN34:{"80":.5/.682,"60":.5/3.462},
 UN38:{"120":.25/22.5,"435":.5/2.004}
};
export function parseReference(input:unknown):ExternalReference{
 if(!input||typeof input!=="object")throw Error("Referência inválida.");
 const r=input as ExternalReference;
 if(typeof r.source!=="string"||!r.source.trim()||!r.frequencies||Object.keys(r.frequencies).length!==markers.length)throw Error("Informe a fonte e os 15 marcadores.");
 for(const m of markers){const p=r.frequencies[m];if(!p||!Object.keys(p).length||Object.entries(p).some(([a,v])=>!/^([1-9]\d{0,2})$/.test(a)||!Number.isFinite(v)||v<=0||v>1)||Math.abs(Object.values(p).reduce((a,b)=>a+b,0)-1)>1e-6)throw Error("Frequências inválidas em "+m+" (devem somar 1).");}
 if(r.mutationRates&&Object.entries(r.mutationRates).some(([m,v])=>!markers.some(x=>x===m)||!Number.isFinite(v)||v<0||v>.1))throw Error("Taxas de mutação inválidas (fração de 0 a 0,1).");
 return r;
}
export function selectFrequencies(local:Frequencies,s:Settings):Frequencies{
 if(s.calibration==="external"&&s.reference)return s.reference.frequencies;
 return calibrationActive(s)?partiallyCalibratedFrequencies(local):local;
}
export function enrichMetadata<T extends Profile>(profiles:T[],birds:{name:string;ring:string;sex:string;birth?:string}[]):T[]{
 const index=new Map<string,typeof birds>();for(const b of birds){const k=ringKey(b.ring);if(k)index.set(k,[...(index.get(k)||[]),b]);}
 return profiles.map(p=>{const alias=documentedProfileIdentity(p),normalizeName=(v:unknown)=>identity(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"");
 const matches=[...new Set([...(index.get(ringKey(p.ring))||[]),...(alias?(index.get(ringKey(alias.ring))||[]).filter(b=>normalizeName(b.name)===normalizeName(alias.name)):[])])];if(matches.length!==1)return p;const b=matches[0];const warnings:string[]=[];
 if(p.sex&&knownSex(p)!==knownSex({...p,sex:b.sex}))warnings.push("Sexo cadastrado diverge do certificado");
 if(birthKey(p.birthPrinted)&&birthKey(b.birth)&&birthKey(p.birthPrinted)!==birthKey(b.birth))warnings.push("Nascimento do plantel diverge do certificado");
 return {...p,name:(alias&&normalizeName(b.name)===normalizeName(alias.name)||!p.name||p.name===p.ring||p.name==="Não informado")?b.name:p.name,sex:p.sex||b.sex,birthRegistered:birthKey(b.birth)?b.birth:undefined,metadataWarning:warnings.join("; ")||undefined};});
}
export function calibrationActive(s:Settings){return s.calibration==="unigenPartial"&&s.dash==="homo"&&s.alternative==="unrelated"&&s.mutationMethod==="exclusion"}
export function partiallyCalibratedFrequencies(local:Frequencies):Frequencies{
 const out={...local};
 for(const [m,anchors] of Object.entries(partialReference)){
  const p=local[m]||{}, remainder=Object.entries(p).filter(([k])=>!(k in anchors));
  const sum=remainder.reduce((a,[,v])=>a+v,0), fixed=Object.values(anchors).reduce((a,v)=>a+v,0);
  if(sum>0&&fixed<1)out[m]=Object.fromEntries([...remainder.map(([k,v])=>[k,v*(1-fixed)/sum] as [string,number]),...Object.entries(anchors)]);
 }
 return out;
}
// These are observed mutation indices, not mutation rates. Apply only when
// the exact locus and transmitted-genotype scenario match the source report.
function empiricalMutationLR(marker:string,child:Pair,candidate:Pair,fixed:Pair,hasFixed:boolean):number|undefined{
 const key=(a:Pair)=>{const x=a.length===1?[a[0],a[0]]:a;return x.slice().sort().join("/")};
 const a=key(child),b=key(candidate),c=key(fixed);
 if(!hasFixed&&marker==="Oa26"&&a==="68/68"&&b==="48/48")return .235;
 if(hasFixed&&marker==="Oa26"&&a==="83/83"&&b==="28/28"&&c==="68/83")return .230;
 if(hasFixed&&marker==="Oa7"&&a==="68/73"&&b==="68/68"&&c==="68/78")return .198;
 return undefined;
}

const prob=(f:Freq,a:string)=>f[a]||0;
const mix=(x:Freq,y:Freq,w:number):Freq=>Object.fromEntries(Object.keys(y).map(a=>[a,w*prob(x,a)+(1-w)*prob(y,a)]));
function gametes(a:Pair,p:Freq,dash:Dash):Freq{
 if(!a.length)return p;
 const d:Freq={};for(const x of a)d[x]=(d[x]||0)+1/a.length;
 return a.length===1&&dash==="unknown"?mix(d,p,.5):d;
}
function childProbability(a:Pair,f:Freq,m:Freq,dash:Dash):number{
 if(!a.length)return 1;
 const [x,y]=a;
 if(a.length===1&&dash==="unknown")return (prob(f,x)+prob(m,x))/2;
 if(a.length===1||x===y)return prob(f,x)*prob(m,x);
 return prob(f,x)*prob(m,y)+prob(f,y)*prob(m,x);
}
export function locusLR(child:Pair,candidate:Pair,fixed:Pair,p:Freq,s:Settings):number|null{
 if(!Object.keys(p).length||!child.length||!candidate.length||[...child,...candidate,...fixed].some(a=>!(prob(p,a)>0)))return null;
 const g=gametes(candidate,p,s.dash), other=gametes(fixed,p,s.dash);
 const father=mix(g,p,1-s.mutation), mother=mix(other,p,1-s.mutation);
 const alt=s.alternative==="sibling"?mix(father,p,.5):p;
 const den=childProbability(child,alt,mother,s.dash);
 if(!(den>0))return null;
 return childProbability(child,father,mother,s.dash)/den;
}
// Expected exclusion of an unrelated candidate, complete genotypes, HWE,
// independent loci, no mutations. It is not a case-specific probability.
export function locusPE(p:Freq,trio:boolean):number{
 const v=Object.values(p);if(!v.length)return 0;
 let pe=0;
 if(trio){
  for(const x of v)pe+=x*(1-x)**2;
  for(let i=0;i<v.length;i++)for(let j=i+1;j<v.length;j++){
   const a=v[i],b=v[j],both=(1-a-b)**2;
   pe+=a*b*(b*(both-(1-b)**2)+a*(both-(1-a)**2));
  }
 }else{
  for(let i=0;i<v.length;i++){
   const a=v[i];pe+=a*a*(1-a)**2;
   for(let j=i+1;j<v.length;j++){const b=v[j];pe+=2*a*b*(1-a-b)**2}
  }
 }
 return Math.max(0,Math.min(1,pe));
}
// Mendelian impossibility is a property of observed genotypes, not population frequencies.
function impossible(child:Pair,candidate:Pair,fixed:Pair|undefined,dash:Dash){
 const pair=(a:Pair)=>a.length===2?a:a.length===1?(dash==="homo"?[a[0],a[0]]:[a[0],""]):["",""];
 const c=pair(child),f=pair(candidate),m=fixed===undefined?undefined:pair(fixed);
 const possible=(p:Pair,a:string)=>!a||p.includes("")||p.includes(a);
 return m?!((possible(f,c[0])&&possible(m,c[1]))||(possible(f,c[1])&&possible(m,c[0]))):c.every(Boolean)&&!c.some(a=>possible(f,a));
}
export function score(child:Profile,candidate:Profile,fixed:Profile|undefined,freq:Frequencies,s:Settings){
 const useExclusion=s.mutationMethod==="exclusion";
 const calibrated=calibrationActive(s);
 freq=selectFrequencies(freq,s);
 const baseSettings={...s,mutation:0};
 const preliminary=markers.map(m=>{
  const a=observed(child,m), b=observed(candidate,m), c=fixed?observed(fixed,m):[];
  const p=freq[m]||{};
  const baseLR=locusLR(a,b,c,p,baseSettings);
  const missingReference=[...a,...b,...c].some(v=>!(prob(p,v)>0));
  const conditional=Boolean(fixed&&c.length);
  const pe=locusPE(p,conditional);
  const fixedConflict=Boolean(fixed&&impossible(a,c,undefined,s.dash));
  const observedConflict=impossible(a,b,fixed?c:undefined,s.dash);
  return {marker:m,baseLR,pe,conditional,fixedConflict,observedConflict,missingReference,shared:a.filter(v=>b.includes(v)),child:a,candidate:b,fixed:c};
 });
 const divergenceCount=preliminary.filter(r=>r.observedConflict).length;
 const fixedConflicts=preliminary.filter(r=>r.fixedConflict).map(r=>r.marker);
 // The average mutation-rate / average exclusion approximation concerns an unrelated alternative.
 // Limit the exploratory substitution to two inconsistent loci; never infer a mutation from a missing allele.
 const canAdjust=useExclusion&&s.mutation>0&&s.alternative==="unrelated"&&divergenceCount<=2&&fixedConflicts.length===0;
 let log10=0,used=0,zero=false;
 const rows=preliminary.map(r=>{
  const p=freq[r.marker]||{};
  const rate=s.mutation===0?0:(s.calibration==="external"?s.reference?.mutationRates?.[r.marker]??s.mutation:s.mutation);
  const adjusted=canAdjust&&rate>0&&r.baseLR===0&&r.pe>0&&rate<r.pe;
  const empirical=adjusted&&calibrated?empiricalMutationLR(r.marker,r.child,r.candidate,r.fixed,Boolean(fixed)):undefined;
  const lr=divergenceCount>=3||fixedConflicts.length?r.baseLR:useExclusion?(adjusted?(empirical??rate/r.pe):r.baseLR):locusLR(r.child,r.candidate,r.fixed,p,{...s,mutation:rate});
  if(lr!==null){used++;if(lr===0)zero=true;else log10+=Math.log10(lr)}
  return {...r,lr,adjusted,empiricalMutation:empirical!==undefined,mutationConsidered:adjusted||(!useExclusion&&divergenceCount<3&&!fixedConflicts.length&&rate>0&&r.baseLR===0&&lr!==null&&lr>0)};
 });
 const log=used&&fixedConflicts.length===0&&divergenceCount<3?(zero?-Infinity:log10):null;
 const icp=log===null?null:10**log;
 const pp=icp===null?null:icp/(1+icp);
 return {rows,used,calibrated,frequenciesUsed:freq,usedTrio:rows.filter(r=>r.conditional&&r.lr!==null).length,usedDuo:rows.filter(r=>!r.conditional&&r.lr!==null).length,log10:log,icp,pp,divergenceCount,fixedConflicts,mutationLoci:rows.filter(r=>r.mutationConsidered).map(r=>r.marker)};
}
export function combinedPE(freq:Frequencies,trio:boolean){
 return 1-markers.reduce((acc,m)=>acc*(1-locusPE(freq[m]||{},trio)),1);
}

// Search triage is independent of LR: weak statistical evidence is not a genetic exclusion.
export function passesEvidenceTriage(x:{conflicts:number;shared:number;used:number;icp:number|null},available:number,refined:boolean,includeExcluded:boolean){
 if(!includeExcluded&&x.conflicts>=3)return false;
 if(!refined)return true;
 if(x.used<12||x.shared+x.conflicts<Math.max(12,available-1))return false;
 return includeExcluded||x.conflicts>0||(x.icp!==null&&x.icp>1);
}

// Four mutually exclusive hypotheses, with the same frequency reference and informative loci.
// The mutation parameter here is a random replacement sensitivity, NOT a validated STR rate.
// A population replacement is independent of the candidate; related alternative is a separate scenario.
export function jointScore(child:Profile,father:Profile,mother:Profile,frequency:Frequencies,s:Settings,priors=[.25,.25,.25,.25]){
 if(sameBird(child,father)||sameBird(child,mother)||sameBird(father,mother))return null;
 if(priors.length!==4||priors.some(x=>!Number.isFinite(x)||x<0)||Math.abs(priors.reduce((a,b)=>a+b,0)-1)>1e-9)return null;
 const freq=selectFrequencies(frequency,s);
 const logs=[0,0,0,0];let used=0;const conflicts:string[]=[];
 for(const marker of markers){
  const c=observed(child,marker),f=observed(father,marker),m=observed(mother,marker),p=freq[marker]||{};
  if(impossible(c,f,m,s.dash))conflicts.push(marker);
  if(!Object.keys(p).length||[c,f,m].some(a=>a.length===0||(s.dash==="unknown"&&a.length!==2)||a.some(v=>!(prob(p,v)>0))))continue;
  const gF=gametes(f,p,s.dash),gM=gametes(m,p,s.dash);
  const mu=s.mutation===0?0:(s.calibration==="external"?s.reference?.mutationRates?.[marker]??s.mutation:s.mutation);
  const x=mix(gF,p,1-mu),y=mix(gM,p,1-mu);
  const af=s.alternative==="sibling"?mix(gF,p,.5):p,am=s.alternative==="sibling"?mix(gM,p,.5):p;
  // H11, H10, H01, H00.
  const v=[childProbability(c,x,y,s.dash),childProbability(c,x,am,s.dash),childProbability(c,af,y,s.dash),childProbability(c,af,am,s.dash)];
  if(v.some(n=>!Number.isFinite(n)||n<0)||v.every(n=>n===0))continue;
  used++;v.forEach((n,i)=>logs[i]+=n===0?-Infinity:Math.log(n));
 }
 if(!used||conflicts.length>=3)return {used,conflicts,lr:null,posterior:null,logs};
 const weights=logs.map((x,i)=>priors[i]>0?x+Math.log(priors[i]):-Infinity),max=Math.max(...weights);
 const sums=weights.map(x=>Math.exp(x-max)),total=sums.reduce((a,b)=>a+b,0);
 return {used,conflicts,lr:Number.isFinite(logs[3])?Math.exp(logs[0]-logs[3]):null,posterior:total>0?sums.map(x=>x/total):null,logs};
}
// Rank multiple candidates only on their COMMON informative loci, same reference,
// alternative and mutation model. Do not normalize distinct pairwise PPs.
export function compareCandidates(child:Profile,candidates:Profile[],fixed:Profile|undefined,freq:Frequencies,s:Settings){
 const eligible=candidates.filter((p,i)=>!sameBird(p,child)&&!sameBird(p,fixed)&&!candidates.slice(0,i).some(q=>sameBird(p,q)));
 const observedCommon=markers.filter(m=>observed(child,m).length&&eligible.every(p=>observed(p,m).length)&&(!fixed||observed(fixed,m).length));
 const rs=eligible.map(p=>({p,result:score(child,p,fixed,freq,s)}));
 const common=observedCommon.filter(m=>rs.every(r=>r.result.rows.find(x=>x.marker===m)?.lr!=null));
 const ranked=rs.map(({p,result})=>{const rows=result.rows.filter(r=>common.includes(r.marker)&&r.lr!==null);const excluded=result.divergenceCount>=3||result.fixedConflicts.length>0;return {p,excluded,used:rows.length,log10:excluded||!rows.length?null:rows.reduce((a,r)=>a+Math.log10(r.lr!),0)}}).sort((a,b)=>(b.log10??-Infinity)-(a.log10??-Infinity));
 const a=ranked[0],b=ranked[1];return {common,ranked,delta:a?.log10!=null&&b?.log10!=null&&Number.isFinite(a.log10)&&Number.isFinite(b.log10)?a.log10-b.log10:null};
}
// Reproducible synthetic assignment under HWE, known other parent. This
// measures ranking only in the stated scenarios, not a real pedigree error rate.
export function simulateAssignment(freq:Frequencies,iterations=2000,seed=731,options:{candidates?:number;related?:boolean;error?:number;dropout?:number}={}){
 let state=seed>>>0;const random=()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296};
 const count=Math.max(2,Math.min(20,Math.floor(options.candidates??2))),error=Math.max(0,Math.min(.1,options.error??0)),dropout=Math.max(0,Math.min(.2,options.dropout??0));
 const draw=(p:Freq)=>{let q=random();const v=Object.entries(p);for(const [a,w] of v){q-=w;if(q<0)return a}return v[v.length-1]?.[0]||""};
 const loci=markers.filter(m=>Object.keys(freq[m]||{}).length>=2);
 let trueWins=0,wrongWins=0,ties=0,insufficient=0;const falseDeltas:number[]=[];
 const settings:Settings={dash:"homo",mutation:error,alternative:"unrelated"};
 for(let i=0;i<iterations&&loci.length;i++){
  const logs=Array(count).fill(0) as number[];let used=0;
  for(const m of loci){
   const p=freq[m],gp=[draw(p),draw(p)],gm=[draw(p),draw(p)],transmit=(a:Pair)=>a[random()<.5?0:1];
   const x=[transmit(gp),transmit(gm)],y=[draw(p),draw(p)],c=[transmit(x),transmit(y)].map(a=>error&&random()<error?draw(p):a);
   const alternatives=Array.from({length:count-1},()=>options.related?[transmit(gp),transmit(gm)]:[draw(p),draw(p)]);
   if(dropout&&random()<dropout)continue;used++;
   [x,...alternatives].forEach((a,j)=>{const lr=locusLR(c,a,y,p,settings);logs[j]+=Math.log10(lr??0)});
  }
  if(used<Math.min(12,loci.length)){insufficient++;continue}
  const t=logs[0],n=Math.max(...logs.slice(1));if(t>n)trueWins++;else if(n>t){wrongWins++;falseDeltas.push(n-t)}else ties++;
 }
 return {iterations:loci.length?iterations:0,markers:loci.length,trueWins,wrongWins,ties,insufficient,falseDeltas,candidates:count,related:Boolean(options.related),error,dropout};
}
