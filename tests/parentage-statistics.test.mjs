import test from 'node:test';
import assert from 'node:assert/strict';
import { locusLR,locusPE,estimateFrequencies,combinedPE,score } from '../app/parentage-statistics.ts';
import { markers } from '../app/cig-validation.ts';
const s={dash:'homo',mutation:0,alternative:'unrelated'};
const p={'1':.2,'2':.3,'3':.5};
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
test('duo LR: homologous cases and common shared allele',()=>{
 near(locusLR(['1','2'],['1','3'],[],p,s),1/(4*.2));
 near(locusLR(['1'],['1','3'],[],p,s),1/(2*.2));
 near(locusLR(['1'],['1'],[],p,s),1/.2);
 near(locusLR(['1','2'],['1'],[],p,s),1/(2*.2));
 assert.equal(locusLR(['1','2'],['3'],[],p,s),0);
});
test('unknown single allele and alternative sibling/mutation sensitivity',()=>{
 const u={...s,dash:'unknown'};
 assert.ok(locusLR(['1'],['1'],[],p,u)>1);
 assert.ok(locusLR(['1'],['1'],[],p,u)<locusLR(['1'],['1'],[],p,s));
 assert.ok(locusLR(['1','2'],['1','3'],[],p,{...s,alternative:'sibling'})<locusLR(['1','2'],['1','3'],[],p,s));
 assert.ok(locusLR(['1','2'],['3'],[],p,{...s,mutation:.001})>0);
 assert.equal(locusLR([],['1'],[],p,s),null);
});
test('trio LR given mother and PE theory',()=>{
 near(locusLR(['1','2'],['1','3'],['2'],p,s),.5/.2);
 assert.ok(locusPE(p,true)>=locusPE(p,false));
 near(locusPE({'1':1},false),0);near(locusPE({'1':1},true),0);
});
test('empirical frequencies, log product and exclusion are finite',()=>{
 const mk=(cig,a)=>({cig,name:cig,ring:cig,alleles:Object.fromEntries(markers.map(m=>[m,a]))});
 const a=[mk('child',['1','2']),mk('father',['1','3']),mk('reference',['2','3'])];
 const f=estimateFrequencies(a,new Set(['child']), 'unknown');
 near(Object.values(f.Oa2).reduce((x,y)=>x+y,0),1);
 const v=score(a[0],a[1],undefined,f,s);assert.equal(v.used,15);assert.ok(Number.isFinite(v.icp));near(v.icp,10**v.log10);
 assert.ok(combinedPE(f,false)>=0&&combinedPE(f,false)<=1);
});

test('exclusion mutation approximation preserves other indices, flags one or two loci, and never adjusts three',()=>{
 const mk=(id,alleles)=>({cig:id,name:id,ring:id,alleles});
 const child=mk('c',Object.fromEntries(markers.slice(0,4).map(m=>[m,['1','2']])));
 const mother=mk('m',Object.fromEntries(markers.slice(0,4).map(m=>[m,['1','1']])));
 const F=Object.fromEntries(markers.map(m=>[m,p]));
 const settings={...s,mutation:.001,mutationMethod:'exclusion'};
 const father=(n)=>mk('f',Object.fromEntries(markers.slice(0,4).map((m,i)=>[m,i<n?['3','3']:['2','3']])));
 for(const n of [1,2]){
  const a=score(child,father(n),mother,F,settings);
  assert.equal(a.mutationLoci.length,n);
  assert.equal(a.divergenceCount,n);
  assert.ok(a.pp>0);
  near(a.rows[0].lr,.001/locusPE(p,true));
  near(a.rows[3].lr,a.rows[3].baseLR);
 }
 const b=score(child,father(3),mother,F,settings);
 assert.equal(b.mutationLoci.length,0);assert.equal(b.pp,0);
 assert.equal(score(child,father(1),mother,F,{...settings,mutation:0}).pp,0);
 assert.equal(score(child,father(1),mother,F,{...settings,alternative:'sibling'}).mutationLoci.length,0);
 const missing=mk('missing',{});
 assert.equal(score(child,missing,mother,F,settings).mutationLoci.length,0);
 const badMother=mk('bad',{Oa2:['3','3']});
 const bad=score(child,father(1),badMother,F,settings);
 assert.deepEqual(bad.fixedConflicts,['Oa2']);assert.equal(bad.pp,null);
});
