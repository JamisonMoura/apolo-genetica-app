import test from "node:test";
import assert from "node:assert/strict";
import {compareEvidenceLocus,describeLocusEvidence} from "../app/cig-validation.ts";
import {score} from "../app/parentage-statistics.ts";
test("homozigose presumida: dois genitores devem transmitir o alelo",()=>{
 const c=["100",""],f=["100","102"],m=["104","106"];
 assert.equal(describeLocusEvidence(c,f,m,"father","unknown").kind,"partial");
 assert.equal(describeLocusEvidence(c,f,m,"father","homo").kind,"incompatible");
 assert.equal(compareEvidenceLocus(c,f,["100",""],"homo"),"compatible");
 assert.deepEqual(c,["100",""]);
});
test("traço em genitor não autoriza alelo arbitrário no modo homozigose",()=>{
 assert.equal(compareEvidenceLocus(["100","102"],["104",""],["100",""],"homo"),"incompatible");
 assert.equal(compareEvidenceLocus(["100","102"],["104",""],["100",""],"unknown"),"inconclusive");
 assert.equal(describeLocusEvidence(["",""],["100","100"],["102","102"],"father","homo").kind,"missing");
 assert.equal(describeLocusEvidence(["100",""],["100",""],["",""],"father","homo").kind,"partial");
 assert.equal(describeLocusEvidence(["100",""],["102",""],undefined,"mother","homo").kind,"incompatible");
});
