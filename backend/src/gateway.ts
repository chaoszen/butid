import {authenticateKey} from "./auth";
import {listGroupModels} from "./routing";
export function apiError(status:number,message:string,type="invalid_request_error"){
  return Response.json({error:{message,type}},{status,headers:{"Cache-Control":"no-store"}});
}
export type ChatHandler=(request:Request,key:NonNullable<Awaited<ReturnType<typeof authenticateKey>>>)=>Promise<Response>;
export async function gateway(request:Request,db:D1Database,chat?:ChatHandler){
  const url=new URL(request.url);
  if(url.pathname!=="/v1/models"&&url.pathname!=="/v1/chat/completions")return apiError(404,"Not found");
  const key=await authenticateKey(db,request);
  if(!key)return apiError(401,"Invalid API key","authentication_error");
  if(url.pathname==="/v1/models"&&request.method==="GET"){
    const models=await listGroupModels(db,key.group_id);
    return Response.json({object:"list",data:models.map(m=>({id:m.id,object:"model",created:0,owned_by:"butid"}))},{headers:{"Cache-Control":"no-store"}});
  }
  if(url.pathname==="/v1/chat/completions"&&request.method==="POST"){
    if(chat)return chat(request,key);
    // Production dispatch remains disabled until verified model bounds and reconciliation.
    return apiError(503,"Chat gateway is not enabled","service_unavailable");
  }
  return apiError(405,"Method not allowed");
}
