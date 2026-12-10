import { validate } from "../../cig-validation";
const SUPABASE_URL=process.env.APOLO_DNA_SUPABASE_URL || "https://rxetfbsvnyzdcyuzhmfi.supabase.co";
const SUPABASE_KEY="sb_publishable_EffrEgdpf9_YxTAySUnCqA_p5Bu_Q7p";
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
 try{const result=await readProfiles(r);return result.status===200?Response.json({profiles:result.profiles}):Response.json({error:"Não foi possível consultar perfis DNA."},{status:result.status});}
 catch{return Response.json({error:"Banco DNA indisponível."},{status:503})}
}
export async function PUT(r:Request){
 let p:any;try{p=await r.json()}catch{return Response.json({error:"JSON inválido"},{status:400})}
 const invalid=validate(p);if(invalid)return Response.json({error:invalid},{status:400});
 try{const old=await readProfiles(r);if(old.status!==200)return Response.json({error:"Não foi possível verificar colisões"},{status:old.status});
 const conflict=validate(p,old.profiles);if(conflict)return Response.json({error:conflict},{status:409});
 const res=await fetch(`${SUPABASE_URL}/rest/v1/dna_profiles?on_conflict=cig`,{method:"POST",headers:{...h(r),Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({cig:p.cig,data:p,updated_at:new Date().toISOString()})});
 if(res.status===409)return Response.json({error:"Conflito de CIG/anilha detectado pelo banco. Recarregue antes de tentar novamente."},{status:409});
 return res.ok?Response.json({ok:true}):Response.json({error:"Não foi possível gravar o perfil DNA."},{status:res.status});
 }catch{return Response.json({error:"Banco DNA indisponível; gravação não confirmada."},{status:503})}
}
export async function DELETE(r:Request){const cig=new URL(r.url).searchParams.get("cig");if(!cig)return Response.json({error:"cig is required"},{status:400});const res=await fetch(`${SUPABASE_URL}/rest/v1/dna_profiles?cig=eq.${encodeURIComponent(cig)}`,{method:"DELETE",headers:h(r)});return res.ok?Response.json({ok:true}):Response.json({error:await res.text()},{status:res.status})}
