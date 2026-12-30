import { validateNewProfile, matchFullRingForLookup } from "../../cig-validation";
const SUPABASE_URL=process.env.APOLO_DNA_SUPABASE_URL || "https://rxetfbsvnyzdcyuzhmfi.supabase.co";
const SUPABASE_KEY="sb_publishable_EffrEgdpf9_YxTAySUnCqA_p5Bu_Q7p";
// Defense in depth: never rely solely on the Next.js proxy to isolate this route.
function isolatedRequest(){
 return process.env.VERCEL_ENV==="preview" ||
  process.env.VERCEL_GIT_COMMIT_REF==="homologacao/cig-validacao" ||
  process.env.NEXT_PUBLIC_APOLO_HOMOLOGATION==="1";
}
function isolationDenied(){return Response.json({error:"Homologação isolada: acesso ao banco de produção bloqueado."},{status:403,headers:{"Cache-Control":"no-store"}})}
function h(r:Request){return{apikey:SUPABASE_KEY,Authorization:r.headers.get("authorization")||"","Content-Type":"application/json"}}
async function readTable(r:Request,table:"dna_profiles"|"dna_historical_profiles"){
 const profiles:unknown[]=[]; let offset=0;
 for(let page=0;page<1000;page++){
  const res=await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=data&order=cig.asc&offset=${offset}&limit=500`,{headers:{...h(r),Prefer:"count=exact"},cache:"no-store"});
  if(!res.ok)return {status:res.status,profiles:[]};
  const rows=await res.json() as {data:unknown}[];
  if(!Array.isArray(rows))return {status:502,profiles:[]};
  profiles.push(...rows.map(x=>x.data));offset+=rows.length;
  const range=res.headers.get("content-range");const total=range?.match(/\/(\d+)$/)?.[1];
  if(total!==undefined&&offset>=Number(total))return {status:200,profiles};
  if(rows.length===0)return total===undefined?{status:200,profiles}:{status:502,profiles:[]};
 }
 return {status:502,profiles:[]};
}

// The historical archive is immutable to API clients; live profiles always take precedence.
// Enrich missing documentary metadata only when the same CIG has identical molecular data.
async function readProfiles(r:Request){
 const [live,archive]=await Promise.all([readTable(r,"dna_profiles"),readTable(r,"dna_historical_profiles")]);
 if(live.status!==200)return live;
 if(archive.status!==200)return archive;
 if(!archive.profiles.length)return {status:403,profiles:[]};
 const merged=new Map<string,any>();
 const key=(p:any)=>typeof p?.cig==="string"?p.cig.trim().toLowerCase():"";
 for(const p of archive.profiles){const id=key(p);if(!id||merged.has(id))return {status:502,profiles:[]};merged.set(id,p);}
 for(const raw of live.profiles){
  const p={...(raw as any)};delete p.verifiedPlantelRing;delete p.identityAudit;const id=key(p);if(!id)return {status:502,profiles:[]};
  const historical=merged.get(id);
  const sameIdentity=historical&&(matchFullRingForLookup(historical.ring,p.ring)||(historical.sample&&p.sample&&String(historical.sample).trim().toUpperCase()===String(p.sample).trim().toUpperCase()));
  const same=sameIdentity&&Object.keys(historical.alleles||{}).length===15&&Object.keys(p.alleles||{}).length===15&&Object.keys(historical.alleles).every(m=>Array.isArray(historical.alleles[m])&&Array.isArray(p.alleles[m])&&JSON.stringify([...historical.alleles[m]].sort())===JSON.stringify([...p.alleles[m]].sort()));
  if(same){
   const enriched={...historical,...p};
   for(const field of ["sex","birthPrinted","sourceRing","sourceFile","page","historicalId","review"]){if(p[field]===undefined||p[field]===null||p[field]===""){if(field!=="review"||Object.keys(historical.alleles).every(m=>JSON.stringify(historical.alleles[m])===JSON.stringify(p.alleles[m])))enriched[field]=historical[field];}}
   if(!p.name||p.name==="Não informado")enriched.name=historical.name||p.name;
   merged.set(id,enriched);
  }else merged.set(id,p);
 }
 return {status:200,profiles:Array.from(merged.values())};
}
export async function GET(r:Request){
 if(isolatedRequest())return isolationDenied();
 try{const result=await readProfiles(r);return result.status===200?Response.json({profiles:result.profiles}):Response.json({error:"Não foi possível consultar perfis DNA."},{status:result.status});}
 catch{return Response.json({error:"Banco DNA indisponível."},{status:503})}
}
export async function PUT(r:Request){
 if(isolatedRequest())return isolationDenied();
 let p:any;try{p=await r.json()}catch{return Response.json({error:"JSON inválido"},{status:400})}
 if(p&&typeof p==="object"&&("verifiedPlantelRing" in p||"identityAudit" in p))return Response.json({error:"Vínculo documental reservado à auditoria do acervo."},{status:400});
 const invalid=validateNewProfile(p);if(invalid)return Response.json({error:invalid},{status:400});
 try{const old=await readProfiles(r);if(old.status!==200)return Response.json({error:"Não foi possível verificar colisões"},{status:old.status});
 const conflict=validateNewProfile(p,old.profiles);if(conflict)return Response.json({error:conflict},{status:409});
 // No upsert: concurrent insertion of an identical CIG must conflict, not overwrite.
 if(old.profiles.some(q=>q!==null&&typeof q==="object"&&"cig" in q&&typeof q.cig==="string"&&q.cig.trim().toLowerCase()===p.cig.trim().toLowerCase()))return Response.json({error:"CIG existente: correção documental auditada obrigatória."},{status:409});
 const res=await fetch(`${SUPABASE_URL}/rest/v1/dna_profiles`,{method:"POST",headers:{...h(r),Prefer:"return=minimal"},body:JSON.stringify({cig:p.cig,data:p,updated_at:new Date().toISOString()})});
 if(res.status===409)return Response.json({error:"Conflito de CIG/anilha detectado pelo banco. Recarregue antes de tentar novamente."},{status:409});
 return res.ok?Response.json({ok:true}):Response.json({error:"Não foi possível gravar o perfil DNA."},{status:res.status});
 }catch{return Response.json({error:"Banco DNA indisponível; gravação não confirmada."},{status:503})}
}
// Hard deletion is disabled until an authorized, audited archival workflow exists.
export async function DELETE(){if(isolatedRequest())return isolationDenied();return Response.json({error:"Exclusão definitiva bloqueada; utilize revisão documental autorizada."},{status:405,headers:{Allow:"GET, PUT"}})}
