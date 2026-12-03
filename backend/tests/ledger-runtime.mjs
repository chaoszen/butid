import {execFileSync} from "node:child_process";
import assert from "node:assert/strict";
import {unstable_dev} from "wrangler";
execFileSync("npx",["wrangler","d1","migrations","apply","DB","--local","--config","wrangler.ledger-test.jsonc"],{stdio:"inherit"});
const worker=await unstable_dev("tests/ledger-worker.ts",{config:"wrangler.ledger-test.jsonc",experimental:{disableExperimentalWarning:true}});
try{
 const response=await worker.fetch("/test");
 const body=await response.text();
 assert.equal(response.status,200,body);
 console.log(body);
}finally{await worker.stop();}
