"use client";
import { useMemo, useState } from "react";
import { markers, compareEvidenceLocus, observedAlleles } from "./cig-validation";
import { estimateFrequencies, score, type Profile, type Settings } from "./parentage-statistics";
const number=(v:number|null)=>v===null?"—":!Number.isFinite(v)?(v===Infinity?"∞":"—"):v===0?"0":v<.001||v>=1e8?v.toExponential(3):v.toLocaleString("pt-BR",{maximumFractionDigits:4});
const percentage=(v:number|null)=>v===null?"—":(100*v).toLocaleString("pt-BR",{maximumFractionDigits:9})+"%";
type Props={profiles:Profile[];child:Profile;father:Profile;mother?:Profile;duoRole?:"father"|"mother";trioRole?:"father"|"mother";settings:Settings;onSettings?:(s:Settings)=>void;onSelect?:(id:string,role:"father"|"mother")=>void;print?:boolean};
export default function ParentageStatistics({profiles,child,father,mother,duoRole="father",trioRole="father",settings,onSettings,print=false}:Props){
 const testedRole=mother?trioRole:duoRole;
 const candidate=mother&&testedRole==="mother"?mother:father, fixed=mother&&testedRole==="mother"?father:mother;
 const freq=useMemo(()=>estimateFrequencies(profiles,new Set([child.cig,...(fixed?[fixed.cig]:[])]),settings.dash),[profiles,child.cig,fixed?.cig,settings.dash]);
 const result=useMemo(()=>score(child,candidate,fixed,freq,settings),[child,candidate,fixed,freq,settings]);
 const pe=useMemo(()=>result.used?1-result.rows.filter(r=>r.lr!==null).reduce((acc,r)=>acc*(1-r.pe),1):null,[result]);
 const sensitivity=useMemo(()=>[0,.001,.01].map(mutation=>({mutation,...score(child,candidate,fixed,freq,{...settings,mutation,mutationMethod:"exclusion"})})),[child,candidate,fixed,freq,settings]);
 const method=settings.mutationMethod==="exclusion"?"Taxa de mutação / poder de exclusão por marcador":"Modelo de transmissão aleatória";
 const set=(patch:Partial<Settings>)=>onSettings?.({...settings,...patch});
 const dashLabel=settings.dash==="unknown"?"Traço = segundo alelo desconhecido":"Traço = homozigose (hipótese)";
 const altLabel=settings.alternative==="unrelated"?"Genitor alternativo não aparentado":"Genitor alternativo irmão pleno do candidato (cenário)";
 return <section style={{marginTop:24,border:"1px solid #d5dbda",borderRadius:10,padding:16,overflow:"visible"}}>
  <h2>Análise estatística de parentesco</h2><p><b>{testedRole==="mother"?"Maternidade":"Paternidade"} — {candidate.name}</b>{fixed?` • Genitor fixado: ${fixed.name}`:""}</p>
  <p><b>Estimativa experimental Apolo — não é laudo Unigen.</b> Frequências do banco local ({profiles.length} perfis); excluídos o filhote e, no trio, o genitor fixado. O candidato pode integrar a referência. A base pode conter parentes e não representa uma população independente.</p>
  {!print&&<div style={{display:"flex",gap:12,flexWrap:"wrap",margin:"14px 0"}}>
   <label>Interpretação do traço <select value={settings.dash} onChange={e=>set({dash:e.target.value as Settings["dash"]})}><option value="unknown">Alelo desconhecido (padrão)</option><option value="homo">Homozigose — hipótese</option></select></label>
   <label>Hipótese alternativa <select value={settings.alternative} onChange={e=>set({alternative:e.target.value as Settings["alternative"],...(e.target.value==="sibling"?{mutationMethod:"transmission" as const}:{})})}><option value="unrelated">Genitor não aparentado</option><option value="sibling">Irmão pleno do candidato</option></select></label>
   <label>Método de mutação <select value={settings.mutationMethod||"transmission"} onChange={e=>set({mutationMethod:e.target.value as Settings["mutationMethod"]})}><option value="exclusion" disabled={settings.alternative==="sibling"}>Taxa / poder de exclusão (aproximação)</option><option value="transmission">Modelo de transmissão aleatória</option></select></label><label>Mutação — sensibilidade <select value={settings.mutation} onChange={e=>set({mutation:Number(e.target.value)})}><option value={0}>Sem mutação</option><option value={.001}>0,1% por transmissão</option><option value={.01}>1% por transmissão</option></select></label>
  </div>}
  <p>{dashLabel} • {altLabel} • mutação hipotética: {percentage(settings.mutation)} • {method}. Taxas específicas da espécie não validadas.</p>
  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:10,margin:"14px 0"}}>
   {[["Marcadores informativos",result.used+"/15"],["ICP estimado",number(result.icp)],[testedRole==="mother"?"Prob. de maternidade (prior 50%)":"Prob. de paternidade (prior 50%)",percentage(result.pp)],["Poder de exclusão teórico (loci usados)",percentage(pe)]].map(([k,v])=><div key={k} style={{padding:10,border:"1px solid #cbd5d1",borderRadius:8}}><small>{k}</small><div style={{fontSize:21,fontWeight:800}}>{v}</div></div>)}
  </div>
  {(result.divergenceCount>0||result.fixedConflicts.length>0)&&<div style={{padding:12,background:"#fff7e6",border:"1px solid #d9b56a",borderRadius:8,margin:"12px 0"}}><b>{result.mutationLoci.length? "Possível mutação — cenário exploratório":"Divergência genética a investigar"}</b><p>Marcadores incompatíveis pela hipótese selecionada: {result.rows.filter(r=>r.baseLR===0).map(r=>r.marker).join(", ")||"—"}. {result.mutationLoci.length? "Penalização aplicada em "+result.mutationLoci.join(", ")+".":""} {result.fixedConflicts.length?"O genitor fixado também apresenta incompatibilidade em "+result.fixedConflicts.join(", ")+"; o modelo condicional por exclusão não é aplicável.":""} {result.divergenceCount>2?"Mais de duas divergências: aproximação não aplicada.":""} Não comprova mutação nem filiação.</p>
   {settings.alternative==="unrelated"&&<><b>Sensibilidade — taxa / poder de exclusão</b><table style={{width:"100%",fontSize:13}}><thead><tr><th>Taxa hipotética</th><th>ICP estimado</th><th>Probabilidade estimada (prior 50%)</th></tr></thead><tbody>{sensitivity.map(r=><tr key={r.mutation}><td>{percentage(r.mutation)}</td><td>{number(r.icp)}</td><td>{percentage(r.pp)}</td></tr>)}</tbody></table></>}
  </div>}
  <details open={print?true:undefined} style={{marginTop:12}}><summary style={{cursor:"pointer",fontWeight:700}}>Ver índices por marcador e metodologia</summary><div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}><thead><tr><th>Marcador</th><th>Alelo(s) compartilhado(s)</th><th>Frequência(s) Apolo</th><th>Poder de exclusão</th><th>Índice de parentesco</th><th>Interpretação</th></tr></thead><tbody>{result.rows.map(r=><tr key={r.marker} style={{borderBottom:"1px solid #e5e7eb"}}><td>{r.marker}</td><td>{[...new Set(r.shared)].join(" / ")||"—"}</td><td>{[...new Set(r.shared)].map(a=>percentage(freq[r.marker]?.[a]??null)).join(" / ")||"—"}</td><td>{percentage(r.pe)}</td><td style={{fontWeight:700,textAlign:"right"}}>{number(r.lr)}</td><td>{r.adjusted?"Possível mutação — penalizado":r.fixedConflict?"Genitor fixado incompatível":r.baseLR===0?"Divergência":r.lr===null?"Sem dados":"Índice calculado"}</td></tr>)}</tbody></table></div>
  <p style={{fontSize:12,marginTop:12}}>Modelo: razão de verossimilhança por marcador; produto dos índices sob independência. Frequências com pseudocontagem 0,5. Um alelo único no modo desconhecido é tratado como uma observação aleatória; no modo homozigose, como par igual. Poder de exclusão é teórico para os loci usados, genótipos completos, equilíbrio de Hardy–Weinberg e genitor não aparentado, sem mutação. O cenário irmão pleno não corrige toda a endogamia. A aproximação taxa / poder de exclusão usa LR = taxa hipotética / PE por locus apenas quando o LR sem mutação é zero, com alternativa não aparentada e até duas divergências; os outros índices permanecem sem alteração. Não reproduz as taxas ou frequências da Unigen. Probabilidade condicional à hipótese e ao prior de 50%, não confirmação oficial.</p></details>
 </section>;
}

