type Config={ACCESS_ISSUER?:string;ACCESS_AUD?:string;ADMIN_EMAILS?:string};
function decode(s:string){return Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));}
function json(s:string){return JSON.parse(new TextDecoder().decode(decode(s)));}
export async function adminIdentity(request:Request,env:Config):Promise<string|null>{
 try{
 const issuer=env.ACCESS_ISSUER,aud=env.ACCESS_AUD;
 if(!issuer||!aud||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer))return null;
 const token=request.headers.get("Cf-Access-Jwt-Assertion");
 if(!token||token.length>16384)return null;
 const parts=token.split(".");if(parts.length!==3)return null;
 const [h,p,s]=parts,header=json(h),claims=json(p),now=Math.floor(Date.now()/1000);
 if(header.alg!=="RS256"||typeof header.kid!=="string"||claims.iss!==issuer||!Array.isArray(claims.aud)||!claims.aud.includes(aud)||!Number.isFinite(claims.exp)||claims.exp<=now||!Number.isFinite(claims.iat)||claims.iat>now+60||(claims.nbf!==undefined&&(!Number.isFinite(claims.nbf)||claims.nbf>now))||typeof claims.email!=="string")return null;
 const email=claims.email.toLowerCase();
 if(!env.ADMIN_EMAILS?.split(",").map(x=>x.trim().toLowerCase()).includes(email))return null;
 const response=await fetch(issuer+"/cdn-cgi/access/certs",{redirect:"error",signal:AbortSignal.timeout(5000)});
 if(!response.ok)return null;
 const keys=await response.json() as {keys:(JsonWebKey&{kid:string})[]};
 const jwk=keys.keys.find(k=>k.kid===header.kid&&k.kty==="RSA");if(!jwk)return null;
 const key=await crypto.subtle.importKey("jwk",jwk,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
 return await crypto.subtle.verify("RSASSA-PKCS1-v1_5",key,decode(s),new TextEncoder().encode(h+"."+p))?email:null;
 }catch{return null;}
}
