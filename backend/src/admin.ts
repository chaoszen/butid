import {adminIdentity} from "./admin-auth";
type Env={DB?:D1Database;ACCESS_ISSUER?:string;ACCESS_AUD?:string;ADMIN_EMAILS?:string};
const headers={"Cache-Control":"no-store","Content-Type":"text/html; charset=utf-8","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const escape=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const sections=["Overview","Providers","Channels","Models","Groups","Pricing","Users","API Keys","Logs"];
const queries:Record<string,string>={Providers:"SELECT id,name,enabled FROM providers ORDER BY name LIMIT 100",Channels:"SELECT id,name,provider_id,base_url,enabled FROM channels ORDER BY name LIMIT 100",Models:"SELECT id,name,enabled FROM models ORDER BY name LIMIT 100",Groups:"SELECT id,name,enabled FROM groups ORDER BY name LIMIT 100",Pricing:"SELECT group_id,model_id,input_micro,output_micro,effective_at FROM retail_prices ORDER BY effective_at DESC LIMIT 100",Users:"SELECT id,email,status FROM accounts ORDER BY created_at DESC LIMIT 100","API Keys":"SELECT id,name,prefix,group_id,revoked_at FROM api_keys ORDER BY created_at DESC LIMIT 100",Logs:"SELECT id,status,charge_micro,cost_micro,created_at FROM requests ORDER BY created_at DESC LIMIT 100"};
export async function admin(request:Request,env:Env){
 const identity=await adminIdentity(request,env);
 if("reason" in identity){
 const reason=identity.reason;
 const configuration=reason==="issuer_or_audience_configuration";
 const unavailable=configuration||["jwks_fetch_failed","signing_key_not_found","verification_exception"].includes(reason);
 const denied=reason==="admin_email_not_allowed";
 const status=unavailable?503:denied?403:401;
 const title=configuration?"Authentication configuration unavailable":unavailable?"Authentication temporarily unavailable":denied?"Access denied":"Sign in required";
 const login="https://adm.butid.com/cdn-cgi/access/login";
 const action=unavailable?"Please contact the administrator.":denied?"Your account is not authorized to administer Butid.":'Please sign in with your administrator account. <p><a href="'+login+'">Sign in with Cloudflare Access</a></p>';
 return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+'</title><style>body{font:16px system-ui;background:#f6f5f3;color:#171717;max-width:440px;margin:15vh auto;padding:24px}a{color:#d63b2b}</style><h1>'+title+'</h1><p>'+action+'</p></html>',{status,headers});
 }
 if(request.method!=="GET")return new Response("Method not allowed",{status:405,headers});
 if(!env.DB)return new Response("Database unavailable",{status:503,headers});
 const section=new URL(request.url).searchParams.get("section")??"Overview";
 if(!sections.includes(section))return new Response("Not found",{status:404,headers});
 let content="";
 if(section==="Overview"){
 const counts=await env.DB.prepare("SELECT (SELECT COUNT(*) FROM accounts) AS users,(SELECT COUNT(*) FROM models) AS models,(SELECT COUNT(*) FROM channels) AS channels,(SELECT COUNT(*) FROM requests) AS requests").first();
 content='<div class="metrics">'+Object.entries(counts??{}).map(([k,v])=>'<article><small>'+escape(k)+'</small><strong>'+escape(v)+'</strong></article>').join("")+'</div>';
 }else{
 const rows=(await env.DB.prepare(queries[section]).all()).results;
 const cols=Object.keys(rows[0]??{});
 content=rows.length?'<div class="table"><table><thead><tr>'+cols.map(c=>'<th>'+escape(c)+'</th>').join("")+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+cols.map(c=>'<td>'+escape(r[c])+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>':'<p class="empty">No records yet.</p>';
 }
 return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Butid Admin</title><style>*{box-sizing:border-box}body{margin:0;font:14px/1.5 Geist,system-ui,sans-serif;color:#171717;background:#f6f5f3;display:grid;grid-template-columns:220px minmax(0,1fr);min-height:100vh}aside{background:white;border-right:1px solid #e0e0e0;padding:28px 20px}b{font-size:25px;letter-spacing:-1px}b span{color:#d63b2b}nav{margin-top:36px;display:grid;gap:4px}a{padding:9px 12px;color:inherit;text-decoration:none;border-radius:6px}a[aria-current]{background:#f6f5f3;font-weight:600}main{padding:40px;min-width:0}h1{font-size:30px;letter-spacing:-1px;margin:0 0 24px}.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:16px}article,.empty,.table{background:white;border:1px solid #e0e0e0;border-radius:8px;padding:20px}small{color:#626262;text-transform:capitalize}strong{display:block;font-size:28px;margin-top:12px}.table{overflow:auto;padding:0}table{border-collapse:collapse;width:100%;text-align:left}th,td{padding:12px 16px;border-bottom:1px solid #e0e0e0;white-space:nowrap}th{color:#626262;font-weight:500}footer{color:#626262;margin-top:24px}@media(max-width:650px){body{display:block}aside{border-right:0;border-bottom:1px solid #e0e0e0}nav{display:flex;overflow:auto;margin-top:12px}main{padding:20px}}</style><aside><b>but<span>id</span></b><nav>'+sections.map(s=>'<a href="/?section='+encodeURIComponent(s)+'"'+(s===section?' aria-current="page"':'')+'>'+s+'</a>').join("")+'</nav></aside><main><div style="text-align:right;margin-bottom:16px">'+escape(identity.email)+' · <a href="/cdn-cgi/access/logout">Log out</a></div><h1>'+section+'</h1>'+content+'<footer>Read-only administration · Staging</footer></main></html>',{headers});
}
