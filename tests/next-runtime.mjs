import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {once} from "node:events";
import {setTimeout as delay} from "node:timers/promises";
import {fileURLToPath} from "node:url";
export async function startNext(upstream="http://127.0.0.1:1"){
 const probe=createServer();probe.listen(0,"127.0.0.1");await once(probe,"listening");const port=probe.address().port;await new Promise(resolve=>probe.close(resolve));
 const url="http://127.0.0.1:"+port;
 const child=spawn(process.execPath,[fileURLToPath(new URL("../node_modules/next/dist/bin/next",import.meta.url)),"start","-H","127.0.0.1","-p",String(port)],{env:{...process.env,APOLO_DNA_SUPABASE_URL:upstream,NEXT_TELEMETRY_DISABLED:"1"},stdio:["ignore","pipe","pipe"]});
 let logs="";child.stdout.on("data",d=>logs+=d);child.stderr.on("data",d=>logs+=d);
 const stop=async()=>{if(child.exitCode!==null||child.signalCode)return;const exited=once(child,"exit");child.kill();await exited};
 for(let i=0;i<100;i++){if(child.exitCode!==null)break;try{const response=await fetch(url,{signal:AbortSignal.timeout(500)});if(response.ok)return {url,stop}}catch{}await delay(150)}
 await stop();throw Error("Next start failed: "+logs);
}
