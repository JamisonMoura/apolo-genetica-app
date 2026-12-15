import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectVisualCertificate} from '../app/cig-validation.ts';
const ring='SP 3.0 AAA 014386';
const target={ring,sample:'S1',filled:8};
test('OCR chooses identity rather than most complete page',()=>assert.equal(selectVisualCertificate([{ring:'SP 3.0 AAA 014388',sample:'S2',filled:14},target],ring),target));
test('OCR refuses multiple matching pages even with differing completeness or sample',()=>assert.throws(()=>selectVisualCertificate([target,{...target,sample:'S3',filled:1}],ring)));
test('OCR refuses suffix-only identity, missing sample, ambiguous page, and empty alleles',()=>{
 for(const p of [{...target,ring:'014386'},{...target,sample:''},{...target,ambiguous:true},{...target,filled:0}])assert.throws(()=>selectVisualCertificate([p],ring));
});
