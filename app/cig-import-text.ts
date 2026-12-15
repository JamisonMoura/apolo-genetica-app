import { markers, extractCertificateSample } from "./cig-validation";
export function parseCertificateText(text:string){
 const normalized=text.replace(/\s+/g," ").trim();
 // Exactly one certificate. Never infer values from neighboring marker names,
 // dates, barcodes or unrelated PDF objects.
 const rows=[...normalized.matchAll(/\bLoco\s*:\s*((?:Oa\d+|Un\d+)(?:\s+(?:Oa\d+|Un\d+))*)\s+Alelos\s*:\s*(.*?)(?=\s+As informações\b|\s+Solicitante\b|$)/gi)];
 if(rows.length!==1)return null;
 const labels=rows[0][1].split(/\s+/);
 if(labels.length!==markers.length||labels.some((m,i)=>m.toLowerCase()!==markers[i].toLowerCase()))return null;
 const row=rows[0][2].trim();
 const pairs=[...row.matchAll(/(\d{1,3}|-)\s*\/\s*(\d{1,3}|-)/g)];
 if(pairs.length!==markers.length||row.replace(/(\d{1,3}|-)\s*\/\s*(\d{1,3}|-)/g,"").trim()||pairs.some(p=>p.slice(1).some(v=>v!=="-"&&Number(v)<=0)))return null;
 const alleles=Object.fromEntries(markers.map((m,i)=>[m,pairs[i].slice(1).map(v=>v==="-"?"":v)]));
 // Cross-check the printed allele sequence when present; this is not barcode decoding.
 const codes=new Set([...normalized.matchAll(/\*([0-9-]{20,})\*/g)].map(m=>m[1]));
 const expectedCode=pairs.map(p=>p[1]+p[2]).join("");
 if(codes.size>0&&(codes.size!==1||!codes.has(expectedCode)))return null;
 const rings=[...normalized.matchAll(/\bID\s*\(?anilha\)?\s*[:\-]?\s*(.*?)\s+(?=Nome\b|Data de Nasc\b|Informações\b)/gi)];
 if(rings.length!==1||!rings[0][1].trim())return null;
 const ring=rings[0][1].trim();
 let name=(normalized.match(/\bNome\s*[:\-]?\s*(.*?)\s+(?=Data de Nasc\b|Informações\b)/i)?.[1]||"").trim();
 if(/^não informado$/i.test(name))name="";
 // CIG is a provisional local identifier, never evidence of a laboratory-issued ID.
 return {profile:{cig:ring,name,ring,sample:extractCertificateSample(normalized),alleles},filled:markers.filter(m=>alleles[m].some(Boolean)).length};
}
