import test from 'node:test';
import assert from 'node:assert/strict';
import {markers, profileStatus, validateNewProfile, evidenceAlleles, compareEvidenceLocus, matchFullRingForLookup, observedAlleles} from '../app/cig-validation.ts';
const legacy=(ring='JCG SP 3.0 14/15 321')=>{
 const alleles=Object.fromEntries(markers.map(m=>[m,['15','20']]));
 return {cig:'synthetic-hist',name:'Synthetic',ring,sourceRing:ring,historicalId:999,sourceFile:'synthetic.pdf',sample:'SYN0001',alleles,review:Object.fromEntries(markers.map(m=>[m,{snapshot:JSON.stringify(alleles[m]),status:'confirmed'}]))};
};
test('historic full ring can compare but cannot bypass new profile rules',()=>{
 const p=legacy(); assert.equal(profileStatus(p,[p]),'confirmed'); assert.ok(validateNewProfile(p));
 assert.equal(profileStatus({...p,sourceRing:'JCG SP 3.0 14/15 322'},[p]),'pending');
 assert.equal(profileStatus({...p,birthPrinted:'01/01/2000'},[p]),'confirmed');
 assert.equal(profileStatus(p,[p,{...p,cig:'different'}]),'pending');
});
test('partial marker evidence detects only unavoidable conflict',()=>{
 assert.equal(compareEvidenceLocus(['15','45'],['15','20'],['15','20']),'incompatible');
 assert.equal(compareEvidenceLocus(['65','435'],['120','130'],['435','']),'incompatible');
 assert.equal(compareEvidenceLocus(['45',''],['35','60'],['35','50']),'incompatible');
 assert.equal(compareEvidenceLocus(['95','135'],['135',''],['95','125']),'compatible');
 assert.equal(compareEvidenceLocus(['95','135'],['95',''],['95','125']),'inconclusive');
 assert.equal(compareEvidenceLocus(['',''],['15','20'],['15','20']),'inconclusive');
});
test('unreviewed or flagged complete data is not used as evidence',()=>{
 const p=legacy();p.alleles.UN38=['65',''];p.review.UN38={snapshot:JSON.stringify(p.alleles.UN38),status:'inconclusive',reason:'missing'};
 assert.deepEqual(evidenceAlleles(p,[p]).UN38,['65','']);
 p.review.UN38={snapshot:JSON.stringify(['65','130']),status:'inconclusive',reason:'disputed'};p.alleles.UN38=['65','130'];
 assert.deepEqual(evidenceAlleles(p,[p]).UN38,['','']);
 p.review={};assert.deepEqual(evidenceAlleles(p,[p]).UN38,['','']);
});

test('full ring lookup refuses same serial on another year and suffix alone',()=>{
 assert.equal(matchFullRingForLookup('JCG SP 3,0 14/15 321','JCG SP 3.0 14/15 321'),true);
 assert.equal(matchFullRingForLookup('JCG SP 3.0 14/15 321','JCG SP 3.0 15/16 321'),false);
 assert.equal(matchFullRingForLookup('SP 3.0 AAA 000321','000321'),false);
 assert.equal(matchFullRingForLookup('000321','000321'),false);
});

test('exploratory comparisons accept historical profiles without a documentary review',()=>{
 const p=legacy();p.review={};p.alleles.UN10=['15','45'];p.alleles.UN38=['65',''];p.alleles.UN19=['45','-'];
 assert.equal(profileStatus(p,[p]),'pending');
 const a=observedAlleles(p);
 assert.deepEqual(a.UN10,['15','45']);
 assert.deepEqual(a.UN38,['65','']);
 assert.deepEqual(a.UN19,['45','']);
 assert.equal(compareEvidenceLocus(a.UN10,['15','20'],['15','20']),'incompatible');
 assert.deepEqual(p.review,{});
});

test('duo counts any observed shared allele without inventing the second allele',()=>{
 assert.equal(compareEvidenceLocus(['25',''],['25','40']),'compatible');
 assert.equal(compareEvidenceLocus(['25',''],['25','']),'compatible');
 assert.equal(compareEvidenceLocus(['25',''],['30','40']),'inconclusive');
 assert.equal(compareEvidenceLocus(['25','30'],['40','50']),'incompatible');
 assert.equal(compareEvidenceLocus(['',''],['25','40']),'inconclusive');
 assert.equal(compareEvidenceLocus(['25',''],['25','40'],['30','40']),'inconclusive');
});
