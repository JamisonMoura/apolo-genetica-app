const markers=["Oa2","Oa7","Oa26","Oa35","UN5","UN7","UN10","UN13","UN14","UN15","UN19","UN21","UN30","UN34","UN38"] as const;
export type Profile = {cig:string;name:string;ring:string;sex?:string;alleles:Record<string,[string,string]>};
export type Dash = "unknown" | "homo";
export type Alternative = "unrelated" | "sibling";
export type Settings = {dash:Dash;mutation:number;alternative:Alternative;mutationMethod?:"transmission"|"exclusion"};
type Freq = Record<string,number>;
type Frequencies = Record<string,Freq>;
type Pair = string[];
const observed = (p:Profile,m:string):Pair => {const a=p.alleles?.[m];return Array.isArray(a)&&a.length===2?a.filter(v=>typeof v==="string"&&/^\d{1,3}$/.test(v)&&Number(v)>0):[];};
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
 const baseSettings={...s,mutation:0};
 const preliminary=markers.map(m=>{
  const a=observed(child,m), b=observed(candidate,m), c=fixed?observed(fixed,m):[];
  const p=freq[m]||{};
  const baseLR=locusLR(a,b,c,p,baseSettings);
  const pe=locusPE(p,Boolean(fixed));
  const fixedConflict=Boolean(fixed&&a.length&&c.length&&Object.keys(p).length&&childProbability(a,p,gametes(c,p,s.dash),s.dash)===0);
  return {marker:m,baseLR,pe,fixedConflict,shared:a.filter(v=>b.includes(v)),child:a,candidate:b,fixed:c};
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
  const lr=useExclusion?(adjusted?s.mutation/r.pe:r.baseLR):locusLR(r.child,r.candidate,r.fixed,p,s);
  if(lr!==null){used++;if(lr===0)zero=true;else log10+=Math.log10(lr)}
  return {...r,lr,adjusted};
 });
 const log=used&&!(useExclusion&&fixedConflicts.length)?(zero?-Infinity:log10):null;
 const icp=log===null?null:10**log;
 const pp=icp===null?null:icp/(1+icp);
 return {rows,used,log10:log,icp,pp,divergenceCount,fixedConflicts,mutationLoci:rows.filter(r=>r.adjusted).map(r=>r.marker)};
}
export function combinedPE(freq:Frequencies,trio:boolean){
 return 1-markers.reduce((acc,m)=>acc*(1-locusPE(freq[m]||{},trio)),1);
}
