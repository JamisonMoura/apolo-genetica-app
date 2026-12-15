import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectVisualCertificate,extractCertificateSample} from '../app/cig-validation.ts';
const ring='SP 3.0 AAA 014386';
const target={ring,sample:'S1',filled:8};
test('OCR chooses identity rather than most complete page',()=>assert.equal(selectVisualCertificate([{ring:'SP 3.0 AAA 014388',sample:'S2',filled:14},target],ring),target));
test('OCR refuses multiple matching pages even with differing completeness or sample',()=>assert.throws(()=>selectVisualCertificate([target,{...target,sample:'S3',filled:1}],ring)));
test('OCR refuses suffix-only identity, missing sample, ambiguous page, and empty alleles',()=>{
 for(const p of [{...target,ring:'014386'},{...target,sample:''},{...target,ambiguous:true},{...target,filled:0}])assert.throws(()=>selectVisualCertificate([p],ring));
});

test('sample parser preserves leading zero and recognizes historic column layout',()=>{
 assert.equal(extractCertificateSample('Cód. da Solicitação Data da solicitação Nº da Amostra Cliente Unigen TESTE260511-3 26/05/2011 000552 TESTE'),'000552');
 assert.equal(extractCertificateSample('Nº da Amostra: T4141'),'T4141');
 assert.equal(extractCertificateSample('Nº da Amostra Cliente Unigen TESTE260511-3 26/05/2011 AF8356 TESTE'),'AF8356');
});
test('sample parser refuses multiple labels, missing values and unlabeled numbers',()=>{
 for(const s of ['Nº da Amostra: T4141 Nº da Amostra: T4144','Nº da Amostra Cliente Unigen TESTE260511-3 26/05/2011 TESTE','Solicitação T4141','Nº da Amostra: 26/05/2011','Nº da Amostra: Cliente'])assert.equal(extractCertificateSample(s),'',s);
});
