import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

// Exercise actual route handlers directly, without the Next proxy.
const compile = (path) => ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 }
}).outputText;
const asModule = (code) => "data:text/javascript;base64," + Buffer.from(code).toString("base64");
const validation = asModule(compile("../app/cig-validation.ts"));
const route = compile("../app/api/dna-profiles/route.ts").replace(
  /(["'])\.\.\/\.\.\/cig-validation\1/, JSON.stringify(validation)
);
const handlers = await import(asModule(route));

test("DNA handlers deny isolated requests before any network access or JSON parsing", async () => {
  const keys = ["VERCEL_ENV", "VERCEL_GIT_COMMIT_REF", "NEXT_PUBLIC_APOLO_HOMOLOGATION"];
  const old = Object.fromEntries(keys.map(k => [k, process.env[k]]));
  const realFetch = globalThis.fetch;
  let networkCalls = 0;
  globalThis.fetch = async () => { networkCalls++; throw new Error("Network forbidden in this test"); };
  try {
    for (const [key, value] of [
      ["VERCEL_ENV", "preview"],
      ["VERCEL_GIT_COMMIT_REF", "homologacao/cig-validacao"],
      ["NEXT_PUBLIC_APOLO_HOMOLOGATION", "1"]
    ]) {
      for (const k of keys) delete process.env[k];
      process.env[key] = value;
      for (const method of ["GET", "PUT", "DELETE"]) {
        const req = new Request("https://synthetic.invalid/api/dna-profiles", {
          method, ...(method === "PUT" ? { body: "not-json" } : {})
        });
        const result = await handlers[method](req);
        assert.equal(result.status, 403, key + " " + method);
        assert.equal(result.headers.get("cache-control"), "no-store");
      }
    }
    assert.equal(networkCalls, 0);
  } finally {
    globalThis.fetch = realFetch;
    for (const k of keys) {
      if (old[k] === undefined) delete process.env[k];
      else process.env[k] = old[k];
    }
  }
});
