import {describe,it,expect} from "vitest";
import {charge} from "../src/billing";
import {normalizeUsage,readSseUsage,forwardChat} from "../src/upstream";
const rates={input:3000000,output:15000000,cacheRead:1000000,cacheWrite:null};
describe("billing",()=>{
 it("calculates integer micro USD",()=>expect(charge(rates,{input:100000,output:20000,cacheRead:0,cacheWrite:0})).toBe(600000));
 it("rejects unpriced cache usage",()=>expect(()=>charge(rates,{input:0,output:0,cacheRead:0,cacheWrite:1})).toThrow());
 it("rounds once",()=>expect(charge({...rates,input:1,output:1},{input:1,output:1,cacheRead:0,cacheWrite:0})).toBe(1));
 it("normalizes cached input",()=>expect(normalizeUsage({prompt_tokens:100,completion_tokens:20,prompt_tokens_details:{cached_tokens:30}})).toEqual({input:70,output:20,cacheRead:30,cacheWrite:0}));
 it("extracts terminal SSE usage",async()=>{
 const s=new Response('data: {"usage":{"prompt_tokens":10,"completion_tokens":2}}\n\ndata: [DONE]\n\n').body!;
 expect(await readSseUsage(s)).toEqual({input:10,output:2,cacheRead:0,cacheWrite:0});
 });
 it("rejects incomplete stream",async()=>{await expect(readSseUsage(new Response("data: [DONE]\n\n").body!)).rejects.toThrow();});
 it("blocks unknown upstream",async()=>{await expect(forwardChat("https://unknown.example/v1",["allowed.example"],"test",{},"mock")).rejects.toThrow();});
 it("maps model and requests usage with mock fetch",async()=>{
 const mock=async(input:RequestInfo|URL,init?:RequestInit)=>{expect(String(input)).toBe("https://allowed.example/v1/chat/completions");expect(JSON.parse(String(init?.body))).toEqual({stream:true,model:"mock",stream_options:{include_usage:true}});return new Response("ok");};
 expect(await (await forwardChat("https://allowed.example/v1",["allowed.example"],"test",{stream:true},"mock",mock as typeof fetch)).text()).toBe("ok");
 });
});
