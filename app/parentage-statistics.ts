const markers=["Oa2","Oa7","Oa26","Oa35","UN5","UN7","UN10","UN13","UN14","UN15","UN19","UN21","UN30","UN34","UN38"] as const;
export type Profile = {cig:string;name:string;ring:string;sex?:string;sample?:string;birthPrinted?:string;alleles:Record<string,[string,string]>};
export type Dash = "unknown" | "homo";
export type Alternative = "unrelated" | "sibling";
export type Settings = {dash:Dash;mutation:number;alternative:Alternative;mutationMethod?:"transmission"|"exclusion";calibration?:"local"|"unigenPartial"};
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
export function sameBird(a:Profile|undefined,b:Profile|undefined){
 if(!a||!b)return false;
 const x=identity(a.cig),y=identity(b.cig), ar=ringKey(a.ring),br=ringKey(b.ring),as=identity(a.sample),bs=identity(b.sample);
 return Boolean(x&&x===y||ar&&ar===br||as&&as===bs);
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
 const a=birthKey(p.birthPrinted),b=birthKey(child.birthPrinted);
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
 const fields=[p.name,p.ring,p.cig,p.sample];
 if(!q||fields.some(v=>normal(v).includes(q)))return true;
 // A anilha pode ser grafada AAA SP 3.0 ou SP 3,0 AAA; compare também os termos sem depender da ordem.
 const tokens=query.trim().split(/\s+/).map(normal).filter(Boolean);
 return tokens.length>1&&fields.some(v=>tokens.every(t=>normal(v).includes(t)));
}

export function estimateFrequencies(profiles:Profile[], excluded:Set<string>,dash:Dash):Frequencies{
 const out:Frequencies={};
 for(const m of markers){
  const counts:Freq={};let n=0;
  for(const p of profiles){const a=observed(p,m);for(const v of a)if(!(v in counts))counts[v]=0;
   if(excluded.has(p.cig))continue;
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
 if(!Object.keys(p).length||!child.length||!candidate.length)return null;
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
export function score(child:Profile,candidate:Profile,fixed:Profile|undefined,freq:Frequencies,s:Settings){
 const useExclusion=s.mutationMethod==="exclusion";
 const calibrated=calibrationActive(s);
 if(calibrated)freq=partiallyCalibratedFrequencies(freq);
 const baseSettings={...s,mutation:0};
 const preliminary=markers.map(m=>{
  const a=observed(child,m), b=observed(candidate,m), c=fixed?observed(fixed,m):[];
  const p=freq[m]||{};
  const baseLR=locusLR(a,b,c,p,baseSettings);
  const conditional=Boolean(fixed&&c.length);
  const pe=locusPE(p,conditional);
  const fixedConflict=Boolean(fixed&&a.length&&c.length&&Object.keys(p).length&&childProbability(a,p,gametes(c,p,s.dash),s.dash)===0);
  return {marker:m,baseLR,pe,conditional,fixedConflict,shared:a.filter(v=>b.includes(v)),child:a,candidate:b,fixed:c};
 });
 const divergenceCount=preliminary.filter(r=>r.baseLR===0).length;
 const fixedConflicts=preliminary.filter(r=>r.fixedConflict).map(r=>r.marker);
 // The average mutation-rate / average exclusion approximation concerns an unrelated alternative.
 // Limit the exploratory substitution to two inconsistent loci; never infer a mutation from a missing allele.
 const canAdjust=useExclusion&&s.mutation>0&&s.alternative==="unrelated"&&divergenceCount<=2&&fixedConflicts.length===0;
 let log10=0,used=0,zero=false;
 const rows=preliminary.map(r=>{
  const p=freq[r.marker]||{};
  const adjusted=canAdjust&&r.baseLR===0&&r.pe>0&&s.mutation<r.pe;
  const empirical=adjusted&&calibrated?empiricalMutationLR(r.marker,r.child,r.candidate,r.fixed,Boolean(fixed)):undefined;
  const lr=useExclusion?(adjusted?(empirical??s.mutation/r.pe):r.baseLR):locusLR(r.child,r.candidate,r.fixed,p,s);
  if(lr!==null){used++;if(lr===0)zero=true;else log10+=Math.log10(lr)}
  return {...r,lr,adjusted,empiricalMutation:empirical!==undefined,mutationConsidered:adjusted||(!useExclusion&&s.mutation>0&&r.baseLR===0&&lr!==null&&lr>0)};
 });
 const log=used&&!(useExclusion&&fixedConflicts.length)?(zero?-Infinity:log10):null;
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
