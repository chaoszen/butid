// Native Web Crypto; raw credentials are never persisted.
export function randomToken(prefix: string): string {
  return prefix + Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2,"0")).join("");
}
export async function digest(token: string): Promise<string> {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(token))), b => b.toString(16).padStart(2,"0")).join("");
}
export async function authenticateKey(db: D1Database, request: Request) {
  const token = request.headers.get("Authorization")?.match(/^Bearer (bt_[a-f0-9]{64})$/i)?.[1];
  if (!token) return null;
  return db.prepare("SELECT k.id,k.account_id,k.group_id,k.budget_micro FROM api_keys k JOIN accounts a ON a.id=k.account_id JOIN groups g ON g.id=k.group_id WHERE k.digest=? AND k.revoked_at IS NULL AND (k.expires_at IS NULL OR k.expires_at>?) AND a.status='active' AND g.enabled=1").bind(await digest(token),Date.now()).first<{id:string;account_id:string;group_id:string;budget_micro:number|null}>();
}
export async function authenticateSession(db: D1Database, request: Request) {
  const token = request.headers.get("Cookie")?.split(";").map(v=>v.trim()).find(v=>v.startsWith("__Host-butid_session="))?.split("=")[1];
  if (!token || !/^bs_[a-f0-9]{64}$/.test(token)) return null;
  return db.prepare("SELECT a.id FROM sessions s JOIN accounts a ON a.id=s.account_id WHERE s.digest=? AND s.revoked_at IS NULL AND s.expires_at>? AND a.status='active'").bind(await digest(token),Date.now()).first<{id:string}>();
}
// Call only after a verified identity flow. No public session issuance endpoint.
export async function issueSession(db:D1Database, accountId:string) {
  const token=randomToken("bs_"), now=Date.now(), expires=now+86400000;
  await db.prepare("INSERT INTO sessions(digest,account_id,created_at,expires_at) VALUES(?,?,?,?)").bind(await digest(token),accountId,now,expires).run();
  return "__Host-butid_session="+token+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=86400";
}
