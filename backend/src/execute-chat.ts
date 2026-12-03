import {charge,type Rates,type Usage} from "./billing";
import {normalizeUsage,forwardChat} from "./upstream";
import type {AccountLedger} from "./account-ledger";
type Ledger=Pick<AccountLedger,"reserve"|"settle">;
export interface ExecutionPlan {
 id:string; keyId:string; maximum:number; retail:Rates; procurement:Rates;
 base:string; allowedHosts:readonly string[]; secret:string; upstreamModel:string;
 publicModel:string; body:Record<string,unknown>;
}
export interface Journal {
 // Must atomically persist the immutable plan (excluding secrets and prompt) and claim dispatch once.
 claim(plan:Omit<ExecutionPlan,"secret"|"body"|"allowedHosts">):Promise<boolean>;
 recordUsage(id:string,usage:Usage,retail:number,cost:number):Promise<void>;
 settled(id:string):Promise<void>;
 reconcile(id:string):Promise<void>;
}
async function boundedJson(response:Response){
 if(!response.body)throw new Error("missing body");
 const reader=response.body.getReader();const decoder=new TextDecoder();let size=0,text="";
 try{while(true){const part=await reader.read();if(part.done)break;size+=part.value.byteLength;if(size>2097152)throw new Error("response too large");text+=decoder.decode(part.value,{stream:true});}return JSON.parse(text+decoder.decode());}
 catch(e){void reader.cancel().catch(()=>{});throw e;}finally{reader.releaseLock();}
}
// Internal only. Caller must establish conservative model-specific bounds and initialize key budget.
export async function executeChat(plan:ExecutionPlan,ledger:Ledger,journal:Journal,send:typeof fetch){
 if(plan.body.stream===true)throw new Error("stream not supported");
 const {secret,body,allowedHosts,...snapshot}=plan;
 if(!await journal.claim(snapshot))throw new Error("duplicate dispatch");
 try{
 await ledger.reserve(plan.id,plan.keyId,plan.maximum);
 const response=await forwardChat(plan.base,allowedHosts,secret,body,plan.upstreamModel,send);
 if(!response.ok)throw new Error("ambiguous upstream failure");
 const data=await boundedJson(response);
 if(!data||data.error||!Array.isArray(data.choices))throw new Error("invalid upstream response");
 const usage=normalizeUsage(data.usage);
 const retail=charge(plan.retail,usage),cost=charge(plan.procurement,usage);
 await journal.recordUsage(plan.id,usage,retail,cost);
 await ledger.settle(plan.id,retail);
 await journal.settled(plan.id);
 return {id:data.id,object:"chat.completion",created:data.created,model:plan.publicModel,choices:data.choices,usage:data.usage};
 }catch(e){await journal.reconcile(plan.id);throw e;}
}
