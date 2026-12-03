import {gateway,apiError} from "./gateway";
import {admin} from "./admin";
import {maintenance} from "./maintenance";
import type {AccountLedger} from "./account-ledger";
export {AccountLedger} from "./account-ledger";
interface Env { ACCESS_ISSUER?:string; ACCESS_AUD?:string; ADMIN_EMAILS?:string; DB?:D1Database; LEDGER?:DurableObjectNamespace<AccountLedger> }
export default {
 async scheduled(_event:ScheduledController,env:Env){
  if(!env.DB||!env.LEDGER)throw new Error("maintenance bindings missing");
  const result=await maintenance(env.DB,env.LEDGER);console.log("maintenance",result);
 },
 async fetch(request:Request,env:Env):Promise<Response>{
  const url=new URL(request.url);
  if(url.hostname==="admin.butid.com"){try{return await admin(request,env);}catch{return apiError(500,"Admin unavailable","server_error");}}
  if(request.method==="GET"&&url.pathname==="/health")return Response.json({status:"ok",service:"butid-gateway",ready:false,databaseBound:!!env.DB});
  if(!env.DB)return apiError(503,"Gateway is not configured","service_unavailable");
  try{return await gateway(request,env.DB);}catch{return apiError(500,"Internal error","server_error");}
 }
};
