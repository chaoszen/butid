import {charge,type Usage} from "./billing";
import {forwardChat,normalizeUsage} from "./upstream";
import type {ExecutionPlan,Journal} from "./execute-chat";
import type {AccountLedger} from "./account-ledger";
type Ledger=Pick<AccountLedger,"reserve"|"settle">;
// Internal only: caller must provide verified reservation bounds.
export async function executeStream(plan:ExecutionPlan,ledger:Ledger,journal:Journal,send:typeof fetch){
 if(plan.body.stream!==true)throw new Error("stream required");
 const {secret,body,allowedHosts,...snapshot}=plan;
 if(!await journal.claim(snapshot))throw new Error("duplicate dispatch");
 let upstream:Response;
 try{
 await ledger.reserve(plan.id,plan.keyId,plan.maximum);
 upstream=await forwardChat(plan.base,allowedHosts,secret,body,plan.upstreamModel,send);
 if(!upstream.ok||!upstream.body||!upstream.headers.get("content-type")?.includes("text/event-stream"))throw new Error("invalid upstream stream");
 }catch(e){await journal.reconcile(plan.id);throw e;}
 const reader=upstream.body!.getReader(),decoder=new TextDecoder("utf-8",{fatal:true}),encoder=new TextEncoder();
 let buffer="",usage:Usage|undefined,terminal=false,closed=false;
 let serial:Promise<void>=Promise.resolve();
 const reconcile=async()=>{if(!closed){closed=true;await journal.reconcile(plan.id);}};
 const stream=new ReadableStream<Uint8Array>({
 pull(controller){
 serial=serial.then(async()=>{
 if(closed)return;
 try{
 while(true){
 const match=/\r?\n\r?\n/.exec(buffer);
 if(match){
 const frame=buffer.slice(0,match.index);buffer=buffer.slice(match.index+match[0].length);
 if(frame.length>1048576)throw new Error("oversized frame");
 const data=frame.split(/\r?\n/).filter(l=>l.startsWith("data:")).map(l=>l.slice(5).trimStart()).join("\n");
 if(!data)continue;
 if(terminal)throw new Error("data after terminal");
 if(data==="[DONE]"){terminal=true;continue;}
 const obj=JSON.parse(data);
 if(!obj||typeof obj!=="object"||obj.error||!Array.isArray(obj.choices))throw new Error("invalid stream event");
 if(obj.usage!=null){if(usage)throw new Error("duplicate usage");usage=normalizeUsage(obj.usage);}
 controller.enqueue(encoder.encode("data: "+JSON.stringify({id:obj.id,object:"chat.completion.chunk",created:obj.created,model:plan.publicModel,choices:obj.choices,...(obj.usage!=null?{usage:obj.usage}:{})})+"\n\n"));
 return;
 }
 if(buffer.length>1048576)throw new Error("oversized frame");
 const part=await reader.read();
 if(!part.done){buffer+=decoder.decode(part.value,{stream:true});continue;}
 buffer+=decoder.decode();
 if(buffer.trim()||!terminal||!usage)throw new Error("incomplete stream");
 const retail=charge(plan.retail,usage),cost=charge(plan.procurement,usage);
 await journal.recordUsage(plan.id,usage,retail,cost);
 await ledger.settle(plan.id,retail);
 await journal.settled(plan.id);
 closed=true;controller.enqueue(encoder.encode("data: [DONE]\n\n"));controller.close();reader.releaseLock();return;
 }
 }catch(e){try{await reconcile();}finally{void reader.cancel().catch(()=>{});controller.error(e);}}
 });
 return serial;
 },
 async cancel(){void reader.cancel().catch(()=>{});await serial.catch(()=>{});await reconcile();}
 });
 return new Response(stream,{headers:{"Content-Type":"text/event-stream","Cache-Control":"no-store"}});
}
