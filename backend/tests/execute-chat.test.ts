import {it,expect,vi} from "vitest";
import {executeChat,type ExecutionPlan} from "../src/execute-chat";
const rates={input:1000000,output:2000000,cacheRead:null,cacheWrite:null};
const plan:ExecutionPlan={id:"r",keyId:"k",maximum:100,retail:rates,procurement:{...rates,output:1000000},base:"https://mock.example/v1",allowedHosts:["mock.example"],secret:"test",upstreamModel:"internal",publicModel:"public",body:{messages:[],model:"public"}};
function fixture(){
 const ledger={reserve:vi.fn(async()=>({keyId:"k",maximum:100,state:"pending" as const})),settle:vi.fn(async()=>({keyId:"k",maximum:100,state:"settled" as const,actual:30}))};
 const journal={claim:vi.fn(async()=>true),recordUsage:vi.fn(async()=>{}),settled:vi.fn(async()=>{}),reconcile:vi.fn(async()=>{})};
 return {ledger,journal};
}
it("records cost and settles before returning public model",async()=>{
 const {ledger,journal}=fixture();
 const send=vi.fn(async()=>Response.json({choices:[],usage:{prompt_tokens:10,completion_tokens:10},model:"internal"}));
 const result=await executeChat(plan,ledger,journal,send as typeof fetch);
 expect(result.model).toBe("public");
 expect(journal.recordUsage).toHaveBeenCalledWith("r",{input:10,output:10,cacheRead:0,cacheWrite:0},30,20);
 expect(ledger.settle).toHaveBeenCalledWith("r",30);
 expect(journal.settled).toHaveBeenCalledWith("r");
});
it("does not dispatch duplicate claim",async()=>{
 const {ledger,journal}=fixture();journal.claim.mockResolvedValue(false);
 const send=vi.fn();await expect(executeChat(plan,ledger,journal,send)).rejects.toThrow();
 expect(send).not.toHaveBeenCalled();expect(ledger.reserve).not.toHaveBeenCalled();
});
it("marks ambiguous failure for reconciliation without settlement",async()=>{
 const {ledger,journal}=fixture();
 await expect(executeChat(plan,ledger,journal,async()=>new Response("",{status:502}))).rejects.toThrow();
 expect(journal.reconcile).toHaveBeenCalledWith("r");expect(ledger.settle).not.toHaveBeenCalled();
});
