import {markers, evidenceConflicts, matchFullRingForLookup, documentedProfileIdentity, observedAlleles} from "./cig-validation";
import {type Profile,type Dash, type ExternalReference, referenceProfiles,estimateFrequencies,sameBird,knownSex,ageAtBirthDays,reconstructed,validProfileBank} from "./parentage-statistics";
export type Bird={name:string;ring:string;father:string;mother:string;sex?:string;birth?:string;status?:string};
type Freq=Record<string,number>;
type Reference=Record<string,Freq>;
export type Config={dash:Dash;mutation:number;reference?:ExternalReference;minAge:number;unknownSex:boolean;unknownBirth:boolean};
export const defaults:Config={dash:"homo",mutation:.001,minAge:365,unknownSex:true,unknownBirth:true};
const n=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toUpperCase();
const alleles=(p:Profile,m:string,dash:Dash)=>{const a=(observedAlleles(p)[m]||[]).filter(Boolean).map(v=>String(Number(v)));return a.length===1&&dash==="homo"?[a[0],a[0]]:a};
const w=(p:Freq,a:string)=>p[a]??0;
const mix=(a:Freq,b:Freq,k:number)=>Object.fromEntries([...new Set([...Object.keys(a),...Object.keys(b)])].map(x=>[x,k*w(a,x)+(1-k)*w(b,x)]));
const gamete=(a:string[],p:Freq)=>{if(!a.length)return p;const out:Freq={};for(const x of a)out[x]=(out[x]||0)+1/a.length;return a.length===1?mix(out,p,.5):out};
const childP=(a:string[],f:Freq,m:Freq)=>a.length===1?(w(f,a[0])+w(m,a[0]))/2:a[0]===a[1]?w(f,a[0])*w(m,a[0]):w(f,a[0])*w(m,a[1])+w(f,a[1])*w(m,a[0]);
const compareId=(p:Profile)=>p.cig.trim().toUpperCase();
const independent=(bank:Profile[])=>referenceProfiles(bank,new Set()).profiles;
export function usableIdentity(bank:Profile[],p:Profile){
 const matching=bank.filter(q=>sameBird(p,q));return !reconstructed(p)&&matching.filter(q=>!reconstructed(q)).every(q=>markers.every(m=>JSON.stringify(alleles(p,m,"unknown").sort())===JSON.stringify(alleles(q,m,"unknown").sort())));
}
// Canonicalize only known typography: prefix order, decimal comma, optional
// sex suffix and JCG state abbreviation. Never equate different serials/years.
export function canonicalRing(v:unknown){
 if(typeof v!=="string")return "";
 const x=n(v).replace(/(\d),0\b/g,"$1.0").replace(/\s+-\s*[MF]$/,"").replace(/\s+/g," ");
 const aaa=x.match(/^(?:AAA SP 3\.0|SP 3\.0 AAA) (\d{6,7})$/);
 if(aaa)return "AAA|SP|3.0|"+String(Number(aaa[1]));
 const jcg=x.match(/^JCG(?: SP)? 3\.0 (\d{2})[ /](\d{2}) (\d{3})$/);
 if(jcg)return "JCG|3.0|"+jcg.slice(1).join("|");
 return "";
}
export function resolveBird(b:Bird|undefined,bank:Profile[]){
 if(!b||!b.ring||b.ring==="Registro histórico")return {profile:null,reason:"Anilha não cadastrada"};
 const exact=bank.filter(p=>matchFullRingForLookup(p.ring,b.ring)||matchFullRingForLookup(p.sourceRing,b.ring));
 const canon=canonicalRing(b.ring);
 const aliasMatches=bank.filter(p=>{const a=documentedProfileIdentity(p);return a&&(matchFullRingForLookup(a.ring,b.ring)||!!canon&&canonicalRing(a.ring)===canon)});
 const matches=bank.filter(p=>exact.includes(p)||aliasMatches.includes(p)||!!canon&&[p.ring,p.sourceRing].some(r=>canonicalRing(r)===canon));
 if(aliasMatches.some(p=>n(documentedProfileIdentity(p)!.name)!==n(b.name)))return {profile:null,reason:"Nome diverge do vínculo documental"};
 if(!matches.length)return {profile:null,reason:"CIG não localizado por anilha completa"};
 if(matches.some(p=>!usableIdentity(bank,p))||!matches.every(p=>sameBird(matches[0],p)))return {profile:null,reason:"Identidade ou exame conflitante/reconstruído"};
 const selected=aliasMatches[0]||matches[0];
 return {profile:selected,reason:aliasMatches.includes(selected)?"Vínculo documental conferido":exact.includes(selected)?"Anilha completa":"Anilha normalizada (mesma série/ano; conferir grafia no laudo)"};
}
export function resolveParent(name:string,birds:Bird[],bank:Profile[]){
 if(!name)return {profile:null,reason:"Genitor não informado"};
 const hits=birds.filter(b=>n(b.name)===n(name));
 // A name alone never authorizes an automatic pedigree change.
 const registered=hits.filter(b=>b.ring&&b.ring!=="Registro histórico");
 if(registered.length===1)return resolveBird(registered[0],bank);
 if(registered.length>1)return {profile:null,reason:"Homônimos no cadastro"};
 const named=bank.filter(p=>n(p.name)===n(name));
 if(named.length&&named.every(p=>sameBird(p,named[0])&&usableIdentity(bank,p)))return {profile:named[0],reason:"Nome único no acervo; conferir anilha documental"};
 return {profile:null,reason:named.length?"Nome ambíguo ou CIG conflitante":"CIG do genitor não localizado"};
}
export function referenceFor(bank:Profile[],excluded:Profile[], cfg:Config):Reference {
 return cfg.reference?.frequencies??estimateFrequencies(bank,new Set(bank.filter(p=>excluded.some(q=>sameBird(p,q))).map(p=>p.cig)),cfg.dash);
}
// Related alternative: conditional gamete distribution under full-sib or parent-child
// relation in an ideal HWE population (same 1/2 marginal IBD). Not an inbred pedigree correction.
export function evidenceSensitivity(c:Profile,f:Profile,m:Profile|undefined,p:Reference,cfg:Config){
 const cv=observedAlleles(c),fv=observedAlleles(f),mv=m?observedAlleles(m):undefined;
 const conflicts=evidenceConflicts({alleles:cv},{alleles:fv},mv?{alleles:mv}:undefined,cfg.dash);
 let used=0, unrelated=0,related=0,strict=0;const loci:{marker:string;conflict:boolean;difference:number|null;rate:number;informative:boolean}[]=[];
 for(const marker of markers){
  const a=alleles(c,marker,cfg.dash),b=alleles(f,marker,cfg.dash),d=m?alleles(m,marker,cfg.dash):[],freq=p[marker]||{};
  const rate=cfg.mutation===0?0:cfg.reference?.mutationRates?.[marker]??cfg.mutation;
  const complete=a.length===2&&b.length===2&&(!m||d.length===2)&&[...a,...b,...d].every(x=>w(freq,x)>0);
  const conflict=conflicts.includes(marker);const diff=a.length&&b.length?Math.min(...a.flatMap(x=>b.map(y=>Math.abs(Number(x)-Number(y))))):null;
  loci.push({marker,conflict,difference:diff,rate,informative:complete});if(!complete)continue;
  const g=gamete(b,freq),h=gamete(d,freq),gm=mix(g,freq,1-rate),hm=mix(h,freq,1-rate);
  const q=childP(a,gm,hm),u=childP(a,freq,hm),r=childP(a,mix(gm,freq,.5),hm),z=childP(a,g,h),zd=childP(a,freq,h);
  if(!(u>0&&r>0))continue;used++;unrelated+=Math.log10(q/u);related+=Math.log10(q/r);strict+=zd>0?Math.log10(z/zd):-Infinity;
 }
 return {used,conflicts,unrelated:used>=12?unrelated:null,related:used>=12?related:null,strict:used>=12?strict:null,loci};
}
// Same child loci for every candidate pair, missing parent genotypes are marginalized.
// Filters retain every pair with <=2 observed duo and trio discrepancies in this declared scenario.
export function searchPairs(child:Profile,bank:Profile[],cfg:Config,limit=20){
 if(!usableIdentity(bank,child))throw Error("Identidade do filhote requer revisão.");
 const ref=referenceFor(bank,[child],cfg), candidates=independent(bank).filter(p=>!sameBird(p,child)&&usableIdentity(bank,p));
 const eligible=(p:Profile,role:"father"|"mother")=>{
  const sex=knownSex(p),age=ageAtBirthDays(p,child);if(sex?sex!==role:!cfg.unknownSex)return false;
  if(age===null?!cfg.unknownBirth:age<cfg.minAge)return false;
  const available=markers.filter(k=>alleles(child,k,cfg.dash).length===2&&alleles(p,k,cfg.dash).length===2).length;
  return available>=12&&evidenceConflicts(child,p,undefined,cfg.dash).length<=2;
 };
 const fs=candidates.filter(p=>eligible(p,"father")),ms=candidates.filter(p=>eligible(p,"mother"));
 const loci=markers.filter(k=>alleles(child,k,cfg.dash).length===2&&alleles(child,k,cfg.dash).every(a=>w(ref[k]||{},a)>0));
 const make=(x:Profile)=>loci.map(k=>{const p=ref[k],a=alleles(x,k,cfg.dash);if(a.some(v=>w(p,v)<=0))return null;const mu=cfg.mutation===0?0:cfg.reference?.mutationRates?.[k]??cfg.mutation;return {g:mix(gamete(a,p),p,1-mu),complete:a.length===2}});
 const cache=new Map([...fs,...ms].map(p=>[compareId(p),make(p)]));
 const rows:{father:Profile;mother:Profile;conflicts:string[];used:number;log10:number;relativeLog10:number}[]=[];let pairs=0,eligiblePairs=0;
 for(const f of fs)for(const m of ms){if(sameBird(f,m))continue;pairs++;
  const conflict=evidenceConflicts(child,f,m,cfg.dash);if(conflict.length>2)continue;
  const gf=cache.get(compareId(f))!,gm=cache.get(compareId(m))!;let log=0,rel=0,used=0,valid=true;
  loci.forEach((k,i)=>{const x=gf[i],y=gm[i],p=ref[k],a=alleles(child,k,cfg.dash);if(!x||!y){valid=false;return}if(x.complete&&y.complete)used++;const q=childP(a,x.g,y.g),den=childP(a,p,p),alt=childP(a,mix(x.g,p,.5),mix(y.g,p,.5));if(!(den>0&&alt>0&&q>0)){valid=false;return}log+=Math.log10(q/den);rel+=Math.log10(q/alt)});
  if(!valid||used<12)continue;eligiblePairs++;rows.push({father:f,mother:m,conflicts:conflict,used,log10:log,relativeLog10:rel});
 }
 rows.sort((a,b)=>b.log10-a.log10||b.used-a.used||compareId(a.father).localeCompare(compareId(b.father))||compareId(a.mother).localeCompare(compareId(b.mother)));
 return {fatherCount:fs.length,motherCount:ms.length,pairs,eligiblePairs,loci:loci.length,delta:rows.length>1?rows[0].log10-rows[1].log10:null,rows:rows.slice(0,limit)};
}
export function auditPlantel(birds:Bird[],bank:Profile[],cfg:Config){
 const rows=birds.filter(b=>b.status==="Matriz"||b.status==="Reprodutor").map(b=>{
 const c=resolveBird(b,bank),f=resolveParent(b.father,birds,bank),m=resolveParent(b.mother,birds,bank);
 const cp=c.profile,fp=f.profile,mp=m.profile;const unique=cp&&(!fp||!sameBird(cp,fp))&&(!mp||!sameBird(cp,mp))&&(!fp||!mp||!sameBird(fp,mp));
 const reference=unique&&cp?referenceFor(bank,[cp,...(fp?[fp]:[]),...(mp?[mp]:[])],cfg):null;
 const father=reference&&cp&&fp?evidenceSensitivity(cp,fp,undefined,reference,cfg):null;
 const mother=reference&&cp&&mp?evidenceSensitivity(cp,mp,undefined,reference,cfg):null;
 const trio=reference&&cp&&fp&&mp?evidenceSensitivity(cp,fp,mp,reference,cfg):null;
 const excluded=[["Pai",father],["Mãe",mother]].filter(([_,v])=>typeof v==="object"&&v&&v.used>=12&&v.conflicts.length>=3).map(([role])=>role as string);
 const provisional=[c.reason,f.reason,m.reason].some(v=>v.startsWith("Nome único")||v.startsWith("Anilha normalizada"));
 const status=!unique?"Identidade pendente":excluded.length?"Forte divergência individual — conferir documento":trio&&trio.used>=12&&trio.conflicts.length>=3?"Forte divergência do trio":!father&&!mother?"Sem genitor identificável":(father?.conflicts.length||mother?.conflicts.length||trio?.conflicts.length)?"Revisar divergências":!trio||trio.used<12||provisional?"Evidência parcial / conferir identidade":"Sem divergência observada";
 return {name:b.name,ring:b.ring,declaredFather:b.father,declaredMother:b.mother,identity:[c.reason,f.reason,m.reason],childCig:cp?.cig||null,fatherCig:fp?.cig||null,motherCig:mp?.cig||null,father,mother,trio,excluded,status};
 });
 const groups=new Map<string,{genitor:string;role:string;marker:string;offspring:string[];examined:number}>();
 for(const row of rows)for(const [role,id,name,result] of [["Pai",row.fatherCig,row.declaredFather,row.father],["Mãe",row.motherCig,row.declaredMother,row.mother]] as const){if(!id||!result)continue;for(const locus of result.loci){if(!locus.informative)continue;const key=id+"|"+role+"|"+locus.marker;const x=groups.get(key)||{genitor:name,role,marker:locus.marker,offspring:[],examined:0};x.examined++;if(locus.conflict)x.offspring.push(row.name);groups.set(key,x)}}
 return {rows,patterns:[...groups.values()].filter(x=>x.offspring.length>=2).sort((a,b)=>b.offspring.length-a.offspring.length)};
}
export function inspectBank(bank:Profile[]){
 if(!validProfileBank(bank))throw Error("Acervo inválido.");
 const r=referenceProfiles(bank,new Set());return {count:bank.length,independent:r.profiles.length,duplicates:r.duplicates,conflicts:r.conflicting,reconstructed:r.reconstructedCount};
}
