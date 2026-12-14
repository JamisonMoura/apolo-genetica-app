import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { markers } from "../app/cig-validation.ts";

test("isolated preview refuses existing DNA changes and hard deletes, preserving its local row", async () => {
  const store = new Map();
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: {
    getItem: key => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value)
  }});
  globalThis.window = { location: { origin: "https://synthetic.invalid" } };
  process.env.NEXT_PUBLIC_APOLO_HOMOLOGATION = "1";
  const source = readFileSync(new URL("../app/preview-client.ts", import.meta.url), "utf8")
    .replace('"./cig-validation"', JSON.stringify(new URL("../app/cig-validation.ts", import.meta.url).href));
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { appFetch, previewMode } = await import("data:text/javascript;base64," + Buffer.from(compiled).toString("base64"));
  assert.equal(previewMode, true);
  const p = { cig:"SYNTH-A", name:"Synthetic", ring:"AAA SP 3.0 000123",
    alleles:Object.fromEntries(markers.map(m=>[m,["120","122"]])),
    review:Object.fromEntries(markers.map(m=>[m,{status:"confirmed",snapshot:'["120","122"]'}])) };
  const put = p => appFetch("/api/dna-profiles", {method:"PUT",body:JSON.stringify(p)});
  assert.equal((await put({...p,ring:"000123"})).status,400);
  assert.equal((await put({...p,sourceRing:"000123"})).status,400);
  assert.deepEqual((await (await appFetch("/api/dna-profiles")).json()).profiles,[]);
  assert.equal((await put(p)).status,200);
  assert.equal((await put({...p,cig:"SYNTH-B",ring:"BBB RJ 3.0 000123"})).status,409);
  const changed = structuredClone(p);
  changed.alleles.UN38 = ["120","124"];
  changed.review.UN38.snapshot = JSON.stringify(changed.alleles.UN38);
  assert.equal((await put(changed)).status,409);
  assert.equal((await put({...p,cig:"synth-a"})).status,409);
  assert.equal((await appFetch("/api/dna-profiles?cig=SYNTH-A",{method:"DELETE"})).status,405);
  assert.deepEqual((await (await appFetch("/api/dna-profiles")).json()).profiles,[p]);
});
