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
