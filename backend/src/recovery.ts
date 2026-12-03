import type {AccountLedger} from "./account-ledger";
import {amount} from "./billing";
type Ledger=Pick<AccountLedger,"reservation"|"settle"|"outbox"|"acknowledge">;
// Trusted internal caller only. The ledger must be selected by accountId.
export async function recoverRecordedCharge(db:D1Database,accountId:string,id:string,ledger:Ledger){
 const row=await db.prepare("SELECT key_id,maximum_micro,charge_micro,cost_micro,status FROM requests WHERE id=? AND account_id=?").bind(id,accountId).first<{key_id:string;maximum_micro:number|null;charge_micro:number|null;cost_micro:number|null;status:string}>();
 if(!row||!["pending","reconcile","settled"].includes(row.status)||row.charge_micro===null||row.cost_micro===null||row.maximum_micro===null)return false;
 const actual=amount(row.charge_micro),r=await ledger.reservation(id);
 if(!r||r.keyId!==row.key_id||r.maximum!==row.maximum_micro||actual>r.maximum||r.state==="released")return false;
 if(row.status==="settled")return r.state==="settled"&&r.actual===actual;
 await ledger.settle(id,actual);
 await db.prepare("UPDATE requests SET status='settled' WHERE id=? AND account_id=? AND status IN ('pending','reconcile') AND charge_micro=?").bind(id,accountId,actual).run();
 return true;
}
// Acknowledge only after D1 confirms identical persisted event. Safe to repeat after interruption.
export async function projectLedger(db:D1Database,accountId:string,ledger:Ledger){
 const events=await ledger.outbox(100);
 for(const e of events){
 await db.prepare("INSERT INTO ledger_events(id,account_id,sequence,kind,delta_micro,reference_id,created_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING").bind(e.id,accountId,e.sequence,e.kind,e.delta,e.reference,e.createdAt).run();
 const row=await db.prepare("SELECT account_id,sequence,kind,delta_micro,reference_id,created_at FROM ledger_events WHERE id=?").bind(e.id).first();
 if(!row||row.account_id!==accountId||row.sequence!==e.sequence||row.kind!==e.kind||row.delta_micro!==e.delta||row.reference_id!==e.reference||row.created_at!==e.createdAt)throw new Error("ledger projection conflict");
 await ledger.acknowledge(e.sequence,e.id);
 }
 return events.length;
}
