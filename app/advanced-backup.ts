import {validProfileBank,type Profile} from "./parentage-statistics";
const schema="apolo.cig.encrypted.v1";
const chars=(v:Uint8Array)=>Array.from(v,x=>x.toString(16).padStart(2,"0")).join("");
const bytes=(v:string)=>{if(!/^[0-9a-f]+$/i.test(v)||v.length%2)throw Error("Arquivo inválido.");return Uint8Array.from(v.match(/../g)!,x=>parseInt(x,16))};
async function keyFor(pass:string,salt:Uint8Array<ArrayBuffer>){
 if(pass.length<12)throw Error("Use uma senha com pelo menos 12 caracteres.");
 const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(pass),"PBKDF2",false,["deriveKey"]);
 return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:600000,hash:"SHA-256"},k,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
export async function encryptBank(profiles:Profile[],pass:string){
 if(!validProfileBank(profiles)||!profiles.length)throw Error("Banco vazio ou inválido; nenhum backup gerado.");
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
 const payload=new TextEncoder().encode(JSON.stringify({schema,count:profiles.length,createdAt:new Date().toISOString(),profiles}));
 const data=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:new TextEncoder().encode(schema)},await keyFor(pass,salt),payload);
 return JSON.stringify({schema,salt:chars(salt),iv:chars(iv),ciphertext:chars(new Uint8Array(data))});
}
export async function verifyBackup(raw:string,pass:string){
 if(raw.length>40_000_000)throw Error("Arquivo excede o limite de verificação.");
 const x=JSON.parse(raw);if(x?.schema!==schema||typeof x.salt!=="string"||x.salt.length!==32||typeof x.iv!=="string"||x.iv.length!==24||typeof x.ciphertext!=="string")throw Error("Formato de backup incompatível.");
 try{const result=await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes(x.iv),additionalData:new TextEncoder().encode(schema)},await keyFor(pass,bytes(x.salt)),bytes(x.ciphertext));
 const payload=JSON.parse(new TextDecoder().decode(result));if(payload.schema!==schema||!validProfileBank(payload.profiles)||!payload.profiles.length||payload.count!==payload.profiles.length)throw Error("Conteúdo inválido.");
 return {count:payload.count,createdAt:payload.createdAt,profiles:payload.profiles as Profile[]};
 }catch{throw Error("Senha incorreta, arquivo danificado ou inválido. Nenhum registro foi alterado.")}
}
