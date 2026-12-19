import assert from "node:assert/strict";
import test from "node:test";
import {createServer} from "node:http";
import {once} from "node:events";
import {startNext} from "./next-runtime.mjs";
import {markers} from "../app/cig-validation.ts";
const make=(cig="SYNTH-A",ring="AAA SP 3.0 000123")=>({cig,name:"Ave sintética",ring,alleles:Object.fromEntries(markers.map(m=>[m,["120","122"]])),review:Object.fromEntries(markers.map(m=>[m,{status:"confirmed",snapshot:'["120","122"]'}]))});
test("DNA API rejects incomplete reviews, late-page collisions, upstream failures; accepts valid synthetic profiles",async()=>{
 let rows=Array.from({length:501},(_,i)=>({data:make("SYNTH-"+i,"AAA SP 3.0 "+String(100000+i))}));rows[500]={data:make("SYNTH-LATE","000123")};
 let reads=0,posts=0,deletes=0,readFailure=false,writeConflict=false;
 const mock=createServer(async(req,res)=>{
  const url=new URL(req.url,"http://localhost");
  if(url.pathname==="/rest/v1/dna_historical_profiles"&&req.method==="GET"){const data=[{data:make("ARCHIVE-ONLY","AAA SP 3.0 999999")}];res.writeHead(200,{"Content-Type":"application/json","Content-Range":"0-0/1"});res.end(JSON.stringify(data));return}
  if(url.pathname!=="/rest/v1/dna_profiles"){res.writeHead(404).end();return}
  if(req.method==="GET"){reads++;if(readFailure){res.writeHead(503).end();return}const offset=Number(url.searchParams.get("offset")||0);const data=rows.slice(offset,offset+500);res.writeHead(200,{"Content-Type":"application/json","Content-Range":offset+"-"+(offset+data.length-1)+"/"+rows.length});res.end(JSON.stringify(data));return}
  if(req.method==="POST"){posts++;assert.equal(url.searchParams.has("on_conflict"),false);assert.equal(req.headers.prefer,"return=minimal");for await(const _ of req){}res.writeHead(writeConflict?409:201).end();return}if(req.method==="DELETE"){deletes++;res.writeHead(204).end();return}res.writeHead(405).end();
 });
 mock.listen(0,"127.0.0.1");await once(mock,"listening");let app;
 try{
 app=await startNext("http://127.0.0.1:"+mock.address().port);
 const call=(p)=>fetch(app.url+"/api/dna-profiles",{method:"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer synthetic"},body:JSON.stringify(p)});
 let p=make();delete p.review.UN38;assert.equal((await call(p)).status,400);assert.equal(posts,0);
 assert.equal((await call(make("SYNTH-BARE","000124"))).status,400);
 assert.equal((await call({...make("SYNTH-BARE-SOURCE","AAA SP 3.0 000124"),sourceRing:"000124"})).status,400);
 assert.equal(reads,0);assert.equal(posts,0);
 assert.equal((await call(make())).status,409);assert.equal(posts,0);
 rows[500]={data:make("SYNTH-LATE","BBB RJ 3.0 000123")};
 assert.equal((await call(make())).status,409);assert.equal(posts,0);
 p=make("SYNTH-NEW","AAA SP 3.0 000124");p.sourceRing="AAA SP 3.0 000125";assert.equal((await call(p)).status,400);
 assert.equal((await call(make("SYNTH-NEW","AAA SP 3.0 000124"))).status,200);assert.equal(posts,1);
 writeConflict=true;assert.equal((await call(make("SYNTH-NEW","AAA SP 3.0 000124"))).status,409);assert.equal(posts,2);
 rows.push({data:make("SYNTH-NEW","AAA SP 3.0 000124")});
 assert.equal((await call(make("SYNTH-NEW","AAA SP 3.0 000124"))).status,409);assert.equal(posts,2);
 const altered=make("SYNTH-NEW","AAA SP 3.0 000124");altered.alleles.UN38=["120","124"];altered.review.UN38.snapshot=JSON.stringify(altered.alleles.UN38);
 assert.equal((await call(altered)).status,409);assert.equal(posts,2);
 assert.equal((await fetch(app.url+"/api/dna-profiles?cig=SYNTH-NEW",{method:"DELETE",headers:{Authorization:"Bearer synthetic"}})).status,405);assert.equal(deletes,0);
 readFailure=true;assert.equal((await call(make("SYNTH-NEW","AAA SP 3.0 000124"))).status,503);assert.equal(posts,2);
 assert.equal((await fetch(app.url+"/api/dna-profiles")).status,503);
 const denied=await fetch(app.url+"/api/cig-import",{method:"POST"});assert.equal(denied.status,401);
 const fd=new FormData();fd.set("file",new Blob(["%PDF-1.4\n%%EOF"],{type:"application/pdf"}),"synthetic.pdf");
 assert.equal((await fetch(app.url+"/api/cig-import",{method:"POST",headers:{Authorization:"Bearer synthetic"},body:fd})).status,422);

 const uploadText=async(text)=>{
  const body=new FormData();
  const literal=text.replace(/[\\()]/g,c=>"\\"+c);
  body.set("file",new Blob(["%PDF-1.4\nBT ("+literal+") Tj ET\n%%EOF"],{type:"application/pdf"}),"synthetic.pdf");
  return fetch(app.url+"/api/cig-import",{method:"POST",headers:{Authorization:"Bearer synthetic"},body});
 };
 const header="Loco: "+markers.join(" ")+" Alelos: ";
 const values=markers.map((m,i)=>i===14?"130 / 420":i===5?"25 / -":(i+20)+" / "+(i+40)).join(" ");
 const certificate=header+values+" Solicitante Teste ID (anilha) AAA SP 3.0 999123 Nome Ave sintetica Data de Nasc. 01/01/2020";
 const imported=await uploadText(certificate);assert.equal(imported.status,200);
 const parsed=await imported.json();assert.equal(parsed.profile.ring,"AAA SP 3.0 999123");assert.deepEqual(parsed.profile.alleles.UN38,["130","420"]);assert.deepEqual(parsed.profile.alleles.UN7,["25",""]);assert.deepEqual(parsed.profile.alleles.Oa2,["20","40"]);
 const printedCode=values.replace(/[\s/]/g,"");
 assert.equal((await uploadText(certificate+" *"+printedCode+"*")).status,200);
 assert.equal((await uploadText(certificate+" *"+printedCode.replace(/420$/,"421")+"*")).status,422);
 assert.equal((await uploadText(certificate+" *"+printedCode+"* *"+printedCode.replace(/420$/,"421")+"*")).status,422);
 assert.equal((await uploadText(certificate+" "+certificate)).status,422);
 assert.equal((await uploadText(certificate.replace("130 / 420",""))).status,422);
 assert.equal((await uploadText(certificate.replace("Oa2 Oa7","Oa7 Oa2"))).status,422);
 assert.equal(posts,2);
 }finally{if(app)await app.stop();await new Promise(resolve=>mock.close(resolve))}
});
