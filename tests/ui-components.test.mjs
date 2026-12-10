import assert from "node:assert/strict";
import test from "node:test";
import {startNext} from "./next-runtime.mjs";
// Replaces tests of deleted starter components (progress/chart/sidebar).
test("built application serves actual responsive styles for navigation and DNA tables",async()=>{
 const app=await startNext();
 try{const html=await (await fetch(app.url)).text();const urls=[...new Set([...html.matchAll(/href="([^"]+\.css(?:\?[^"]*)?)"/g)].map(m=>m[1]))];assert.ok(urls.length,"Expected CSS assets in rendered HTML");let css="";
 for(const href of urls){const url=new URL(href,app.url);assert.equal(url.origin,app.url);const response=await fetch(url);assert.equal(response.status,200);css+=await response.text()}
 assert.match(css,/\.mobile-menu\b/);assert.match(css,/\.dna-table-wrap\b/);assert.match(css,/@media/);
 }finally{await app.stop()}
});
