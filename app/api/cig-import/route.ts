import {parseCertificateText} from "../../cig-import-text";
export const runtime="nodejs";
// Limited reader: only explicit literal text operators. Unsupported encodings,
// compressed streams or scanned pages must fail closed rather than guess.
function decodePdfStrings(bytes:Uint8Array){
 const latin=new TextDecoder("latin1").decode(bytes);
 if(!latin.startsWith("%PDF-"))return "";
 const chunks=[...latin.matchAll(/\(((?:[^()\\]|\\.)*)\)\s*Tj\b/g)].map(x=>x[1].replace(/\\([()\\])/g,"$1"));
 return chunks.join(" ");
}
export async function POST(req:Request){
 if(!(req.headers.get("authorization")||"").startsWith("Bearer "))return Response.json({error:"Não autorizado."},{status:401});
 const fd=await req.formData(),file=fd.get("file");if(!(file instanceof File))return Response.json({error:"Selecione um PDF."},{status:400});
 if(file.type!=="application/pdf"&&!file.name.toLowerCase().endsWith(".pdf"))return Response.json({error:"O arquivo precisa ser PDF."},{status:400});
 if(file.size>30*1024*1024)return Response.json({error:"PDF muito grande. Limite: 30 MB."},{status:413});
 const bytes=new Uint8Array(await file.arrayBuffer()),text=decodePdfStrings(bytes),result=parseCertificateText(text);
 if(!result)return Response.json({error:"O leitor não identificou uma tabela única com 15 pares e anilha explícita. Use a conferência manual do CIG original; nenhum dado foi salvo.",needsVisualRead:true},{status:422});
 return Response.json(result)
}