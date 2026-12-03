import assert from "node:assert/strict";
import {unstable_dev} from "wrangler";
const worker=await unstable_dev("tests/ledger-worker.ts",{config:"wrangler.ledger-test.jsonc",experimental:{disableExperimentalWarning:true}});
try{
 const response=await worker.fetch("/test");
 const body=await response.text();
 assert.equal(response.status,200,body);
 console.log(body);
}finally{await worker.stop();}
