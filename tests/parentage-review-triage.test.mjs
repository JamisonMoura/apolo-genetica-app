import test from "node:test";
import assert from "node:assert/strict";
import {passesEvidenceTriage} from "../app/parentage-statistics.ts";
import {evidenceConflicts,markers} from "../app/cig-validation.ts";
test("uma ou duas divergências continuam visíveis embora o LR seja baixo, zero ou indisponível",()=>{
 for(const conflicts of [1,2])for(const icp of [0,.16,null])assert.equal(passesEvidenceTriage({conflicts,shared:15-conflicts,used:15,icp},15,true,false),true);
 assert.equal(passesEvidenceTriage({conflicts:3,shared:12,used:15,icp:99},15,true,false),false);
 assert.equal(passesEvidenceTriage({conflicts:3,shared:12,used:15,icp:0},15,true,true),true);
 assert.equal(passesEvidenceTriage({conflicts:1,shared:8,used:9,icp:100},15,true,false),false);
});
test("três divergências do trio não excluem individualmente um pai com uma divergência",()=>{
 const profile=()=>({alleles:Object.fromEntries(markers.map(m=>[m,["100","100"]]))}); const c=profile(),f=profile(),m=profile();
 f.alleles.Oa2=["102","102"];m.alleles.Oa7=["102","102"];c.alleles.Oa26=["100","102"];
 assert.deepEqual(evidenceConflicts(c,f,undefined,"homo"),["Oa2"]);
 assert.deepEqual(evidenceConflicts(c,f,m,"homo"),["Oa2","Oa7","Oa26"]);
});
