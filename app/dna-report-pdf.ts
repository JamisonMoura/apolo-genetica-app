type PdfBlock={kind:"heading"|"text";text:string}|{kind:"table";rows:string[][]};
const tidy=(s:string)=>s.replace(/\s+/g," ").trim();
function reportBlocks(root:HTMLElement):PdfBlock[]{
 const blocks:PdfBlock[]=[];
 const walk=(el:Element)=>{
  const tag=el.tagName.toLowerCase();
  if(["img","button","input","select","script","style"].includes(tag))return;
  if(tag==="table"){const rows=Array.from(el.querySelectorAll("tr")).map(row=>Array.from(row.querySelectorAll("th,td")).map(cell=>tidy(cell.textContent||"")));if(rows.length)blocks.push({kind:"table",rows});return;}
  if(["h1","h2","h3","summary"].includes(tag)){const text=tidy(el.textContent||"");if(text)blocks.push({kind:"heading",text});return;}
  if(["p","small","b","strong","span","em"].includes(tag)){const text=tidy(el.textContent||"");if(text)blocks.push({kind:"text",text});return;}
  if(!el.children.length){const text=tidy(el.textContent||"");if(text)blocks.push({kind:"text",text});return;}
  for(const node of Array.from(el.childNodes)){if(node.nodeType===1)walk(node as Element);else if(node.nodeType===3){const text=tidy(node.textContent||"");if(text)blocks.push({kind:"text",text});}}
 };
 walk(root);return blocks;
}
export function buildDnaPdf(blocks:PdfBlock[]):Uint8Array{
 const W=595.28,H=841.89,M=42,contentWidth=W-2*M, bottom=55;
 const color=(hex:string)=>[0,2,4].map(i=>(parseInt(hex.slice(i,i+2),16)/255).toFixed(3)).join(" ");
 const hexText=(v:string)=>Array.from(v.replace(/[–—]/g,"-").replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/∞/g,"infinito").replace(/≤/g,"<=").replace(/≥/g,">=")).map(c=>{const n=c.charCodeAt(0);return (n===0x2022?149:n>=32&&n<=255?n:63).toString(16).padStart(2,"0")}).join("");
 const line=(v:string,x:number,y:number,size:number,bold=false,ink="10233e")=>"BT "+color(ink)+" rg /F"+(bold?2:1)+" "+size+" Tf "+x.toFixed(2)+" "+y.toFixed(2)+" Td <"+hexText(v)+"> Tj ET\n";
 const rect=(x:number,y:number,w:number,h:number,ink:string)=>color(ink)+" rg "+[x,y,w,h].map(n=>n.toFixed(2)).join(" ")+" re f\n";
 const wrap=(s:string,max:number)=>{const out:string[]=[];let current="";for(const word of tidy(s).split(" ")){if(!word)continue;if(word.length>max){if(current){out.push(current);current=""}for(let i=0;i<word.length;i+=max)out.push(word.slice(i,i+max));continue;}if(current&&current.length+word.length+1>max){out.push(current);current=word}else current+=(current?" ":"")+word;}if(current)out.push(current);return out.length?out:[""];};
 const streams:string[]=[];let stream="",y=0;
 const newPage=()=>{if(stream)streams.push(stream);stream=rect(0,H-82,W,82,"071b35")+rect(0,H-85,W,3,"c99b43")+line("CRIADOURO APOLO  |  GENÉTICA",M,H-26,10,true,"eed49d")+line("Relatório de comparação de parentesco",M,H-50,19,true,"ffffff")+line("Análise interna de marcadores STR",M,H-66,10,false,"eed49d");y=H-106;};
 const ensure=(h:number)=>{if(y-h<bottom)newPage();};
 newPage();
 for(const block of blocks){
  if(block.kind!=="table"){
   const heading=block.kind==="heading",size=heading?13:10,leading=heading?17:14;
   const lines=wrap(block.text,Math.floor(contentWidth/(size*.55)));
   if(heading)ensure(leading*2);
   for(const v of lines){ensure(leading);stream+=line(v,M,y,size,heading,heading?"071b35":"10233e");y-=leading;}y-=heading?6:3;continue;
  }
  const n=Math.max(...block.rows.map(r=>r.length));if(!n)continue;
  const col=contentWidth/n,sz=n>=6?7.4:8.5,lh=sz+3;
  const draw=(row:string[],header:boolean,index:number)=>{
   const cells=Array.from({length:n},(_,i)=>wrap(row[i]||"",Math.max(6,Math.floor((col-10)/(sz*.57)))));
   const h=Math.max(...cells.map(c=>c.length))*lh+10;
   if(y-h<bottom&&!header){newPage();draw(block.rows[0],true,0);}
   if(y-h<bottom&&header)newPage();
   stream+=rect(M,y-h,contentWidth,h,header?"e6edf7":index%2?"f4f7fa":"ffffff");
   cells.forEach((cell,i)=>cell.forEach((t,j)=>{stream+=line(t,M+i*col+5,y-5-sz-j*lh,sz,header,header?"071b35":"10233e")}));
   y-=h;
  };
  block.rows.forEach((row,i)=>draw(row,i===0,i));y-=12;
 }
 if(stream)streams.push(stream);
 const count=streams.length,font=3+count*2,objects:string[]=[];
 objects[1]="<< /Type /Catalog /Pages 2 0 R >>";
 objects[2]="<< /Type /Pages /Count "+count+" /Kids ["+streams.map((_,i)=>(3+i*2)+" 0 R").join(" ")+"] >>";
 streams.forEach((s,i)=>{const id=3+i*2;const content=s+line("Apolo Genética - uso interno; não substitui laudo laboratorial.",M,30,8,false,"65758a")+line("Página "+(i+1)+" de "+count,W-105,30,8,true,"071b35");objects[id]="<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /Font << /F1 "+font+" 0 R /F2 "+(font+1)+" 0 R >> >> /Contents "+(id+1)+" 0 R >>";objects[id+1]="<< /Length "+content.length+" >>\nstream\n"+content+"endstream";});
 objects[font]="<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
 objects[font+1]="<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
 let pdf="%PDF-1.4\n",offsets=[0];
 for(let i=1;i<objects.length;i++){offsets[i]=pdf.length;pdf+=i+" 0 obj\n"+objects[i]+"\nendobj\n";}
 const xref=pdf.length;
 pdf+="xref\n0 "+objects.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+objects.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
 return new TextEncoder().encode(pdf);
}
export function downloadDnaReport(root:HTMLElement,cig:string){
 const blocks=reportBlocks(root);if(!blocks.length)throw new Error("Não há conteúdo de comparação para exportar.");
 const bytes=buildDnaPdf(blocks),url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:"application/pdf"}));
 const a=document.createElement("a");a.href=url;a.download="Apolo_Genetica_"+cig.replace(/[^a-zA-Z0-9_-]/g,"_")+".pdf";document.body.appendChild(a);
 try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),120000);}
}
