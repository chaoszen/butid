import {it,expect,vi} from "vitest";
import {executeStream} from "../src/execute-stream";
import type {ExecutionPlan} from "../src/execute-chat";
const rates={input:1000000,output:2000000,cacheRead:null,cacheWrite:null};
const plan:ExecutionPlan={id:"r",keyId:"k",maximum:100,retail:rates,procurement:rates,base:"https://mock.example/v1",allowedHosts:["mock.example"],secret:"test",upstreamModel:"internal",publicModel:"public",body:{stream:true}};
function fixture(){return {ledger:{reserve:vi.fn(async()=>({keyId:"k",maximum:100,state:"pending" as const})),settle:vi.fn(async()=>({keyId:"k",maximum:100,state:"settled" as const}))},journal:{claim:vi.fn(async()=>true),recordUsage:vi.fn(async()=>{}),settled:vi.fn(async()=>{}),reconcile:vi.fn(async()=>{})}};}
const chunk='data: {"model":"internal","choices":[],"usage":{"prompt_tokens":10,"completion_tokens":10}}\n\n';
const send=(body:string)=>async()=>new Response(body,{headers:{"Content-Type":"text/event-stream"}});
it("settles complete stream and exposes public alias",async()=>{const {ledger,journal}=fixture();const r=await executeStream(plan,ledger,journal,send(chunk+"data: [DONE]\n\n"));const text=await r.text();expect(text).toContain('"model":"public"');expect(text).not.toContain('"model":"internal"');expect(text).toContain("[DONE]");expect(ledger.settle).toHaveBeenCalledWith("r",30);expect(journal.settled).toHaveBeenCalledOnce();});
it("reconciles missing terminal without settling",async()=>{const {ledger,journal}=fixture();const r=await executeStream(plan,ledger,journal,send(chunk));await expect(r.text()).rejects.toThrow();expect(journal.reconcile).toHaveBeenCalledOnce();expect(ledger.settle).not.toHaveBeenCalled();});
it("reconciles cancellation before terminal",async()=>{const {ledger,journal}=fixture();const r=await executeStream(plan,ledger,journal,send(chunk));await r.body!.cancel();expect(journal.reconcile).toHaveBeenCalledOnce();expect(ledger.settle).not.toHaveBeenCalled();});
