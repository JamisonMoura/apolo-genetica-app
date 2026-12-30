import test from "node:test";
import assert from "node:assert/strict";
import {estimateFrequencies,referenceProfiles,score,jointScore,compareCandidates,simulateAssignment,parseReference,enrichMetadata,ageAtBirthDays} from "../app/parentage-statistics.ts";
import {buildDnaPdf} from "../app/dna-report-pdf.ts";
import {markers} from "../app/cig-validation.ts";
const profile=(cig,ring,a=["100","102"],extra={})=>({cig,ring,name:cig,alleles:Object.fromEntries(markers.map(m=>[m,[...a]])),...extra});
const settings={dash:"homo",mutation:0,alternative:"unrelated",mutationMethod:"exclusion"};
const freq=Object.fromEntries(markers.map(m=>[m,{"100":.5,"102":.5}]));
test("deduplicates concordant reordered alleles, excludes reconstructed and conflicting aliases and tested birds",()=>{
 const a=profile("A","JCG 3.0 01/02 123"),b=profile("B",a.ring,["102","100"]),rec=profile("REC-1","JCG 3.0 01/02 124",["100","100"]),c=profile("C","JCG 3.0 01/02 125"),d=profile("D",c.ring,["102","102"]);
 const r=referenceProfiles([a,b,rec,c,d],new Set());assert.equal(r.profiles.length,1);assert.equal(r.duplicates,1);assert.equal(r.reconstructedCount,1);assert.equal(r.conflicting,2);
 assert.equal(referenceProfiles([a,b,rec,c,d],new Set(["A"])).profiles.length,0);
 assert.deepEqual(estimateFrequencies([a,b,rec],new Set(),"homo"),estimateFrequencies([a],new Set(),"homo"));
});
test("four hypotheses normalize; no multiplication of conditional LRs",()=>{
 const f=profile("F","F1",["100","100"]),m=profile("M","M1",["102","102"]),c=profile("C","C1");
 const r=jointScore(c,f,m,freq,settings);assert.equal(r.used,15);assert.ok(Math.abs(r.lr-2**15)<1e-6);assert.ok(Math.abs(r.posterior.reduce((a,b)=>a+b,0)-1)<1e-12);
 assert.equal(jointScore(c,f,f,freq,settings),null);
});
test("three contradictions blocked even with random transmission; fixed conflict is not candidate exclusion",()=>{
 const c=profile("C","C1",["100","100"]),f=profile("F","F1",["102","102"]),m=profile("M","M1",["102","102"]);
 const s={...settings,mutation:.01,mutationMethod:"transmission"};
 assert.equal(score(c,f,undefined,freq,s).icp,null);assert.equal(score(c,f,undefined,freq,s).mutationLoci.length,0);
 const t=score(c,profile("T","T1",["100","100"]),m,freq,s);assert.equal(t.fixedConflicts.length,15);assert.equal(t.divergenceCount,15);assert.equal(t.icp,null);
 assert.equal(jointScore(c,f,m,freq,s).posterior,null);
});
test("common loci and reference across candidates; no ranking if unequal observed coverage",()=>{
 const c=profile("C","C1"),f=profile("F","F1"),g=profile("G","G1");g.alleles.Oa2=["",""];
 const r=compareCandidates(c,[f,g],undefined,freq,settings);assert.equal(r.common.length,14);assert.equal(r.ranked[0].used,14);assert.equal(r.delta,0);
});
test("reference file validates normalization and missing frequencies do not cause false incompatibility",()=>{
 assert.throws(()=>parseReference({source:"x",frequencies:{}}));assert.throws(()=>parseReference({source:"x",frequencies:freq,mutationRates:{Oa2:1}}));
 const ref=parseReference({source:"Synthetic",frequencies:freq});const c=profile("C","C1",["333","333"]),f=profile("F","F1",["333","333"]);
 const r=score(c,f,undefined,freq,{...settings,calibration:"external",reference:ref});assert.equal(r.used,0);assert.equal(r.divergenceCount,0);assert.equal(r.icp,null);
});
test("metadata only from unique full ring, preserve printed birth, use registered birth for filter",()=>{
 const p=profile("C","AAA SP 3.0 003123",["100","102"],{birthPrinted:"01/01/2020"});
 const [x]=enrichMetadata([p],[{name:"Ave",ring:"SP 3,0 AAA 003123",sex:"Macho",birth:"01/01/2019"}]);
 assert.equal(x.birthPrinted,"01/01/2020");assert.equal(x.birthRegistered,"01/01/2019");assert.equal(x.sex,"Macho");assert.ok(x.metadataWarning);assert.equal(ageAtBirthDays(x,{...p,birthPrinted:"01/01/2020"}),365);
});
test("simulation deterministic and results exhaust iterations",()=>{
 const a=simulateAssignment(freq,2000),b=simulateAssignment(freq,2000);assert.deepEqual(a,b);assert.equal(a.trueWins+a.wrongWins+a.ties,2000);assert.equal(a.markers,15);
});
test("PDF includes joint output and valid PDF header",()=>{
 const bytes=buildDnaPdf({birds:[{label:"Filhote",value:"Sintético"}],summary:[],comparison:[],verdict:"Teste",interpretation:"Sintético",joint:{context:"Quatro hipóteses",summary:"15 marcadores",table:[["Hipótese","Probabilidade"],["Ambos","90%"]],warning:"Experimental"},note:"Não é laudo"});
 assert.ok(Buffer.from(bytes).toString("latin1").startsWith("%PDF-"));assert.ok(bytes.length>1000);
});
