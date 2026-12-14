import test from "node:test";import assert from "node:assert/strict";import {markers,suffix,validate,compareLocus,profileStatus,reviewedAlleles,sameFullRing,validateNewProfile} from "../app/cig-validation.ts";
const profile=()=>({cig:"A",name:"Ave",ring:"SP AAA 000123",alleles:Object.fromEntries(markers.map(m=>[m,["120","122"]])),review:Object.fromEntries(markers.map(m=>[m,{status:"confirmed",snapshot:'["120","122"]'}]))});
test("seis dígitos",()=>{assert.equal(suffix("SP AAA 000123"),"000123");assert.equal(suffix("123"),"")});
test("15 conferidos",()=>assert.equal(validate(profile()),null));
test("UN38 pendente",()=>{const p=profile();delete p.review.UN38;assert.ok(validate(p))});
test("edição invalida conferência",()=>{const p=profile();p.alleles.UN38=["120","124"];assert.ok(validate(p))});
test("colisão",()=>assert.ok(validate(profile(),[{cig:"B",ring:"RJ BBB 000123"}])));
test("certificado divergente",()=>assert.ok(validate({...profile(),sourceRing:"000124"})));
test("inconclusivo explícito",()=>{const p=profile();p.alleles.UN38=["120",""];p.review.UN38={status:"inconclusive",snapshot:'["120",""]',reason:"Laudo sem segundo alelo"};assert.equal(validate(p),null);delete p.review.UN38.reason;assert.ok(validate(p))});
test("comparação parcial",()=>assert.equal(compareLocus(["120",""],["120","122"]),"inconclusive"));
test("trio",()=>{assert.equal(compareLocus(["120","122"],["122","124"],["120","126"]),"compatible");assert.equal(compareLocus(["120","122"],["124","126"],["120","126"]),"incompatible")});

test("legado não conferido fica pendente",()=>{const p=profile();delete p.review;assert.equal(profileStatus(p),"pending");assert.deepEqual(reviewedAlleles(p).UN38,["",""])});
test("perfil conferido libera alelos",()=>{const p=profile();assert.equal(profileStatus(p),"confirmed");assert.deepEqual(reviewedAlleles(p).UN38,["120","122"])});
test("inconclusivo não entra na comparação",()=>{const p=profile();p.review.UN38={status:"inconclusive",snapshot:'["120","122"]',reason:"Laudo inconclusivo"};assert.equal(profileStatus(p),"inconclusive");assert.deepEqual(reviewedAlleles(p).UN38,["",""]);assert.deepEqual(reviewedAlleles(p).Oa2,["120","122"])});

test("colisão histórica bloqueia ambos os perfis",()=>{const p=profile();const other={...profile(),cig:"B"};assert.equal(profileStatus(p,[p,other]),"pending");assert.deepEqual(reviewedAlleles(p,[p,other]).UN38,["",""]);assert.equal(profileStatus(other,[p,other]),"pending")});

test("mesmo CIG não autoriza trocar anilha completa com sufixo idêntico",()=>{const p=profile();assert.ok(validate(p,[{...p,ring:"RJ BBB 000123"}]));assert.ok(validate({...p,sourceRing:"RJ BBB 000123"}));assert.equal(validate({...p,sourceRing:"000123"}),null)});
test("mesmo CIG não autoriza trocar nome ou amostra já documentados",()=>{const p={...profile(),sample:"098552"};assert.ok(validate({...p,name:"Outra ave"},[p]));assert.ok(validate({...p,sample:"T4200"},[p]));assert.ok(validate({...p,sample:""},[p]));assert.equal(validate(p,[p]),null)});
test("amostra repetida entre CIGs distintos entra em quarentena",()=>{const p={...profile(),sample:"098552"};assert.ok(validate(p,[{...p,cig:"B",ring:"RJ 000124"}]));assert.equal(validate(p,[{...p,cig:"B",ring:"RJ 000124",sample:"98552"}]),null)});

test("associação individual requer anilha completa e não só seis dígitos",()=>{assert.equal(sameFullRing("SP AAA 000123","RJ BBB 000123"),false);assert.equal(sameFullRing("SP AAA 000123","000123"),false);assert.equal(sameFullRing("000123","000123"),false);assert.equal(sameFullRing("sp aaa 000123"," SP AAA 000123 "),true);assert.equal(sameFullRing("SP AAA 123","SP AAA 123"),false);assert.equal(sameFullRing(undefined,null),false)});

test("nova gravação exige anilha completa na API e no preview",()=>{const p=profile();assert.ok(validateNewProfile({...p,ring:"000123"}));assert.ok(validateNewProfile({...p,sourceRing:"000123"}));assert.ok(validateNewProfile({...p,sourceRing:"RJ BBB 000123"}));assert.equal(validateNewProfile(p),null);assert.equal(validateNewProfile({...p,sourceRing:"sp aaa 000123"}),null);assert.ok(validateNewProfile(p,[{...p,cig:"B"}]));});
