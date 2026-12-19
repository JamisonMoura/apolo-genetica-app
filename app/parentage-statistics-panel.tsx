"use client";
import { useMemo, useState } from "react";
import { combinedPE, estimateFrequencies, score, type Profile, type Settings } from "./parentage-statistics";
const number=(v:number|null)=>v===null?"—":!Number.isFinite(v)?(v===Infinity?"∞":"—"):v===0?"0":v<.001||v>=1e8?v.toExponential(3):v.toLocaleString("pt-BR",{maximumFractionDigits:4});
const percentage=(v:number|null)=>v===null?"—":(100*v).toLocaleString("pt-BR",{maximumFractionDigits:9})+"%";
type Props={profiles:Profile[];child:Profile;father:Profile;mother?:Profile;duoRole?:"father"|"mother";settings:Settings;onSettings?:(s:Settings)=>void;onSelect?:(id:string,role:"father"|"mother")=>void;print?:boolean};
export default function ParentageStatistics({profiles,child,father,mother,duoRole="father",settings,onSettings,onSelect,print=false}:Props){
 const [rank,setRank]=useState(false),[role,setRole]=useState<"father"|"mother">("father"),[sex,setSex]=useState("all");
 const freq=useMemo(()=>estimateFrequencies(profiles,new Set([child.cig,...(mother?[mother.cig]:[])]),settings.dash),[profiles,child.cig,mother?.cig,settings.dash]);
 const result=useMemo(()=>score(child,father,mother,freq,settings),[child,father,mother,freq,settings]);
 const pe=useMemo(()=>combinedPE(freq,Boolean(mother)),[freq,mother]);
 const ranking=useMemo(()=>{
  if(!rank||print)return [];
  const fixed=mother?(role==="mother"?father:mother):undefined;
  const f=estimateFrequencies(profiles,new Set([child.cig,...(fixed?[fixed.cig]:[])]),settings.dash);
  return profiles.filter(p=>p.cig!==child.cig&&p.cig!==fixed?.cig&&(sex==="all"||p.sex?.toLowerCase()===sex))
   .map(p=>({p,...score(child,p,fixed,f,settings)})).filter(x=>x.used>0)
   .sort((a,b)=>(b.log10??-Infinity)-(a.log10??-Infinity)||b.used-a.used).slice(0,20);
 },[rank,print,role,sex,profiles,child,father,mother,settings]);
 const set=(patch:Partial<Settings>)=>onSettings?.({...settings,...patch});
 const dashLabel=settings.dash==="unknown"?"Traço = segundo alelo desconhecido":"Traço = homozigose (hipótese)";
 const altLabel=settings.alternative==="unrelated"?"Genitor alternativo não aparentado":"Genitor alternativo irmão pleno do candidato (cenário)";
 return <section style={{marginTop:24,border:"1px solid #d5dbda",borderRadius:10,padding:16,overflow:"visible"}}>
  <h2>Análise estatística de parentesco</h2>
  <p><b>Estimativa experimental Apolo — não é laudo Unigen.</b> Frequências do banco local ({profiles.length} perfis); excluídos o filhote e, no trio, o genitor fixado. O candidato pode integrar a referência. A base pode conter parentes e não representa uma população independente.</p>
  {!print&&<div style={{display:"flex",gap:12,flexWrap:"wrap",margin:"14px 0"}}>
   <label>Interpretação do traço <select value={settings.dash} onChange={e=>set({dash:e.target.value as Settings["dash"]})}><option value="unknown">Alelo desconhecido (padrão)</option><option value="homo">Homozigose — hipótese</option></select></label>
   <label>Hipótese alternativa <select value={settings.alternative} onChange={e=>set({alternative:e.target.value as Settings["alternative"]})}><option value="unrelated">Genitor não aparentado</option><option value="sibling">Irmão pleno do candidato</option></select></label>
   <label>Mutação — sensibilidade <select value={settings.mutation} onChange={e=>set({mutation:Number(e.target.value)})}><option value={0}>Sem mutação</option><option value={.001}>0,1% por transmissão</option><option value={.01}>1% por transmissão</option></select></label>
  </div>}
  <p>{dashLabel} • {altLabel} • mutação: {percentage(settings.mutation)} (modelo simplificado, não calibrado).</p>
  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(145px,1fr))",gap:10,margin:"14px 0"}}>
   {[["Marcadores informativos",result.used+"/15"],["ICP estimado",number(result.icp)],[!mother&&duoRole==="mother"?"Prob. de maternidade (prior 50%)":"Prob. de paternidade (prior 50%)",percentage(result.pp)],["Poder de exclusão teórico",percentage(pe)]].map(([k,v])=><div key={k} style={{padding:10,border:"1px solid #cbd5d1",borderRadius:8}}><small>{k}</small><div style={{fontSize:21,fontWeight:800}}>{v}</div></div>)}
  </div>
  <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}><thead><tr><th>Marcador</th><th>Alelo(s) compartilhado(s)</th><th>Frequência(s) Apolo</th><th>Índice de parentesco</th></tr></thead><tbody>{result.rows.map(r=><tr key={r.marker} style={{borderBottom:"1px solid #e5e7eb"}}><td>{r.marker}</td><td>{[...new Set(r.shared)].join(" / ")||"—"}</td><td>{[...new Set(r.shared)].map(a=>percentage(freq[r.marker]?.[a]??null)).join(" / ")||"—"}</td><td style={{fontWeight:700,textAlign:"right"}}>{number(r.lr)}</td></tr>)}</tbody></table></div>
  <p style={{fontSize:12,marginTop:12}}>Modelo: razão de verossimilhança por marcador; produto dos índices sob independência. Frequências com pseudocontagem 0,5. Um alelo único no modo desconhecido é tratado como uma observação aleatória; no modo homozigose, como par igual. Poder de exclusão é teórico para genótipos completos, equilíbrio de Hardy–Weinberg e genitor não aparentado, sem mutação. O cenário irmão pleno não corrige toda a endogamia. Probabilidade condicional à hipótese e ao prior de 50%, não confirmação oficial.</p>
  {!print&&<><button type="button" onClick={()=>setRank(x=>!x)} style={{padding:"9px 14px",border:"1px solid #64748b",borderRadius:6}}>{rank?"Ocultar ranking":"Buscar possíveis genitores no banco"}</button>{rank&&<div style={{marginTop:14}}>
   <h3>Ranking exploratório de candidatos</h3>
   <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>{mother&&<label>Pesquisar <select value={role} onChange={e=>setRole(e.target.value as "father"|"mother")}><option value="father">Possível pai (mãe fixada)</option><option value="mother">Possível mãe (pai fixado)</option></select></label>}<label>Sexo cadastrado <select value={sex} onChange={e=>setSex(e.target.value)}><option value="all">Todos</option><option value="macho">Macho</option><option value="fêmea">Fêmea</option></select></label></div>
   <p>Os 20 maiores ICPs entre os candidatos pesquisados. Sexo e idade devem ser conferidos; a ordem não comprova filiação. A referência permanece fixa dentro da busca.</p>
   <div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse",fontSize:13}}><thead><tr><th>Ave / anilha</th><th>Marcadores</th><th>ICP</th><th>Ação</th></tr></thead><tbody>{ranking.map(({p,used,icp})=><tr key={p.cig} style={{borderBottom:"1px solid #e5e7eb"}}><td>{p.name}<br/><small>{p.ring}</small></td><td>{used}/15</td><td>{number(icp)}</td><td><button type="button" onClick={()=>onSelect?.(p.cig,mother?role:duoRole)}>Comparar</button></td></tr>)}</tbody></table></div>
  </div>}</>}
 </section>;
}
