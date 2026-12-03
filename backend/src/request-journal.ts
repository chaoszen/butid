import type {Journal,ExecutionPlan} from "./execute-chat";
import type {Usage} from "./billing";
export class RequestJournal implements Journal {
 constructor(private db:D1Database,private accountId:string,private routeId:string,private retailPriceId:string,private procurementPriceId:string){}
 async claim(plan:Omit<ExecutionPlan,"secret"|"body"|"allowedHosts">){
 const snapshot=JSON.stringify({publicModel:plan.publicModel,upstreamModel:plan.upstreamModel,retail:plan.retail,procurement:plan.procurement});
 const result=await this.db.prepare("INSERT INTO requests(id,account_id,key_id,route_id,retail_price_id,procurement_price_id,status,created_at,maximum_micro,execution_snapshot) SELECT ?,k.account_id,k.id,r.id,rp.id,pp.id,'pending',?,?,? FROM api_keys k JOIN routes r ON r.group_id=k.group_id JOIN retail_prices rp ON rp.group_id=r.group_id AND rp.model_id=r.model_id JOIN procurement_prices pp ON pp.route_id=r.id WHERE k.id=? AND k.account_id=? AND r.id=? AND rp.id=? AND pp.id=? ON CONFLICT(id) DO NOTHING").bind(plan.id,Date.now(),plan.maximum,snapshot,plan.keyId,this.accountId,this.routeId,this.retailPriceId,this.procurementPriceId).run();
 return result.meta.changes===1;
 }
 async recordUsage(id:string,u:Usage,retail:number,cost:number){
 const r=await this.db.prepare("UPDATE requests SET input_tokens=?,output_tokens=?,cache_read_tokens=?,cache_write_tokens=?,charge_micro=?,cost_micro=? WHERE id=? AND account_id=? AND status='pending' AND charge_micro IS NULL").bind(u.input,u.output,u.cacheRead,u.cacheWrite,retail,cost,id,this.accountId).run();
 if(r.meta.changes!==1)throw new Error("usage journal conflict");
 }
 async settled(id:string){
 const r=await this.db.prepare("UPDATE requests SET status='settled' WHERE id=? AND account_id=? AND status='pending' AND charge_micro IS NOT NULL").bind(id,this.accountId).run();
 if(r.meta.changes!==1)throw new Error("settlement journal conflict");
 }
 async reconcile(id:string){
 await this.db.prepare("UPDATE requests SET status='reconcile' WHERE id=? AND account_id=? AND status='pending'").bind(id,this.accountId).run();
 }
}
