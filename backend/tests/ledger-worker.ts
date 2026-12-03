import {AccountLedger} from "../src/account-ledger";
import {executeChat} from "../src/execute-chat";
import {RequestJournal} from "../src/request-journal";
import {eligibleRoutes} from "../src/routing";
import {gateway,apiError} from "../src/gateway";
import {chatInput} from "../src/chat-input";
import {digest,randomToken} from "../src/auth";
import {recoverRecordedCharge,projectLedger} from "../src/recovery";
export {AccountLedger};
interface Env {DB:D1Database;LEDGER:DurableObjectNamespace<AccountLedger>}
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
 await ledger.setBudget("chat",null);
 const records=new Map<string,unknown>();
 const result=await executeChat({id:"chat1",keyId:"chat",maximum:100,retail:{input:1000000,output:2000000,cacheRead:null,cacheWrite:null},procurement:{input:1000000,output:1000000,cacheRead:null,cacheWrite:null},base:"https://mock.example/v1",allowedHosts:["mock.example"],secret:"test",upstreamModel:"mock",publicModel:"public",body:{messages:[]}},ledger,{
 async claim(p){if(records.has(p.id))return false;records.set(p.id,p);return true;},
 async recordUsage(id,u,retail,cost){check(retail===30&&cost===20,"wrong margin");records.set(id,{u,retail,cost});},
 async settled(id){check(records.has(id),"missing record");},
 async reconcile(){throw new Error("unexpected reconciliation");}
 },async()=>Response.json({choices:[],usage:{prompt_tokens:10,completion_tokens:10}}));
 check(result.model==="public"&&(await ledger.balance()).balance===270,"chat settlement mismatch");
 const id=crypto.randomUUID(), db=env.DB, token=randomToken("bt_");
 const insert=(sql:string,...args:unknown[])=>db.prepare(sql).bind(...args);
 await db.batch([
 insert("INSERT INTO accounts(id,email,created_at) VALUES(?,?,0)",id,id+"@example.test"),
 insert("INSERT INTO groups(id,name,enabled) VALUES(?,?,1)",id,id),
 insert("INSERT INTO models(id,name,enabled) VALUES(?,?,1)",id,id),
 insert("INSERT INTO group_models VALUES(?,?,1)",id,id),
 insert("INSERT INTO api_keys(id,account_id,group_id,name,digest,prefix,created_at) VALUES(?,?,?,?,?,?,0)",id,id,id,"test",await digest(token),"bt_test"),
 insert("INSERT INTO providers(id,name,enabled) VALUES(?,?,1)",id,id),
 insert("INSERT INTO channels(id,provider_id,name,base_url,credential_ref,enabled) VALUES(?,?,?,?,?,1)",id,id,"mock","https://mock.example/v1","UPSTREAM_TEST"),
 insert("INSERT INTO routes(id,group_id,model_id,channel_id,upstream_model,enabled) VALUES(?,?,?,?,?,1)",id,id,id,id,"mock"),
 insert("INSERT INTO retail_prices(id,group_id,model_id,effective_at,input_micro,output_micro) VALUES(?,?,?,0,1000000,2000000)",id,id,id),
 insert("INSERT INTO procurement_prices(id,route_id,effective_at,input_micro,output_micro) VALUES(?,?,0,1000000,1000000)",id,id)
 ]);
 const routes=await eligibleRoutes(db,id,id);
 check(routes.length===1&&routes[0].route_id===id,"route lookup failed");
 const account=env.LEDGER.get(env.LEDGER.idFromName(id));
 await account.credit("initial",1000);await account.setBudget(id,null);
 const journal=new RequestJournal(db,id,id,id,id);
 const plan={id,keyId:id,maximum:100,retail:{input:1000000,output:2000000,cacheRead:null,cacheWrite:null},procurement:{input:1000000,output:1000000,cacheRead:null,cacheWrite:null},base:"https://mock.example/v1",allowedHosts:["mock.example"],secret:"test",upstreamModel:"mock",publicModel:id,body:{messages:[]}};
 let calls=0;
 const send=async()=>{calls++;return Response.json({choices:[],usage:{prompt_tokens:10,completion_tokens:10}});};
 await executeChat(plan,account,journal,send);
 await rejects(()=>executeChat(plan,account,journal,send));
 const row=await db.prepare("SELECT status,charge_micro,cost_micro,maximum_micro FROM requests WHERE id=?").bind(id).first();
 check(row?.status==="settled"&&row.charge_micro===30&&row.cost_micro===20&&row.maximum_micro===100,"D1 journal mismatch");
 check(calls===1&&(await account.balance()).balance===970,"duplicate dispatch or balance mismatch");
 const api=async(req:Request)=>gateway(req,db,async(request,key)=>{
 let body;try{body=await chatInput(request);}catch{return apiError(400,"Invalid chat request");}
 const routes=await eligibleRoutes(db,key.group_id,body.model);
 if(!routes.length)return apiError(404,"Model unavailable");
 // Test-only fixed mock usage bound; never use this for real upstreams.
 const r=routes[0], requestId=crypto.randomUUID();
 const result=await executeChat({...plan,id:requestId,keyId:key.id,body},account,new RequestJournal(db,key.account_id,String(r.route_id),String(r.retail_price_id),String(r.procurement_price_id)),send);
 return Response.json(result);
 });
 const request=(auth:string,body:unknown)=>new Request("https://local.test/v1/chat/completions",{method:"POST",headers:{Authorization:"Bearer "+auth,"Content-Type":"application/json"},body:JSON.stringify(body)});
 const valid={model:id,messages:[{role:"user",content:"test"}],max_tokens:10};
 check((await api(request("invalid",valid))).status===401,"invalid key accepted");
 check((await api(request(token,{...valid,stream:true}))).status===400,"invalid stream accepted");
 check((await api(request(token,{...valid,model:"unavailable"}))).status===404,"unavailable model accepted");
 check((await api(request(token,valid))).status===200,"chat API failed");
 check(calls===2&&(await account.balance()).balance===940,"API settlement mismatch");
 const recoveryId=crypto.randomUUID();
 const recoveryPlan={...plan,id:recoveryId};
 check(await journal.claim(recoveryPlan),"recovery claim failed");
 await account.reserve(recoveryId,id,100);
 await journal.recordUsage(recoveryId,{input:10,output:10,cacheRead:0,cacheWrite:0},30,20);
 await journal.reconcile(recoveryId);
 check(await recoverRecordedCharge(db,id,recoveryId,account),"recovery failed");
 check(await recoverRecordedCharge(db,id,recoveryId,account),"recovery replay failed");
 check((await account.balance()).balance===910,"recovery double charge");
 check(await projectLedger(db,id,account)===4,"outbox projection count");
 check(await projectLedger(db,id,account)===0,"outbox not acknowledged");
 const total=await db.prepare("SELECT SUM(delta_micro) AS total FROM ledger_events WHERE account_id=?").bind(id).first();
 check(total?.total===910,"ledger projection mismatch");
 return Response.json({passed:true,concurrentRequests:20,accepted:10,chatSettlement:true,d1Journal:true,authenticatedApi:true,recovery:true});
 }catch(e){return new Response(String(e),{status:500});}
}};
