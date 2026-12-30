type Field={label:string;value:string;detail?:string};
type Stats={assessment?:string;subject:string;context:string;settings:string;metrics:Field[];fixed:string;warningTitle:string;warning:string;sensitivity:string[][];indices:string[][];methodology:string};
export type DnaReport={birds:Field[];summary:Field[];comparison:string[][];verdict:string;interpretation:string;stats?:Stats;additionalStats?:Stats[];joint?:{context:string;summary:string;table:string[][];warning:string};note:string};
const tidy=(s:string)=>s.replace(/\s+/g," ").trim();
const val=(el:Element|null|undefined)=>tidy(el?.textContent||"");
const tableRows=(el:Element|null)=>el?Array.from(el.querySelectorAll("tr")).map(r=>Array.from(r.querySelectorAll("th,td")).map(val)):[];
function reportData(root:HTMLElement):DnaReport{
 const birds=Array.from(root.querySelectorAll(".dna-report-ident > div")).map(e=>({label:val(e.querySelector("span")),value:val(e.querySelector("b")),detail:val(e.querySelector("small"))}));
 const summary=Array.from(root.querySelectorAll(".dna-report-summary > div")).map(e=>({label:val(e.querySelector("small")),value:val(e.querySelector("b")),detail:val(e.querySelectorAll("small")[1])}));
 const analyses=Array.from(root.querySelectorAll("[data-pdf-stats]")).map(st=>{const alert=st.querySelector("[data-pdf-alert]");return {assessment:val(st.querySelector("[data-pdf-assessment]")),subject:val(st.querySelector("[data-pdf-subject]")),context:val(st.querySelector("[data-pdf-context]")),settings:val(st.querySelector("[data-pdf-settings]")),metrics:Array.from(st.querySelectorAll("[data-pdf-metric]")).map(e=>({label:val(e.querySelector("small")),value:val(e.querySelector("div"))})),fixed:val(st.querySelector("[data-pdf-fixed]")),warningTitle:val(alert?.querySelector("b")),warning:val(alert?.querySelector("p")),sensitivity:tableRows(alert?.querySelector("table")||null),indices:tableRows(st.querySelector("details table")),methodology:val(st.querySelector("details p"))};});
 const [stats,...additionalStats]=analyses;const j=root.querySelector("[data-pdf-joint]");const joint=j?{context:val(j.querySelector("[data-joint-context]")),summary:val(j.querySelector("[data-joint-summary]")),table:tableRows(j.querySelector("[data-joint-table]")),warning:val(j.querySelector("[data-joint-warning]"))}:undefined;
 return {birds,summary,comparison:tableRows(root.querySelector(":scope > table")),verdict:val(root.querySelector(".dna-report-conclusion h2")),interpretation:val(root.querySelector(".dna-report-conclusion p")),stats,additionalStats,joint,note:val(root.querySelector("footer p"))};
}
type Logo={width:number;height:number;hex:string};
function getLogo(root:HTMLElement):Logo|undefined{
 try{const img=root.querySelector("header img") as HTMLImageElement|null;if(!img?.complete||!img.naturalWidth)return;
 const canvas=document.createElement("canvas");const scale=Math.min(1,360/img.naturalWidth,180/img.naturalHeight);canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));const ctx=canvas.getContext("2d");if(!ctx)return;ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);const raw=atob(canvas.toDataURL("image/jpeg",.87).split(",")[1]);return {width:canvas.width,height:canvas.height,hex:Array.from(raw,c=>c.charCodeAt(0).toString(16).padStart(2,"0")).join("")};
 }catch{return undefined;}
}
export function buildDnaPdf(data:DnaReport,logo?:Logo):Uint8Array{
 const W=595.28,H=841.89,M=34, CW=W-2*M, B=45;
 const C={navy:"071b35",blue:"173b6c",gold:"c99b43",pale:"f4f7fa",white:"ffffff",ink:"10233e",muted:"52657a",line:"dfe5ec",green:"14774d",amber:"966815",red:"ac343b"};
 const color=(hex:string)=>[0,2,4].map(i=>(parseInt(hex.slice(i,i+2),16)/255).toFixed(3)).join(" ");
 const clean=(v:string)=>v.replace(/[–—]/g,"-").replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/∞/g,"infinito").replace(/≤/g,"<=").replace(/≥/g,">=");
 const hexText=(v:string)=>Array.from(clean(v)).map(c=>{const n=c.charCodeAt(0);return (n===0x2022?149:n>=32&&n<=255?n:63).toString(16).padStart(2,"0")}).join("");
 const num=(v:number)=>v.toFixed(2);
 const line=(v:string,x:number,y:number,size:number,bold=false,ink=C.ink)=>"BT "+color(ink)+" rg /F"+(bold?2:1)+" "+size+" Tf "+num(x)+" "+num(y)+" Td <"+hexText(v)+"> Tj ET\n";
 const rect=(x:number,y:number,w:number,h:number,ink:string)=>color(ink)+" rg "+[x,y,w,h].map(num).join(" ")+" re f\n";
 const stroke=(x:number,y:number,w:number,h:number,ink=C.line)=>color(ink)+" RG 0.65 w "+[x,y,w,h].map(num).join(" ")+" re S\n";
 // Conservative Helvetica advance estimates, including Portuguese accented letters.
 const width=(s:string,size:number,bold=false)=>Array.from(clean(s)).reduce((sum,c)=>{const a=c.normalize("NFD")[0];return sum+(/[ilI.,:;!|' ]/.test(a)?.29:/[mwMW@%&]/.test(a)?.85:/[A-Z0-9]/.test(a)?.64:/[frt()\[\]\/-]/.test(a)?.39:.56)},0)*size*(bold?1.06:1);
 const wrap=(s:string,w:number,size:number,bold=false)=>{const result:string[]=[];let row="";for(const word of tidy(s).split(" ")){if(!word)continue;if(width(word,size,bold)>w){if(row){result.push(row);row=""}let part="";for(const ch of word){if(part&&width(part+ch,size,bold)>w){result.push(part);part=""}part+=ch}row=part;continue;}const next=row?row+" "+word:word;if(row&&width(next,size,bold)>w){result.push(row);row=word}else row=next;}if(row)result.push(row);return result.length?result:[""];};
 let y=0,stream="",pageLabel="";const pages:string[]=[];
 const header=(title:string,subtitle:string)=>{stream=rect(0,H-74,W,74,C.navy)+rect(0,H-77,W,3,C.gold);let x=M;
 if(logo){const maxW=77,maxH=49,s=Math.min(maxW/logo.width,maxH/logo.height),w=logo.width*s,h=logo.height*s;stream+=rect(M,H-61,85,49,C.white)+"q "+num(w)+" 0 0 "+num(h)+" "+num(M+(85-w)/2)+" "+num(H-61+(49-h)/2)+" cm /Logo Do Q\n";x=M+98;}
 stream+=line("CRIADOURO APOLO  |  GENÉTICA JK",x,H-21,9,true,"eed49d")+line(title,x,H-41,17,true,C.white)+line(subtitle,x,H-57,Math.min(9,(W-M-x)/Math.max(1,width(subtitle,1))),false,"eed49d");};
 const start=(title:string,subtitle:string)=>{if(stream)pages.push(stream);pageLabel=title;header(title,subtitle);y=H-92;};
 const more=()=>start(pageLabel,"Continuação do relatório");
 const ensure=(h:number)=>{if(y-h<B)more();};
 const title=(s:string)=>{ensure(27);stream+=rect(M,y-12,3,14,C.gold)+line(s,M+9,y-10,12,true,C.navy);y-=22;};
 const paragraph=(s:string,size=9.2,ink=C.muted,space=7)=>{if(!s)return;const leading=size+3;for(const l of wrap(s,CW,size)){ensure(leading);stream+=line(l,M,y-size,size,false,ink);y-=leading;}y-=space;};
 const block=(s:string,text:string,kind:"neutral"|"warn"|"good"="neutral")=>{const head=wrap(s,CW-24,11,true),body=wrap(text,CW-24,9);const h=14+head.length*14+body.length*12+8;ensure(h);const edge=kind==="warn"?C.amber:kind==="good"?C.green:C.gold;stream+=rect(M,y-h,CW,h,kind==="warn"?"fff7e6":C.pale)+rect(M,y-h,3,h,edge);let top=y-12;for(const l of head){stream+=line(l,M+12,top-8,11,true,C.navy);top-=14;}for(const l of body){stream+=line(l,M+12,top-8,9,false,C.ink);top-=12;}y-=h+9;};
 const cards=(fields:Field[],type:"bird"|"metric",cols=fields.length)=>{if(!fields.length)return;const gap=7,w=(CW-gap*(cols-1))/cols;for(let i=0;i<fields.length;i+=cols){let fs=fields.slice(i,i+cols);const variants=fs.map(f=>({f,labels:wrap(f.label,w-16,8,true),values:wrap(f.value,w-16,type==="bird"?12:14,true),details:wrap(f.detail||"",w-16,8)}));const h=Math.max(...variants.map(o=>14+o.labels.length*10+o.values.length*(type==="bird"?14:16)+(o.f.detail?o.details.length*10:0)+4));ensure(h);variants.forEach((o,j)=>{const x=M+j*(w+gap);stream+=rect(x,y-h,w,h,C.pale)+stroke(x,y-h,w,h)+rect(x,y-h,w,2,C.gold);let top=y-9;for(const s of o.labels){stream+=line(s,x+8,top-7,8,true,C.blue);top-=10;}for(const s of o.values){const sz=type==="bird"?12:14;stream+=line(s,x+8,top-sz,sz,true,C.navy);top-=sz+2;}if(o.f.detail)for(const s of o.details){stream+=line(s,x+8,top-7,8,false,C.muted);top-=10;}});y-=h+9;}};
 const table=(rows:string[][],ratios:number[],size:number,heading?:string,statusCol=-1)=>{if(!rows.length)return;const count=rows[0].length,ws=ratios.length===count?ratios.map(r=>r*CW):Array(count).fill(CW/count);const leading=size+2.5;
 const cells=(row:string[],isHeader:boolean)=>ws.map((w,i)=>wrap(row[i]||"",w-12,size,isHeader));
 const height=(row:string[],isHeader:boolean)=>Math.max(...cells(row,isHeader).map(c=>c.length))*leading+(isHeader?10:5);
 const draw=(row:string[],index:number,isHeader:boolean)=>{const arr=cells(row,isHeader),h=height(row,isHeader);stream+=rect(M,y-h,CW,h,isHeader?C.navy:index%2?C.pale:C.white);let x=M;arr.forEach((cell,j)=>{const state=row[j]||"",ink=isHeader?C.white:j===statusCol?(/incompatível|divergência/i.test(state)?C.red:/dados ausentes/i.test(state)?C.muted:/parcial|possível|pelos dois|sem alelo|insuficientes|sem dados|mutação/i.test(state)?C.amber:/compatível|alelo compartilhado/i.test(state)?C.green:C.ink):C.ink;cell.forEach((l,k)=>{stream+=line(l,x+6,y-(isHeader?6:3)-size-k*leading,size,isHeader||j===0||j===statusCol,ink)});x+=ws[j];});y-=h;};
 const headerHeight=height(rows[0],true);if(heading){ensure(headerHeight+height(rows[1]||rows[0],false)+24);title(heading);}draw(rows[0],0,true);
 rows.slice(1).forEach((row,i)=>{const h=height(row,false);if(y-h<B){more();if(heading)title(heading+" (continuação)");draw(rows[0],0,true);}draw(row,i+1,false);});stream+=rect(M,y,CW,.6,C.line);y-=11;};
 const mode=data.summary.find(f=>/modalidade/i.test(f.label))?.value||"Comparação";
 const date=data.summary.find(f=>/data de emissão/i.test(f.label))?.value||"";
 start("Relatório de parentesco por DNA",mode+(date?"  |  Emissão: "+date:""));
 title("Aves analisadas");cards(data.birds,"bird",Math.max(1,data.birds.length));
 const markers=data.summary.filter(f=>!/modalidade|data de emissão/i.test(f.label));
 const analyses=[...(data.stats?[data.stats]:[]),...(data.additionalStats||[])];
 const highlights=analyses.flatMap(st=>{const prob=st.metrics.find(f=>/prob\./i.test(f.label));return prob?[{label:prob.label,value:prob.value,detail:"Estimativa condicional"}]:[]});
 title("Resultado da comparação");cards([...markers,...highlights],"metric",Math.max(1,markers.length+highlights.length));
 const explanation=analyses.length>1?"Paternidade e maternidade avaliadas no mesmo trio. As duas probabilidades são condicionais ao outro genitor e não representam uma probabilidade conjunta do casal.":data.stats?.assessment||"Interpretação dos marcadores observados. Consulte os critérios e as limitações no detalhamento técnico.";
 block(data.verdict,explanation,/nenhuma (incompatibilidade|divergência)/i.test(data.verdict)?"good":/incompatibilidade|divergência/i.test(data.verdict)?"warn":"neutral");
 const n=data.comparison[0]?.length||0;
 table(data.comparison,n===5?[.13,.19,.19,.19,.30]:[.16,.25,.25,.34],9.2,"Comparação dos 15 marcadores",n-1);
 title("Interpretação técnica");paragraph(data.interpretation,9.0);
 if(data.joint){start("Filiação conjunta do casal","Quatro hipóteses");paragraph(data.joint.context);paragraph(data.joint.summary);table(data.joint.table,[.65,.35],9,"Hipóteses de filiação");paragraph(data.joint.warning);}
 // Statistical details remain separate from the primary result.
 if(analyses.length){for(const st of analyses){
 start(analyses.length>1?(/maternidade/i.test(st.subject)?"Análise de maternidade":"Análise de paternidade"):"Análise estatística",st.subject||"Estimativa experimental de parentesco");
 title("Índices de parentesco");cards(st.metrics,"metric",4);
 paragraph(st.context);paragraph(st.settings);paragraph(st.fixed);
 if(st.warningTitle)block(st.warningTitle,st.warning,"warn");
 if(st.sensitivity.length)table(st.sensitivity,[.29,.29,.42],9,"Sensibilidade à taxa de mutação");
 const method=()=>{ensure(24+wrap(st.methodology,CW,8.8).length*11.8+wrap(data.note,CW,8.8).length*11.8+14);title("Metodologia e limitações");paragraph(st.methodology,8.8);paragraph(data.note,8.8);};
 if(st.warningTitle){method();start("Detalhamento dos marcadores",st.subject||"Análise estatística de parentesco");table(st.indices,[.105,.16,.21,.16,.15,.215],9.1,"Índices por marcador",5);}else{table(st.indices,[.105,.16,.21,.16,.15,.215],8.3,"Índices por marcador",5);method();}
 }}else{title("Nota técnica");paragraph(data.note);}
 if(stream)pages.push(stream);
 const count=pages.length,font=3+count*2,logoId=font+2,objects:string[]=[];
 objects[1]="<< /Type /Catalog /Pages 2 0 R >>";objects[2]="<< /Type /Pages /Count "+count+" /Kids ["+pages.map((_,i)=>(3+i*2)+" 0 R").join(" ")+"] >>";
 pages.forEach((s,i)=>{const id=3+i*2,footer=rect(M,39,CW,.7,C.gold)+line("Apolo Genética | Uso interno. Não substitui laudo laboratorial.",M,24,8,false,C.muted)+line("Página "+(i+1)+" de "+count,W-101,24,8,true,C.navy),content=s+footer;objects[id]="<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /Font << /F1 "+font+" 0 R /F2 "+(font+1)+" 0 R >>"+(logo?" /XObject << /Logo "+logoId+" 0 R >>":"")+" >> /Contents "+(id+1)+" 0 R >>";objects[id+1]="<< /Length "+content.length+" >>\nstream\n"+content+"endstream";});
 objects[font]="<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";objects[font+1]="<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
 if(logo){const img=logo.hex+">\n";objects[logoId]="<< /Type /XObject /Subtype /Image /Width "+logo.width+" /Height "+logo.height+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter [/ASCIIHexDecode /DCTDecode] /Length "+img.length+" >>\nstream\n"+img+"endstream";}
 let pdf="%PDF-1.4\n",offsets=[0];for(let i=1;i<objects.length;i++){offsets[i]=pdf.length;pdf+=i+" 0 obj\n"+objects[i]+"\nendobj\n";}const xref=pdf.length;pdf+="xref\n0 "+objects.length+"\n0000000000 65535 f \n"+offsets.slice(1).map(o=>String(o).padStart(10,"0")+" 00000 n \n").join("")+"trailer\n<< /Size "+objects.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";return new TextEncoder().encode(pdf);
}
export function downloadDnaReport(root:HTMLElement,cig:string){
 const data=reportData(root);if(!data.comparison.length)throw new Error("Não há conteúdo de comparação para exportar.");
 const bytes=buildDnaPdf(data,getLogo(root)),url=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:"application/pdf"}));
 const a=document.createElement("a");a.href=url;a.download="Apolo_Genetica_"+cig.replace(/[^a-zA-Z0-9_-]/g,"_")+".pdf";document.body.appendChild(a);
 try{a.click();}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),120000);}
}
