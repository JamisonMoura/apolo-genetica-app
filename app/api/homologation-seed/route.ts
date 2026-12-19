import { brotliDecompressSync } from "node:zlib";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = {"Cache-Control":"private, no-store, max-age=0","X-Content-Type-Options":"nosniff"};
// The Vercel preview is SSO-protected. The snapshot is a server-only,
// branch-scoped environment variable, not a public repository file.
export async function GET() {
 if(process.env.VERCEL_ENV!=="preview" || process.env.VERCEL_GIT_COMMIT_REF!=="homologacao/cig-validacao") {
  return Response.json({error:"Base privada disponível somente na homologação."},{status:404,headers});
 }
 const seed=process.env.APOLO_HOMOLOGATION_SEED_BR;
 if(!seed)return Response.json({error:"Base de homologação não configurada."},{status:503,headers});
 try{
  const profiles=JSON.parse(brotliDecompressSync(Buffer.from(seed,"base64"),{maxOutputLength:4*1024*1024}).toString("utf8"));
  if(!Array.isArray(profiles)||profiles.length!==722)throw new Error("Invalid snapshot");
  const ids=new Set<string>();
  for(const p of profiles){
   if(typeof p.cig!=="string"||!p.cig.trim()||typeof p.ring!=="string"||!p.alleles||Object.keys(p.alleles).length!==15||ids.has(p.cig.trim().toLowerCase()))throw new Error("Invalid profile");
   ids.add(p.cig.trim().toLowerCase());
   for(const [m,r] of Object.entries(p.review||{})){
    (r as {snapshot?:string}).snapshot=JSON.stringify(p.alleles[m]);
   }
  }
  return Response.json({profiles},{headers});
 }catch{
  return Response.json({error:"Base de homologação indisponível; nenhum perfil foi alterado."},{status:503,headers});
 }
}
