import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const file=process.argv[2];
if(!file) throw new Error('Uso: node scripts/apolo-audit-historical.mjs banco.json');
const raw=readFileSync(file), rows=JSON.parse(raw.toString('utf8'));
if(!Array.isArray(rows)) throw new Error('Banco deve ser um array.');
const markers=['Oa2','Oa7','Oa26','Oa35','UN5','UN7','UN10','UN13','UN14','UN15','UN19','UN21','UN30','UN34','UN38'];
const text=v=>typeof v==='string'?v.trim().toUpperCase():'';
// Loose keys are flags for human review only, never proof of identity.
const ringKey=v=>text(v).replace(/\s*-\s*[MF]$/,'').replace(/[^A-Z0-9]/g,'');
const suffix=v=>text(v).match(/\d{6}$/)?.[0]||'';
const validPair=v=>Array.isArray(v)&&v.length===2&&v.every(a=>typeof a==='string'&&(a===''||(/^\d{1,3}$/.test(a)&&Number(a)>0)));
const brief=p=>({cig:p.cig,ring:p.ring,sample:p.sample,historicalId:p.historicalId,sourceFile:p.sourceFile,page:p.page});
function groups(key){const m=new Map();for(const p of rows){const k=key(p);if(!k)continue;if(!m.has(k))m.set(k,[]);m.get(k).push(brief(p));}return [...m].filter(([,v])=>v.length>1).map(([key,profiles])=>({key,profiles}));}
const ids=new Set(rows.map(p=>p.historicalId).filter(Number.isInteger));
const result={sha256:createHash('sha256').update(raw).digest('hex'),total:rows.length,historical:ids.size,withoutHistoricalId:rows.filter(p=>!Number.isInteger(p.historicalId)).length,missingHistoricalIds:Array.from({length:716},(_,i)=>i+1).filter(i=>!ids.has(i)),invalidStructure:rows.filter(p=>Object.keys(p.alleles||{}).length!==15||markers.some(m=>!validPair(p.alleles?.[m]))).map(brief),noSixDigitSuffix:rows.filter(p=>!suffix(p.ring)).length,incompleteAlleles:rows.filter(p=>markers.some(m=>!validPair(p.alleles?.[m])||p.alleles[m].some(a=>!a))).length,incompleteUN38:rows.filter(p=>!validPair(p.alleles?.UN38)||p.alleles.UN38.some(a=>!a)).length,missingReview:rows.filter(p=>Object.keys(p.review||{}).length!==15).length,cigCollisions:groups(p=>text(p.cig)),sampleCollisions:groups(p=>text(p.sample)),suffixCollisions:groups(p=>suffix(p.ring)),looseRingCollisions:groups(p=>ringKey(p.ring))};
console.log(JSON.stringify(result,null,2));
