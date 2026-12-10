import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import {startNext} from "./next-runtime.mjs";
import {markers} from "../app/cig-validation.ts";
const {chromium}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const app=await startNext(),browser=await chromium.launch({headless:true});
const make=(cig,ring)=>({cig,name:"Ave "+cig,ring,alleles:Object.fromEntries(markers.map(m=>[m,["120","122"]])),review:Object.fromEntries(markers.map(m=>[m,{status:"confirmed",snapshot:'["120","122"]'}]))});
try{
 for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
  const confirmed=make("CONF","000120"),pending=make("PEND","000121");delete pending.review;
  let profiles=[confirmed,pending],posts=0;
  const ctx=await browser.newContext({viewport,isMobile:viewport.width<500,hasTouch:viewport.width<500,serviceWorkers:"block"});
  try{
   await ctx.addInitScript(()=>{try{localStorage.setItem("apolo-access-token","synthetic-only")}catch{}});
   // All API/auth responses are synthetic; abort every other external request.
   await ctx.route("**/*",async route=>{
    const url=new URL(route.request().url()),method=route.request().method();
    if(url.origin!==app.url){
     if(url.pathname==="/auth/v1/user"&&url.hostname.endsWith(".supabase.co"))return route.fulfill({status:200,headers:{"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"GET, OPTIONS"},json:{id:"synthetic"}});
     return route.abort();
    }
    if(url.pathname==="/api/birds")return route.fulfill({json:{birds:[]}});
    if(url.pathname==="/api/deleted-birds")return route.fulfill({json:[]});
    if(url.pathname==="/api/dna-profiles"){
     if(method==="GET")return route.fulfill({json:{profiles}});
     if(method==="PUT"){posts++;profiles.push(route.request().postDataJSON());return route.fulfill({json:{ok:true}})}
    }
    if(url.pathname.startsWith("/api/"))return route.fulfill({status:404,json:{error:"unmocked API blocked"}});
    return route.continue();
   });
   const page=await ctx.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
   await page.goto(app.url);await page.locator(".app-shell").waitFor();
   if(viewport.width<500)await page.locator(".mobile-menu").click();
   const nav=viewport.width<500?".drawer":".sidebar";
   await page.locator(nav).getByRole("button",{name:"Paternidade DNA",exact:true}).click();
   await page.getByRole("button",{name:"Banco de CIGs (2)"}).waitFor();
   const selectors=page.locator(".dna-parentage select");
   await selectors.nth(0).selectOption("PEND");await selectors.nth(1).selectOption("CONF");
   await page.getByText("Resultado inconclusivo — nenhum locus informativo",{exact:true}).first().waitFor();
   const row=page.locator(".dna-compare-table tbody tr").first();
   assert.equal(await row.locator("input").first().inputValue(),"");assert.equal(await row.locator("input").first().getAttribute("readonly"),"");
   await page.getByRole("button",{name:"Banco de CIGs (2)"}).click();
   assert.equal(await page.getByLabel(/^Conferência /).count(),15);
   await page.getByPlaceholder("Ex.: CIG-0001").fill("NEW-"+viewport.width);
   await page.getByPlaceholder("Ex.: Johann").fill("Ave sintética");
   await page.getByPlaceholder("Ex.: SP 3,0 AAA 000123").fill("SP 000122");
   const save=page.getByRole("button",{name:"Salvar perfil DNA"});
   const blocked=async()=>{let message="";page.once("dialog",async d=>{message=d.message();await d.accept()});await save.click();assert.ok(message,"Expected blocked save");assert.equal(posts,0)};
   await blocked();
   for(const m of markers){const select=page.getByLabel("Conferência "+m,{exact:true});const tr=select.locator("xpath=ancestor::tr");await tr.locator("input").nth(0).fill("120");await tr.locator("input").nth(1).fill("122");await select.selectOption("confirmed")}
   const un38=page.getByLabel("Conferência UN38");await un38.locator("xpath=ancestor::tr").locator("input").nth(1).fill("124");await blocked();
   await un38.selectOption("inconclusive");await blocked();
   await page.getByLabel("Justificativa UN38").fill("Resultado inconclusivo no laudo sintético");await save.click();
   await page.getByRole("button",{name:"Banco de CIGs (3)"}).waitFor();assert.equal(posts,1);assert.equal(profiles.at(-1).review.UN38.status,"inconclusive");
   assert.equal(errors.length,0,errors.join("\n"));
   // A horizontally scrollable table is allowed; the document itself must fit.
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"Document overflows viewport "+viewport.width);
   console.log("PASS browser "+viewport.width+"x"+viewport.height+": navigation, review, invalidation, inconclusive reason, synthetic save");
  }finally{await ctx.close()}
 }
}finally{await browser.close();await app.stop()}