type SearchProfile=Profile & {birthPrinted?:string;sample?:string};
type Role="father"|"mother";
type SearchProps={profiles:SearchProfile[];child?:SearchProfile;fixedFather?:SearchProfile;fixedMother?:SearchProfile;mode:"duo"|"trio";duoRole:Role;trioRole:Role;onRole:(role:Role)=>void;settings:Settings;onSettings?:(s:Settings)=>void;onSelect:(id:string,role:Role,hasFixed:boolean)=>void};
const knownSex=(p:Profile)=>{const s=(p.sex||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();return s==="macho"||s==="m"?"father":s==="femea"||s==="f"?"mother":null};
const dateKey=(s?:string)=>{
 const m=s?.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
 if(!m)return "";
 const day=Number(m[1]),month=Number(m[2]),year=Number(m[3]);
 const date=new Date(Date.UTC(year,month-1,day));
 return date.getUTCFullYear()===year&&date.getUTCMonth()===month-1&&date.getUTCDate()===day?m[3]+m[2]+m[1]:"";
};
const bornLater=(p:SearchProfile,child:SearchProfile)=>{
 const candidateDate=dateKey(p.birthPrinted),childDate=dateKey(child.birthPrinted);
 return Boolean(candidateDate&&childDate&&candidateDate>childDate);
};
const ageAtBirthDays=(p:SearchProfile,child:SearchProfile)=>{
 const a=dateKey(p.birthPrinted),b=dateKey(child.birthPrinted);
 if(!a||!b)return null;
 const utc=(k:string)=>Date.UTC(Number(k.slice(0,4)),Number(k.slice(4,6))-1,Number(k.slice(6,8)));
 return (utc(b)-utc(a))/86400000;
};
export function CandidateSearch({profiles,child,fixedFather,fixedMother,mode,duoRole,trioRole,onRole,settings,onSettings,onSelect}:SearchProps){
 const [open,setOpen]=useState(false),[showConflicts,setShowConflicts]=useState(false),[allSex,setAllSex]=useState(false),[includeLater,setIncludeLater]=useState(false),[refined,setRefined]=useState(true),[offset,setOffset]=useState(0);
 const role=mode==="duo"?duoRole:trioRole, fixed=mode==="trio"?(role==="mother"?fixedFather:fixedMother):undefined;
 const fixedValid=fixed&&fixed.cig!==child?.cig?fixed:undefined;
 const eligible=useMemo(()=>child?profiles.filter(p=>p.cig!==child.cig&&p.cig!==fixedValid?.cig&&(allSex||knownSex(p)===null||knownSex(p)===role)):[],[profiles,child,fixedValid,allSex,role]);
 const laterCount=child?eligible.filter(p=>bornLater(p,child)).length:0;
 const considerMutation=settings.mutationMethod==="exclusion"&&settings.mutation>0&&settings.alternative==="unrelated";
 const ranking=useMemo(()=>{
  if(!open||!child)return [];
  const freq=estimateFrequencies(profiles,new Set([child.cig,...(fixedValid?[fixedValid.cig]:[])]),settings.dash);
  const c=observedAlleles(child), f=fixedValid?observedAlleles(fixedValid):undefined;
  return eligible.filter(p=>includeLater||!bornLater(p,child)).map(p=>{
   const a=observedAlleles(p);const results=markers.map(m=>compareEvidenceLocus(c[m],a[m],f?.[m]));
   const conflicts=results.filter(r=>r==="incompatible").length, shared=results.filter(r=>r==="compatible").length, missing=results.length-conflicts-shared;
   const stats=score(child,p,fixedValid,freq,settings);
   return {p,conflicts,shared,missing,...stats};
  }).filter(x=>x.shared+x.conflicts>0&&x.used>0).sort((a,b)=>(considerMutation?0:a.conflicts-b.conflicts)||(b.log10??-Infinity)-(a.log10??-Infinity)||a.conflicts-b.conflicts||b.shared-a.shared||a.p.ring.localeCompare(b.p.ring,"pt-BR"));
 },[open,child,fixedValid,profiles,eligible,settings,includeLater,considerMutation]);
 const childObserved=child?observedAlleles(child):undefined;
 const available=childObserved?markers.filter(m=>fixedValid?childObserved[m].every(Boolean):childObserved[m].some(Boolean)).length:0;
 const minShared=Math.max(fixedValid?Math.min(6,available):12,available-1);
 const baseMatches=showConflicts?ranking:ranking.filter(x=>considerMutation?x.conflicts<=2&&x.divergenceCount<=2&&x.pp!==null&&x.pp>0:x.conflicts===0&&x.divergenceCount===0);
 const matches=refined&&child?baseMatches.filter(x=>{
  const age=ageAtBirthDays(x.p,child);
  return knownSex(x.p)===role&&(!dateKey(child.birthPrinted)||(age!==null&&age>=365))&&x.used>=12&&x.icp!==null&&x.icp>1&&x.shared>=Math.max(fixedValid?Math.min(4,available):12,minShared-(considerMutation?x.mutationLoci.length:0));
 }):baseMatches;
 const noConflicts=ranking.filter(x=>x.conflicts===0).length;
 const page=Math.min(offset,Math.max(0,Math.ceil(matches.length/20)-1));
 return <section className="no-print" style={{margin:"12px 0 20px",padding:16,border:"1px solid #b9c9c1",borderRadius:10}}>
  <div style={{display:"flex",justifyContent:"space-between",gap:10,alignItems:"center",flexWrap:"wrap"}}><div><h3 style={{margin:0}}>Investigar genealogia</h3><small>Busque possíveis pais ou mães entre os CIGs cadastrados.</small></div><button type="button" disabled={!child} aria-expanded={open} onClick={()=>{setOpen(v=>!v);setOffset(0)}} style={{padding:"9px 14px",border:"1px solid #64748b",borderRadius:6}}>{open?"Fechar investigação":"Buscar possíveis genitores"}</button></div>
  {!child&&<p>Selecione primeiro o CIG do filhote.</p>}
  {open&&child&&<div style={{marginTop:14}}><div className="filters" role="group" aria-label="Genitor a investigar"><button type="button" className={role==="father"?"selected":""} aria-pressed={role==="father"} onClick={()=>{onRole("father");setOffset(0)}}>Buscar pai</button><button type="button" className={role==="mother"?"selected":""} aria-pressed={role==="mother"} onClick={()=>{onRole("mother");setOffset(0)}}>Buscar mãe</button></div>
   <p><b>Filhote:</b> {child.name} — {child.ring}{dateKey(child.birthPrinted)?" • Nasc.: "+child.birthPrinted:" • Nascimento não informado"}<br/><b>{role==="mother"?"Pai":"Mãe"} conhecido(a):</b> {fixedValid?fixedValid.name+" — "+fixedValid.ring:"Não informado — busca em dupla"} </p>
   <div style={{padding:12,background:"#edf5f0",border:"1px solid #b9c9c1",borderRadius:8,margin:"12px 0"}}>
   <label style={{fontWeight:700}}><input type="checkbox" checked={refined} onChange={e=>{setRefined(e.target.checked);if(e.target.checked){setAllSex(false);setIncludeLater(false)}setOffset(0)}}/> Busca refinada (recomendada)</label>
   <p style={{fontSize:13,margin:"6px 0 0"}}>{refined?<>Sexo cadastrado correspondente; {dateKey(child.birthPrinted)?"idade mínima de 365 dias ao nascimento do filhote (critério de triagem); ":"sem data válida do filhote, idade não filtrada; "}índice de parentesco maior que 1; mínimo de 12 marcadores informativos e até {minShared} compatibilidades observadas exigidas conforme as possíveis mutações {fixedValid?"no trio":"na dupla"} ({available} potencialmente verificáveis no filhote). {baseMatches.length-matches.length} candidatos retirados pela triagem refinada.</>:<>Busca ampla: inclui sexo e nascimento não informados, sem idade mínima nem limite de marcadores compatíveis. O filtro de nascimento posterior continua conforme a opção abaixo.</>}</p>
   </div>
   <div style={{margin:"10px 0"}}><label>Mutação na busca <select value={considerMutation?settings.mutation:0} onChange={e=>{onSettings?.({...settings,mutationMethod:"exclusion",alternative:"unrelated",mutation:Number(e.target.value)});setOffset(0)}}><option value={0}>Sem mutação</option><option value={.001}>Até 2 divergências — taxa hipotética 0,1%</option><option value={.01}>Até 2 divergências — taxa hipotética 1%</option></select></label> <small>Não confirma mutações; penaliza os índices incompatíveis.</small></div>
   <div style={{display:"flex",gap:16,flexWrap:"wrap",margin:"10px 0"}}><label><input type="checkbox" checked={showConflicts} onChange={e=>{setShowConflicts(e.target.checked);setOffset(0)}}/> Incluir demais candidatos, mesmo com divergências</label><label><input type="checkbox" checked={allSex} onChange={e=>{setAllSex(e.target.checked);if(e.target.checked)setRefined(false);setOffset(0)}}/> Incluir sexo cadastrado diferente</label><label><input type="checkbox" checked={includeLater} onChange={e=>{setIncludeLater(e.target.checked);if(e.target.checked)setRefined(false);setOffset(0)}}/> Incluir aves nascidas após o filhote</label></div>
   <p><b>{matches.length} candidatos no resultado • {ranking.length} perfis avaliáveis • {noConflicts} sem divergências antes da triagem refinada</b><br/><small>{dateKey(child.birthPrinted)?(includeLater?`${laterCount} aves nascidas após o filhote podem aparecer (filtro de data desativado).`:`${laterCount} aves nascidas após o filhote excluídas da busca.`):"Filhote sem data de nascimento válida: não é possível aplicar o filtro de data."} {considerMutation?"Ordenação por índice genético penalizado.":"Ordenação por menos divergências e maior índice genético."} As probabilidades são estimativas individuais (prior 50%), não somam 100%. Clique em Comparar para abrir a análise completa.</small></p>
   {!matches.length?<p>Nenhum candidato atende aos critérios ativos. Desative a busca refinada ou inclua candidatos com divergências para investigar outras hipóteses.</p>:<div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:13,textAlign:"left"}}><thead><tr><th>Ave / anilha</th><th>Compatíveis</th><th>Divergências</th><th>Sem dados</th><th>Probabilidade estimada</th><th>Ação</th></tr></thead><tbody>{matches.slice(page*20,page*20+20).map(({p,shared,conflicts,missing,pp,mutationLoci})=><tr key={p.cig} style={{borderBottom:"1px solid #e5e7eb"}}><td style={{padding:"9px 4px"}}><b>{p.name}</b>{p.name!==p.ring&&<><br/><small>{p.ring}</small></>}<br/><small>{p.sex||"Sexo não informado"}{p.sample?" • "+p.sample:""}{dateKey(p.birthPrinted)?" • Nasc.: "+p.birthPrinted:" • Nascimento não informado"}{bornLater(p,child)?" • Nascimento registrado posterior ao filhote":""}</small></td><td>{shared}/15</td><td style={{fontWeight:700,color:conflicts?"#b42318":"#087443"}}>{conflicts}{mutationLoci.length>0&&<><br/><small>Possível mutação: {mutationLoci.join(", ")}</small></>}</td><td>{missing}</td><td>{pp===null?"—":(pp*100).toLocaleString("pt-BR",{maximumFractionDigits:4})+"%"}</td><td><button type="button" aria-label={`Comparar ${p.name} — ${p.ring}`} style={{padding:"8px 12px",background:"#183e35",color:"#fff",border:"1px solid #183e35",borderRadius:7,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap",minHeight:36}} onClick={()=>{onSelect(p.cig,role,Boolean(fixedValid));setOpen(false)}}>Comparar</button></td></tr>)}</tbody></table></div>}
   {matches.length>20&&<div className="filters" style={{marginTop:12}}><button type="button" disabled={page===0} onClick={()=>setOffset(page-1)}>Anterior</button><span>{page+1} / {Math.ceil(matches.length/20)}</span><button type="button" disabled={(page+1)*20>=matches.length} onClick={()=>setOffset(page+1)}>Próxima</button></div>}
   <p style={{fontSize:12}}>Sem divergências observadas não significa filiação confirmada; confira os alelos faltantes, a anilha e os laudos originais.</p>
  </div>}
 </section>;
}
