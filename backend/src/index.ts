import {gateway,apiError} from "./gateway";
export {AccountLedger} from "./account-ledger";
interface Env { DB?:D1Database }
export default {
 async fetch(request:Request,env:Env):Promise<Response>{
  const url=new URL(request.url);
  if(request.method==="GET"&&url.pathname==="/health")return Response.json({status:"ok",service:"butid-gateway",ready:false,databaseBound:!!env.DB});
  if(!env.DB)return apiError(503,"Gateway is not configured","service_unavailable");
  try{return await gateway(request,env.DB);}catch{return apiError(500,"Internal error","server_error");}
 }
};
