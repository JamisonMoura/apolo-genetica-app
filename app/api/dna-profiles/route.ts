import { validateNewProfile } from "../../cig-validation";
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
async function readProfiles(r:Request){
 const profiles:unknown[]=[]; let offset=0;
 for(let page=0;page<1000;page++){
  const res=await fetch(`${SUPABASE_URL}/rest/v1/dna_profiles?select=data&order=cig.asc&offset=${offset}&limit=500`,{headers:{...h(r),Prefer:"count=exact"},cache:"no-store"});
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
export async function GET(r:Request){
 if(isolatedRequest())return isolationDenied();
 try{const result=await readProfiles(r);return result.status===200?Response.json({profiles:result.profiles}):Response.json({error:"Não foi possível consultar perfis DNA."},{status:result.status});}
 catch{return Response.json({error:"Banco DNA indisponível."},{status:503})}
}
export async function PUT(r:Request){
 if(isolatedRequest())return isolationDenied();
 let p:any;try{p=await r.json()}catch{return Response.json({error:"JSON inválido"},{status:400})}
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
