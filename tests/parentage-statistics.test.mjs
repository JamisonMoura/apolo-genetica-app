import test from 'node:test';
import assert from 'node:assert/strict';
import { locusLR,locusPE,estimateFrequencies,combinedPE,score,sameBird,birthKey,ageAtBirthDays,knownSex,profileMatches,validProfileBank,formatProbability } from '../app/parentage-statistics.ts';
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

test('identity and search distinguish full rings, certificates and birth dates',()=>{
 const mk=(cig,ring,sample,birthPrinted,sex)=>({cig,name:'Ômega',ring,sample,birthPrinted,sex,alleles:Object.fromEntries(markers.map(m=>[m,['1','2']]))});
 const a=mk('A','AAA SP 3.0 001417','S1','12/04/2018','Macho');
 const b=mk('B','SP 3,0 AAA 001417','S2','2017-04-12','Fêmea');
 const c=mk('C','SP 3.0 AAA 001418','S3','31/02/2017',null);
 assert.equal(sameBird(a,b),true);assert.equal(sameBird(a,c),false);
 assert.equal(sameBird(a,{...c,sample:'s1'}),true);assert.equal(sameBird(a,{...c,cig:' a '}),true);
 assert.equal(birthKey('2017-04-12'),'20170412');assert.equal(birthKey('31/02/2017'),'');assert.equal(birthKey(null),'');
 assert.equal(ageAtBirthDays(b,a),365);assert.equal(ageAtBirthDays(c,a),null);
 assert.equal(knownSex(b),'mother');assert.equal(knownSex(c),null);
 assert.ok(profileMatches(a,'omega'));assert.ok(profileMatches(a,'001417'));assert.ok(profileMatches(a,'s1'));assert.ok(!profileMatches(a,'beethoven'));
 assert.equal(validProfileBank([a,b,c]),true);assert.equal(validProfileBank([a,{...b,cig:'a'}]),false);
 assert.equal(validProfileBank({profiles:[a]}),false);assert.equal(validProfileBank([{...a,alleles:{}}]),false);
});
test('PE uses duo model when the fixed parent has no genotype and probabilities never falsely round to 100%',()=>{
 const child={cig:'C',name:'C',ring:'C',alleles:{Oa2:['1','2'],Oa7:['1','2']}};
 const candidate={cig:'F',name:'F',ring:'F',alleles:{Oa2:['3','3'],Oa7:['1','3']}};
 const fixed={cig:'M',name:'M',ring:'M',alleles:{Oa2:['',''],Oa7:['2','2']}};
 const r=score(child,candidate,fixed,{Oa2:p,Oa7:p},{...s,mutation:.001,mutationMethod:'exclusion'});
 assert.equal(r.usedDuo,1);assert.equal(r.usedTrio,1);near(r.rows[0].pe,locusPE(p,false));near(r.rows[0].lr,.001/locusPE(p,false));near(r.rows[1].pe,locusPE(p,true));
 assert.match(formatProbability(1,6),/^>/);assert.match(formatProbability(1e-12,4),/^</);assert.equal(formatProbability(0),'0%');assert.equal(formatProbability(null),'—');
});
