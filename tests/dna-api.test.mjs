import assert from "node:assert/strict";
import test from "node:test";
import {createServer} from "node:http";
import {once} from "node:events";
import {startNext} from "./next-runtime.mjs";
import {markers} from "../app/cig-validation.ts";
const make=(cig="SYNTH-A",ring="000123")=>({cig,name:"Ave sintética",ring,alleles:Object.fromEntries(markers.map(m=>[m,["120","122"]])),review:Object.fromEntries(markers.map(m=>[m,{status:"confirmed",snapshot:'["120","122"]'}]))});
test("DNA API rejects incomplete reviews, late-page collisions, upstream failures; accepts valid synthetic profiles",async()=>{
 let rows=Array.from({length:501},(_,i)=>({data:make("SYNTH-"+i,String(100000+i))}));rows[500]={data:make("SYNTH-LATE","000123")};
 let posts=0,readFailure=false,writeConflict=false;
 const mock=createServer(async(req,res)=>{
  const url=new URL(req.url,"http://localhost");
  if(url.pathname!=="/rest/v1/dna_profiles"){res.writeHead(404).end();return}
  if(req.method==="GET"){if(readFailure){res.writeHead(503).end();return}const offset=Number(url.searchParams.get("offset")||0);const data=rows.slice(offset,offset+500);res.writeHead(200,{"Content-Type":"application/json","Content-Range":offset+"-"+(offset+data.length-1)+"/"+rows.length});res.end(JSON.stringify(data));return}
  if(req.method==="POST"){posts++;for await(const _ of req){}res.writeHead(writeConflict?409:201).end();return}res.writeHead(405).end();
 });
 mock.listen(0,"127.0.0.1");await once(mock,"listening");let app;
 try{
 app=await startNext("http://127.0.0.1:"+mock.address().port);
 const call=(p)=>fetch(app.url+"/api/dna-profiles",{method:"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer synthetic"},body:JSON.stringify(p)});
 let p=make();delete p.review.UN38;assert.equal((await call(p)).status,400);assert.equal(posts,0);
 assert.equal((await call(make())).status,409);assert.equal(posts,0);
 p=make("SYNTH-NEW","000124");p.sourceRing="000125";assert.equal((await call(p)).status,400);
 assert.equal((await call(make("SYNTH-NEW","000124"))).status,200);assert.equal(posts,1);
 writeConflict=true;assert.equal((await call(make("SYNTH-NEW","000124"))).status,409);assert.equal(posts,2);
 readFailure=true;assert.equal((await call(make("SYNTH-NEW","000124"))).status,503);assert.equal(posts,2);
 assert.equal((await fetch(app.url+"/api/dna-profiles")).status,503);
 const denied=await fetch(app.url+"/api/cig-import",{method:"POST"});assert.equal(denied.status,401);
 const fd=new FormData();fd.set("file",new Blob(["%PDF-1.4\n%%EOF"],{type:"application/pdf"}),"synthetic.pdf");
 assert.equal((await fetch(app.url+"/api/cig-import",{method:"POST",headers:{Authorization:"Bearer synthetic"},body:fd})).status,422);
 }finally{if(app)await app.stop();await new Promise(resolve=>mock.close(resolve))}
});
