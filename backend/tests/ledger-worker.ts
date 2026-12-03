import {AccountLedger} from "../src/account-ledger";
export {AccountLedger};
interface Env {LEDGER:DurableObjectNamespace<AccountLedger>}
function check(ok:boolean,message:string){if(!ok)throw new Error(message);}
async function rejects(fn:()=>Promise<unknown>){try{await fn();}catch{return;}throw new Error("expected rejection");}
export default {async fetch(_request:Request,env:Env){
 try{
 const ledger=env.LEDGER.get(env.LEDGER.idFromName(crypto.randomUUID()));
 await ledger.credit("initial",1000);
 await ledger.credit("initial",1000);
 await rejects(()=>ledger.credit("initial",2000));
 await ledger.setBudget("a",null);
 const results=await Promise.allSettled(Array.from({length:20},(_,i)=>ledger.reserve("r"+i,"a",100)));
 const accepted=results.flatMap((r,i)=>r.status==="fulfilled"?["r"+i]:[]);
 check(accepted.length===10,"concurrent reservations overspent");
 check((await ledger.balance()).available===0,"available balance mismatch");
 await Promise.all(accepted.map(id=>ledger.settle(id,60)));
 await ledger.settle(accepted[0],60);
 await rejects(()=>ledger.settle(accepted[0],61));
 check((await ledger.balance()).balance===400,"duplicate settlement or wrong balance");
 await ledger.setBudget("b",150);
 await ledger.reserve("b1","b",100);
 await rejects(()=>ledger.reserve("b2","b",51));
 await rejects(()=>ledger.settle("b1",101));
 check((await ledger.balance()).held===100,"overage released reservation");
 await ledger.release("b1");
 await ledger.release("b1");
 await rejects(()=>ledger.settle("b1",1));
 await ledger.reserve("b3","b",150);
 await ledger.settle("b3",100);
 await rejects(()=>ledger.reserve("b4","b",51));
 const end=await ledger.balance();
 check(end.balance===300&&end.held===0&&end.available===300,"final balance mismatch");
 return Response.json({passed:true,concurrentRequests:20,accepted:10});
 }catch(e){return new Response(String(e),{status:500});}
}};
