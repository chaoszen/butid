import {amount,type Usage} from "./billing";
export function normalizeUsage(raw:unknown):Usage {
  if(!raw||typeof raw!=="object")throw new Error("missing usage");
  const u=raw as Record<string,any>;
  const prompt=amount(u.prompt_tokens),output=amount(u.completion_tokens);
  const cacheRead=amount(u.prompt_tokens_details?.cached_tokens??0);
  // Only OpenAI-compatible inclusive prompt accounting is supported here.
  if(cacheRead>prompt || u.cache_creation_input_tokens || u.cache_read_input_tokens)throw new Error("unsupported cache accounting");
  return {input:prompt-cacheRead,output,cacheRead,cacheWrite:0};
}
export async function forwardChat(base:string,allowedHosts:readonly string[],secret:string,body:Record<string,unknown>,upstreamModel:string,send:typeof fetch=fetch){
  const url=new URL(base);
  if(url.protocol!=="https:"||url.username||url.password||url.port||url.search||url.hash||!allowedHosts.includes(url.hostname))throw new Error("unapproved upstream");
  if(!secret)throw new Error("missing upstream credential");
  url.pathname=url.pathname.replace(/\/$/,"")+"/chat/completions";
  const payload={...body,model:upstreamModel,...(body.stream===true?{stream_options:{include_usage:true}}:{})};
  return send(url.href,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+secret},body:JSON.stringify(payload),redirect:"error",signal:AbortSignal.timeout(120000)});
}
export async function readSseUsage(stream:ReadableStream<Uint8Array>):Promise<Usage>{
  const reader=stream.getReader(),decoder=new TextDecoder();let buffer="",usage:Usage|undefined,doneMarker=false;
  function event(frame:string){
    const data=frame.split(/\r?\n/).filter(l=>l.startsWith("data:")).map(l=>l.slice(5).trimStart()).join("\n");
    if(!data)return;
    if(data==="[DONE]"){doneMarker=true;return;}
    if(doneMarker)throw new Error("data after terminal event");
    const obj=JSON.parse(data);
    if(obj.error)throw new Error("upstream stream error");
    if(obj.usage!=null){if(usage)throw new Error("duplicate usage");usage=normalizeUsage(obj.usage);}
  }
  try{
    while(true){
      const next=await reader.read();if(next.done)break;
      buffer+=decoder.decode(next.value,{stream:true});
      let match:RegExpExecArray|null;
      while((match=/\r?\n\r?\n/.exec(buffer))){event(buffer.slice(0,match.index));buffer=buffer.slice(match.index+match[0].length);}
      if(buffer.length>1048576)throw new Error("oversized SSE frame");
    }
    buffer+=decoder.decode();if(buffer.trim())event(buffer);
    if(!doneMarker||!usage)throw new Error("incomplete usage");
    return usage;
  }catch(e){void reader.cancel().catch(()=>{});throw e;}finally{reader.releaseLock();}
}
