import { validateNewProfile } from "./cig-validation";

export const previewMode = process.env.NEXT_PUBLIC_APOLO_HOMOLOGATION === "1";
export const previewToken = "isolated-preview-no-production-token";
const prefix = "apolo-homologacao-v1:";

type Row = Record<string, unknown>;
function read(key: string): Row[] {
  const value = localStorage.getItem(prefix + key);
  if (value === null) return [];
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed) || parsed.some(v => !v || typeof v !== "object" || Array.isArray(v))) {
    throw new Error("Invalid local preview data");
  }
  return parsed as Row[];
}
function write(key: string, rows: Row[]) {
  localStorage.setItem(prefix + key, JSON.stringify(rows));
}
function json(value: unknown, status = 200) {
  return Response.json(value, { status });
}

// Local browser sandbox only. Never sends database requests to Supabase.
// This intentionally does not emulate server concurrency or authentication.
export async function appFetch(input: string, init?: RequestInit): Promise<Response> {
  if (!previewMode) return fetch(input, init);
  const url = new URL(input, window.location.origin);
  if (url.origin !== window.location.origin || !url.pathname.startsWith("/api/")) {
    return json({ error: "Destino externo bloqueado na homologação." }, 403);
  }
  const method = (init?.method || "GET").toUpperCase();
  if (init?.signal?.aborted) throw new DOMException("Aborted", "AbortError");
  if (url.pathname === "/api/cig-import" && method === "POST") return fetch(input, init);
  try {
    const key = url.pathname.slice("/api/".length);
    if (!["birds", "deleted-birds", "plans", "dna-profiles"].includes(key)) {
      return json({ error: "Rota não disponível no ambiente local." }, 403);
    }
    let rows = read(key);
    if (key === "dna-profiles" && method === "GET" && rows.length===0) {
      const seed = await fetch("/api/homologation-seed", {cache:"no-store", credentials:"same-origin"});
      if (seed.ok) {
        const data = await seed.json();
        if (!Array.isArray(data.profiles)||data.profiles.length!==722) throw new Error("Invalid seed");
        // Recheck after async fetch to preserve imports made in another tab.
        rows=read(key);
        if(rows.length===0){write(key,data.profiles);rows=data.profiles;}
      } else if(seed.status!==404) {
        return json({error:"Não foi possível carregar a base privada de homologação. Tente novamente."},503);
      }
    }
    if (method === "GET") {
      if (key === "birds") return json({ birds: rows });
      if (key === "dna-profiles") return json({ profiles: rows });
      return json(rows);
    }
    if (method === "DELETE" && key === "dna-profiles") {
      return json({ error: "Exclusão definitiva bloqueada; utilize revisão documental autorizada." }, 405);
    }
    if (method === "DELETE" && key === "birds") {
      const field = "name";
      const value = url.searchParams.get(field);
      if (!value) return json({ error: "Identificador obrigatório." }, 400);
      write(key, rows.filter(row => row[field] !== value));
      return json({ ok: true });
    }
    if (typeof init?.body !== "string") return json({ error: "JSON inválido." }, 400);
    let body: Row;
    try { body = JSON.parse(init.body); } catch { return json({ error: "JSON inválido." }, 400); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "JSON inválido." }, 400);
    if (key === "dna-profiles" && method === "PUT") {
      const error = validateNewProfile(body);
      if (error) return json({ error }, 400);
      const conflict = validateNewProfile(body, rows);
      if (conflict) return json({ error: conflict }, 409);
      if (rows.some(row => typeof row.cig === "string" && typeof body.cig === "string" && row.cig.trim().toLowerCase() === body.cig.trim().toLowerCase())) {
        return json({ error: "CIG existente: correção documental auditada obrigatória." }, 409);
      }
      write(key, [...rows, body]);
      return json({ ok: true });
    }
    if ((key === "birds" && method === "PUT") || (key === "deleted-birds" && method === "POST")) {
      if (typeof body.name !== "string" || !body.name.trim()) return json({ error: "Nome obrigatório." }, 400);
      write(key, [...rows.filter(row => row.name !== body.name), body]);
      if (key === "deleted-birds") write("birds", read("birds").filter(row => row.name !== body.name));
      return json({ ok: true });
    }
    if (key === "plans" && method === "POST") {
      const same = (row: Row) => row.season === body.season && row.male_name === body.male_name && row.female_name === body.female_name;
      write(key, [...rows.filter(row => !same(row)), body]);
      return json({ ok: true });
    }
    return json({ error: "Operação não disponível." }, 405);
  } catch {
    return json({ error: "Armazenamento local indisponível; gravação não confirmada." }, 503);
  }
}
