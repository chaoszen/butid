import {digest,randomToken} from "./auth";
export async function createKey(db:D1Database, accountId:string, data:unknown) {
  if (!data || typeof data!=="object" || Array.isArray(data)) throw new Error("invalid input");
  const {name,groupId,expiresAt=null,budgetMicro=null}=data as Record<string,unknown>;
  const now=Date.now();
  if(typeof name!=="string" || !name.trim() || name.length>100 || typeof groupId!=="string" || !groupId || groupId.length>128) throw new Error("invalid name or group");
  if(expiresAt!==null && (typeof expiresAt!=="number" || !Number.isSafeInteger(expiresAt) || expiresAt<=now)) throw new Error("invalid expiration");
  if(budgetMicro!==null && (typeof budgetMicro!=="number" || !Number.isSafeInteger(budgetMicro) || budgetMicro<0)) throw new Error("invalid budget");
  const token=randomToken("bt_"), id=crypto.randomUUID(), prefix=token.slice(0,11);
  const result=await db.prepare("INSERT INTO api_keys(id,account_id,group_id,name,digest,prefix,created_at,expires_at,budget_micro) SELECT ?,a.id,g.id,?,?,?,?,?,? FROM accounts a CROSS JOIN groups g WHERE a.id=? AND a.status='active' AND g.id=? AND g.enabled=1").bind(id,name.trim(),await digest(token),prefix,now,expiresAt,budgetMicro,accountId,groupId).run();
  if(result.meta.changes!==1) throw new Error("account or group unavailable");
  return {id,name:name.trim(),groupId,prefix,expiresAt,budgetMicro,token};
}
export async function listKeys(db:D1Database, accountId:string) {
  return (await db.prepare("SELECT id,name,group_id,prefix,created_at,expires_at,revoked_at,budget_micro FROM api_keys WHERE account_id=? ORDER BY created_at DESC LIMIT 100").bind(accountId).all()).results;
}
export async function revokeKey(db:D1Database, accountId:string,id:string) {
  return (await db.prepare("UPDATE api_keys SET revoked_at=? WHERE id=? AND account_id=? AND revoked_at IS NULL").bind(Date.now(),id,accountId).run()).meta.changes===1;
}
