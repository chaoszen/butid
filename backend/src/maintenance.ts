import type {AccountLedger} from "./account-ledger";
import {recoverRecordedCharge,projectLedger} from "./recovery";
export async function maintenance(db:D1Database,namespace:DurableObjectNamespace<AccountLedger>,now=Date.now()){
 const rows=(await db.prepare("SELECT id,account_id FROM requests WHERE status IN ('pending','reconcile') AND charge_micro IS NOT NULL AND created_at<? ORDER BY created_at LIMIT 50").bind(now-300000).all<{id:string;account_id:string}>()).results;
 let recovered=0,errors=0,projected=0;
 for(const row of rows){try{if(await recoverRecordedCharge(db,row.account_id,row.id,namespace.get(namespace.idFromName(row.account_id))))recovered++;}catch{errors++;}}
 // Persist cursor so accounts beyond the first page are visited on subsequent runs.
 const cursor=await db.prepare("SELECT value FROM maintenance_state WHERE name='account_cursor'").first<string>("value")??"";
 const accounts=(await db.prepare("SELECT id FROM accounts WHERE id>? ORDER BY id LIMIT 50").bind(cursor).all<{id:string}>()).results;
 for(const account of accounts){try{projected+=await projectLedger(db,account.id,namespace.get(namespace.idFromName(account.id)));}catch{errors++;}}
 await db.prepare("INSERT INTO maintenance_state(name,value) VALUES('account_cursor',?) ON CONFLICT(name) DO UPDATE SET value=excluded.value").bind(accounts.length===50?accounts[49].id:"").run();
 return {recovered,projected,errors};
}
