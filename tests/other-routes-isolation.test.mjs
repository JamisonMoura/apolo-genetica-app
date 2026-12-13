import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import ts from "typescript";

const compile = path => ts.transpileModule(readFileSync(new URL(path, import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 }
}).outputText;
const asModule = code => "data:text/javascript;base64," + Buffer.from(code).toString("base64");
const guard = asModule(compile("../app/server-preview-guard.ts"));
const routes = { birds: ["GET", "PUT", "DELETE"], "deleted-birds": ["GET", "POST"], plans: ["GET", "POST"] };

test("every database route is covered by direct preview isolation tests", () => {
  const dirs = readdirSync(new URL("../app/api/", import.meta.url), { withFileTypes: true })
    .filter(x => x.isDirectory()).map(x => x.name).sort();
  assert.deepEqual(dirs, [...Object.keys(routes), "dna-profiles", "cig-import"].sort());
});

test("all other database handlers deny isolated calls before parsing or networking", async () => {
  const keys = ["VERCEL_ENV", "VERCEL_GIT_COMMIT_REF", "NEXT_PUBLIC_APOLO_HOMOLOGATION"];
  const old = Object.fromEntries(keys.map(k => [k, process.env[k]]));
  const realFetch = globalThis.fetch;
  let networkCalls = 0;
  globalThis.fetch = async () => { networkCalls++; throw new Error("Network forbidden"); };
  try {
    for (const [name, methods] of Object.entries(routes)) {
      const code = compile("../app/api/" + name + "/route.ts").replace(
        /(["'])\.\.\/\.\.\/server-preview-guard\1/, JSON.stringify(guard)
      );
      const handlers = await import(asModule(code));
      assert.deepEqual(Object.keys(handlers).filter(k => /^[A-Z]+$/.test(k)).sort(), [...methods].sort());
      for (const [key, value] of [[keys[0], "preview"], [keys[1], "homologacao/cig-validacao"], [keys[2], "1"]]) {
        for (const k of keys) delete process.env[k];
        process.env[key] = value;
        for (const method of methods) {
          const request = new Request("https://synthetic.invalid/api/" + name + "?name=SYNTHETIC", {
            method, ...(["PUT","POST"].includes(method) ? { body: "not-json" } : {})
          });
          const response = await handlers[method](request);
          assert.equal(response.status, 403, name + " " + method + " " + key);
          assert.equal(response.headers.get("cache-control"), "no-store");
        }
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
