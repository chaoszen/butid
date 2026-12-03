// Internal catalog operations. Expose only behind verified admin authorization.
type Kind = "groups" | "models" | "providers";
function identifier(v:string) { if(typeof v!=="string" || !/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,127}$/.test(v)) throw new Error("invalid identifier"); return v; }
function label(v:string) { if(typeof v!=="string" || !v.trim() || v.length>160) throw new Error("invalid label"); return v.trim(); }
function kindTable(kind:Kind) { switch(kind){case "groups":return "groups";case "models":return "models";case "providers":return "providers";default:throw new Error("invalid kind");} }
export async function createCatalogItem(db:D1Database,kind:Kind,id:string,name:string) {
  return db.prepare("INSERT INTO "+kindTable(kind)+"(id,name) VALUES(?,?)").bind(identifier(id),label(name)).run();
}
export async function setCatalogEnabled(db:D1Database,kind:Kind,id:string,enabled:boolean) {
  if(typeof enabled!=="boolean") throw new Error("invalid status");
  return db.prepare("UPDATE "+kindTable(kind)+" SET enabled=? WHERE id=?").bind(Number(enabled),identifier(id)).run();
}
export async function linkModel(db:D1Database,groupId:string,modelId:string,enabled=false) {
  if(typeof enabled!=="boolean") throw new Error("invalid status");
  return db.prepare("INSERT INTO group_models(group_id,model_id,enabled) VALUES(?,?,?) ON CONFLICT(group_id,model_id) DO UPDATE SET enabled=excluded.enabled").bind(identifier(groupId),identifier(modelId),Number(enabled)).run();
}
export async function createChannel(db:D1Database,v:{id:string;providerId:string;name:string;baseUrl:string;credentialRef:string}) {
  const url=new URL(v.baseUrl);
  if(url.protocol!=="https:" || url.username || url.password || url.search || url.hash || url.port) throw new Error("invalid upstream URL");
  // Runtime adapter must independently enforce an approved hostname allowlist and reject redirects.
  if(!/^UPSTREAM_[A-Z0-9_]{1,100}$/.test(v.credentialRef)) throw new Error("invalid secret reference");
  return db.prepare("INSERT INTO channels(id,provider_id,name,base_url,credential_ref) VALUES(?,?,?,?,?)").bind(identifier(v.id),identifier(v.providerId),label(v.name),url.href.replace(/\/$/,""),v.credentialRef).run();
}
export async function createRoute(db:D1Database,v:{id:string;groupId:string;modelId:string;channelId:string;upstreamModel:string;priority:number}) {
  if(!Number.isSafeInteger(v.priority)||v.priority<0) throw new Error("invalid priority");
  return db.prepare("INSERT INTO routes(id,group_id,model_id,channel_id,upstream_model,priority) VALUES(?,?,?,?,?,?)").bind(identifier(v.id),identifier(v.groupId),identifier(v.modelId),identifier(v.channelId),label(v.upstreamModel),v.priority).run();
}
export async function setResourceEnabled(db:D1Database,kind:"channels"|"routes",id:string,enabled:boolean) {
  if(kind!=="channels"&&kind!=="routes" || typeof enabled!=="boolean") throw new Error("invalid resource");
  return db.prepare("UPDATE "+kind+" SET enabled=? WHERE id=?").bind(Number(enabled),identifier(id)).run();
}
type Rates={input:number;output:number;cacheRead?:number|null;cacheWrite?:number|null};
function rate(v:number) { if(!Number.isSafeInteger(v)||v<0) throw new Error("invalid price"); return v; }
function values(r:Rates) { return [rate(r.input),rate(r.output),r.cacheRead==null?null:rate(r.cacheRead),r.cacheWrite==null?null:rate(r.cacheWrite)]; }
function effective(v:number) { if(!Number.isSafeInteger(v)||v<Date.now()) throw new Error("price must be scheduled in the future"); return v; }
export async function addRetailPrice(db:D1Database,groupId:string,modelId:string,at:number,r:Rates) {
  return db.prepare("INSERT INTO retail_prices(id,group_id,model_id,effective_at,input_micro,output_micro,cache_read_micro,cache_write_micro) VALUES(?,?,?,?,?,?,?,?)").bind(crypto.randomUUID(),identifier(groupId),identifier(modelId),effective(at),...values(r)).run();
}
export async function addProcurementPrice(db:D1Database,routeId:string,at:number,r:Rates) {
  return db.prepare("INSERT INTO procurement_prices(id,route_id,effective_at,input_micro,output_micro,cache_read_micro,cache_write_micro) VALUES(?,?,?,?,?,?,?)").bind(crypto.randomUUID(),identifier(routeId),effective(at),...values(r)).run();
}
