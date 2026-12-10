import assert from "node:assert/strict";
import test from "node:test";
import {startNext} from "./next-runtime.mjs";
// Legacy version targeted dist/server/index.js (Vinext). This app uses Next.js.
test("Next.js renders application title, locale and development preview metadata",async()=>{
 const app=await startNext();
 try{const response=await fetch(app.url);assert.equal(response.status,200);assert.match(response.headers.get("content-type"),/^text\/html\b/i);const html=await response.text();assert.match(html,/<html[^>]*lang="pt-BR"/);assert.match(html,/<title>Apolo Genética<\/title>/);assert.match(html,/<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i)}finally{await app.stop()}
});
